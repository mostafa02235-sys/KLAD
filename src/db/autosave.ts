/**
 * Autosave engine.
 *
 * Every edit is (1) written synchronously to a localStorage write-ahead log
 * so that it survives the WebView being killed mid-debounce, then (2)
 * committed to IndexedDB in an atomic transaction after a short debounce.
 * The WAL entry is cleared only after the DB commit succeeds; on startup
 * any leftover WAL entries newer than the stored page are replayed.
 */
import { db } from './db';
import { savePage } from './repo';
import type { ID, Page } from '../types';

type Patch = Partial<Pick<Page, 'html' | 'ink' | 'images' | 'paper' | 'bookmarked'>>;
export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

const WAL_PREFIX = 'klad:wal:';
const DEBOUNCE = 500;

const pending = new Map<ID, { patch: Patch; ts: number }>();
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

function writeWAL(id: ID, entry: { patch: Patch; ts: number }) {
  try {
    localStorage.setItem(WAL_PREFIX + id, JSON.stringify(entry));
  } catch {
    /* quota exceeded — the DB write below still happens */
  }
}

function clearWAL(id: ID, ts: number) {
  try {
    const raw = localStorage.getItem(WAL_PREFIX + id);
    if (!raw) return;
    const cur = JSON.parse(raw) as { ts: number };
    if (cur.ts <= ts) localStorage.removeItem(WAL_PREFIX + id);
  } catch {
    localStorage.removeItem(WAL_PREFIX + id);
  }
}

export function queueSave(pageId: ID, patch: Patch): void {
  const prev = pending.get(pageId);
  const entry = { patch: { ...(prev?.patch ?? {}), ...patch }, ts: Date.now() };
  pending.set(pageId, entry);
  writeWAL(pageId, entry);
  setStatus('pending');
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flushSaves(), DEBOUNCE);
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
    for (const [id, entry] of batch) {
      try {
        await savePage(id, entry.patch);
        clearWAL(id, entry.ts);
      } catch (e) {
        failed = true;
        console.error('[klad] save failed', e);
        // put it back so the next flush retries; WAL still holds it
        if (!pending.has(id)) pending.set(id, entry);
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
    if (k?.startsWith(WAL_PREFIX)) keys.push(k);
  }
  for (const k of keys) {
    const id = k.slice(WAL_PREFIX.length);
    try {
      const entry = JSON.parse(localStorage.getItem(k) ?? 'null') as { patch: Patch; ts: number } | null;
      const page = await db.pages.get(id);
      if (entry && page && entry.ts > page.updatedAt) {
        await savePage(id, entry.patch);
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
