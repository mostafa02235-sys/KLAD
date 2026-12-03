import { db } from './db';
import { htmlToText, uid } from './repo';
import type { ID, Note } from '../types';

export const NOTE_COLORS = ['#FF6B4A', '#FF9A3D', '#FFC93C', '#7FB10B', '#1FA585', '#4C7DF0', '#7B61F5', '#F25E9C', '#8C8FA6'];

export async function createNote(input: Partial<Pick<Note, 'title' | 'html' | 'tags' | 'color' | 'favorite'>> = {}): Promise<Note> {
  const now = Date.now();
  const html = input.html ?? '';
  const note: Note = {
    id: uid(),
    title: input.title ?? '',
    html,
    text: htmlToText(html),
    tags: input.tags ?? [],
    favorite: input.favorite ?? false,
    pinned: false,
    color: input.color ?? NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)],
    archived: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.notes.add(note);
  return note;
}

export async function saveNote(id: ID, patch: Partial<Note>): Promise<void> {
  const full: Partial<Note> = { ...patch, updatedAt: Date.now() };
  if (patch.html !== undefined) full.text = htmlToText(patch.html);
  await db.transaction('rw', db.notes, async () => {
    if (!(await db.notes.get(id))) return;
    await db.notes.update(id, full);
  });
}

/** Changes that should not bump "last edited" (favorite, pin…) */
export async function updateNoteMeta(id: ID, patch: Partial<Note>): Promise<void> {
  await db.notes.update(id, patch);
}

export async function trashNote(id: ID): Promise<void> {
  await db.notes.update(id, { trashedAt: Date.now() });
}

export async function restoreNote(id: ID): Promise<void> {
  await db.notes.update(id, { trashedAt: null, archived: false });
}

export async function deleteNoteForever(id: ID): Promise<void> {
  await db.notes.delete(id);
}

export async function duplicateNote(id: ID): Promise<Note | undefined> {
  const n = await db.notes.get(id);
  if (!n) return;
  const now = Date.now();
  const copy: Note = { ...n, id: uid(), title: n.title ? `${n.title} (copy)` : '', favorite: false, pinned: false, createdAt: now, updatedAt: now };
  await db.notes.add(copy);
  return copy;
}

export async function purgeOldNotes(days = 30): Promise<void> {
  const cutoff = Date.now() - days * 86400000;
  const old = await db.notes.filter((n) => n.trashedAt != null && n.trashedAt < cutoff).primaryKeys();
  await db.notes.bulkDelete(old);
}

export function noteTitle(n: Pick<Note, 'title' | 'text'>): string {
  return n.title.trim() || n.text.slice(0, 60) || '';
}

export function notePreview(n: Pick<Note, 'title' | 'text'>, len = 140): string {
  const body = n.title.trim() ? n.text : n.text.slice(60);
  return body.length > len ? body.slice(0, len).trimEnd() + '…' : body;
}

/** asset ids referenced by <img data-asset-id> in note html */
export function noteAssetIds(html: string): string[] {
  return [...html.matchAll(/data-asset-id="([^"]+)"/g)].map((m) => m[1]);
}

export async function searchNotes(query: string): Promise<Note[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return db.notes.filter((n) => n.trashedAt == null && (n.title.toLowerCase().includes(q) || n.text.toLowerCase().includes(q) || n.tags.some((t) => t.includes(q)))).toArray();
}
