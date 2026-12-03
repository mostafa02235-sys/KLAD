/**
 * Autosave engine.
 *
 * Every edit is (1) written synchronously to a localStorage write-ahead log
 * so that it survives the WebView being killed mid-debounce, then (2)
 * committed to IndexedDB in an atomic transaction after a short debounce.
 * The WAL entry is cleared only after the DB commit succeeds; on startup
 * any leftover WAL entries newer than the stored record are replayed.
 *
 * Two queues share one engine: notebook/book pages and normal notes.
 */
import { db } from './db';
import { savePage } from './repo';
import { saveNote } from './notes';
import type { ID, Note, Page } from '../types';

type PagePatch = Partial<Pick<Page, 'html' | 'ink' | 'images' | 'paper' | 'bookmarked'>>;
type NotePatch = Partial<Pick<Note, 'title' | 'html' | 'tags' | 'favorite' | 'pinned' | 'color'>>;
export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

interface Channel<P> {
  prefix: string;
  save: (id: ID, patch: P) => Promise<void>;
  updatedAt: (id: ID) => Promise<number | undefined>;
}

const PAGE: Channel<PagePatch> = {
  prefix: 'klad:wal:',
  save: savePage,
  updatedAt: async (id) => (await db.pages.get(id))?.updatedAt,
};
const NOTE: Channel<NotePatch> = {
  prefix: 'klad:walnote:',
  save: saveNote,
  updatedAt: async (id) => (await db.notes.get(id))?.updatedAt,
};

const DEBOUNCE = 500;
type Entry = { patch: Record<string, unknown>; ts: number };
const pending = new Map<string, { ch: Channel<never>; id: ID; entry: Entry }>();
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> | null = null;
let status: SaveStatus = 'idle';
const listeners = new Set<(s: SaveStatus) => void>();

function setStatus(s: SaveStatus) {
  status = s;
  listeners.forEach((l) => l(s));
}

export function onSaveStatus(fn: (s: SaveStatus) => void): () => void {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

function writeWAL(key: string, entry: Entry) {
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    /* quota exceeded — the DB write below still happens */
  }
}

function clearWAL(key: string, ts: number) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return;
    const cur = JSON.parse(raw) as { ts: number };
    if (cur.ts <= ts) localStorage.removeItem(key);
  } catch {
    localStorage.removeItem(key);
  }
}

function enqueue<P>(ch: Channel<P>, id: ID, patch: P) {
  const key = ch.prefix + id;
  const prev = pending.get(key);
  const entry: Entry = { patch: { ...(prev?.entry.patch ?? {}), ...(patch as Record<string, unknown>) }, ts: Date.now() };
  pending.set(key, { ch: ch as unknown as Channel<never>, id, entry });
  writeWAL(key, entry);
  setStatus('pending');
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flushSaves(), DEBOUNCE);
}

export function queueSave(pageId: ID, patch: PagePatch): void {
  enqueue(PAGE, pageId, patch);
}

export function queueNoteSave(noteId: ID, patch: NotePatch): void {
  enqueue(NOTE, noteId, patch);
}

export async function flushSaves(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  if (flushing) await flushing;
  if (pending.size === 0) {
    if (status === 'pending') setStatus('saved');
    return;
  }
  const batch = [...pending.entries()];
  pending.clear();
  setStatus('saving');
  flushing = (async () => {
    let failed = false;
    for (const [key, item] of batch) {
      try {
        await item.ch.save(item.id, item.entry.patch as never);
        clearWAL(key, item.entry.ts);
      } catch (e) {
        failed = true;
        console.error('[klad] save failed', e);
        // put it back so the next flush retries; WAL still holds it
        if (!pending.has(key)) pending.set(key, item);
      }
    }
    setStatus(failed ? 'error' : pending.size ? 'pending' : 'saved');
    if (failed) timer = setTimeout(() => void flushSaves(), 2000);
  })();
  try {
    await flushing;
  } finally {
    flushing = null;
  }
}

export function hasPending(): boolean {
  return pending.size > 0;
}

/** Replay WAL entries left behind by a crash / force-close. */
export async function recoverWAL(): Promise<number> {
  let recovered = 0;
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k?.startsWith(PAGE.prefix) || k?.startsWith(NOTE.prefix)) keys.push(k);
  }
  for (const k of keys) {
    // NOTE prefix is longer and also starts with "klad:wal" — test it first
    const ch: Channel<never> = (k.startsWith(NOTE.prefix) ? NOTE : PAGE) as unknown as Channel<never>;
    const id = k.slice(ch.prefix.length);
    try {
      const entry = JSON.parse(localStorage.getItem(k) ?? 'null') as Entry | null;
      const updated = await ch.updatedAt(id);
      if (entry && updated !== undefined && entry.ts > updated) {
        await ch.save(id, entry.patch as never);
        recovered++;
      }
    } catch (e) {
      console.warn('[klad] WAL entry unreadable', k, e);
    }
    localStorage.removeItem(k);
  }
  return recovered;
}

/** Flush whenever the app is backgrounded or closed. */
export function installLifecycleFlush(): void {
  const flush = () => void flushSaves();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('beforeunload', flush);
}
