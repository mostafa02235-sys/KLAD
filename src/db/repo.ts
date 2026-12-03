import { db } from './db';
import type { Asset, Chapter, Folder, ID, Notebook, Page, PaperSettings } from '../types';
import { TEMPLATE_MAP, BOOK_THEME_MAP, makeCover } from '../design/library';

export const uid = (): ID =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`).replace(/-/g, '').slice(0, 20);

export function htmlToText(html: string): string {
  if (!html) return '';
  try {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    doc.querySelectorAll('p,h1,h2,h3,h4,li,blockquote,br').forEach((el) => el.append(' '));
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

export function blankPage(notebookId: ID, order: number, extra: Partial<Page> = {}): Page {
  const now = Date.now();
  return {
    id: uid(),
    notebookId,
    order,
    chapterId: null,
    html: '',
    text: '',
    ink: [],
    images: [],
    paper: null,
    bookmarked: false,
    createdAt: now,
    updatedAt: now,
    ...extra,
  };
}

/* ---------------- Notebooks ---------------- */

export type NewNotebookInput = Partial<Omit<Notebook, 'id' | 'createdAt' | 'updatedAt' | 'openedAt' | 'pageCount'>> & {
  initialPages?: number;
  firstPageHtml?: string;
};

export async function createNotebook(input: NewNotebookInput): Promise<Notebook> {
  const tpl = TEMPLATE_MAP[input.template ?? 'blank'];
  const kind = input.kind ?? tpl.kind;
  const theme = kind === 'book' ? (input.theme ?? tpl.theme ?? 'classic') : undefined;
  const themeDef = theme ? BOOK_THEME_MAP[theme] : undefined;
  const now = Date.now();
  const count = Math.max(1, Math.min(200, input.initialPages ?? tpl.pages));
  const nb: Notebook = {
    id: uid(),
    kind,
    template: tpl.id,
    title: input.title?.trim() || (kind === 'book' ? 'Untitled Book' : 'Untitled Notebook'),
    author: input.author ?? '',
    description: input.description ?? '',
    cover:
      input.cover ??
      (themeDef
        ? makeCover(0, themeDef.cover)
        : makeCover(tpl.coverIndex, { sticker: tpl.sticker, pattern: tpl.pattern })),
    paper: input.paper ?? { type: themeDef?.paper ?? tpl.paper, background: { kind: 'none' } },
    pageSize: input.pageSize ?? tpl.pageSize,
    font: input.font ?? themeDef?.font ?? tpl.font,
    theme,
    category: kind === 'book' ? input.category : undefined,
    folderId: input.folderId ?? null,
    tags: input.tags ?? [],
    favorite: input.favorite ?? false,
    archived: false,
    trashedAt: null,
    createdAt: now,
    updatedAt: now,
    openedAt: now,
    pageCount: count,
  };
  const pages: Page[] = [];
  let chapter: Chapter | undefined;
  if (kind === 'book') chapter = { id: uid(), notebookId: nb.id, title: 'Chapter 1', order: 0 };
  for (let i = 0; i < count; i++) {
    pages.push(blankPage(nb.id, i, { chapterId: chapter?.id ?? null }));
  }
  if (input.firstPageHtml) {
    pages[0].html = input.firstPageHtml;
    pages[0].text = htmlToText(input.firstPageHtml);
  }
  nb.lastPageId = pages[0].id;
  await db.transaction('rw', db.notebooks, db.pages, db.chapters, async () => {
    await db.notebooks.add(nb);
    await db.pages.bulkAdd(pages);
    if (chapter) await db.chapters.add(chapter);
  });
  return nb;
}

export async function updateNotebook(id: ID, patch: Partial<Notebook>, touch = true): Promise<void> {
  await db.notebooks.update(id, touch ? { ...patch, updatedAt: Date.now() } : patch);
}

export async function markOpened(id: ID): Promise<void> {
  await db.notebooks.update(id, { openedAt: Date.now() });
}

export async function trashNotebook(id: ID): Promise<void> {
  await db.notebooks.update(id, { trashedAt: Date.now(), favorite: false });
}

export async function restoreNotebook(id: ID): Promise<void> {
  await db.notebooks.update(id, { trashedAt: null, archived: false });
}

export async function deleteNotebookForever(id: ID): Promise<void> {
  await db.transaction('rw', db.notebooks, db.pages, db.chapters, async () => {
    await db.pages.where('notebookId').equals(id).delete();
    await db.chapters.where('notebookId').equals(id).delete();
    await db.notebooks.delete(id);
  });
  await collectGarbageAssets();
}

export async function emptyTrash(): Promise<number> {
  const trashed = await db.notebooks.filter((n) => n.trashedAt != null).toArray();
  for (const n of trashed) await deleteNotebookForever(n.id);
  return trashed.length;
}

/** Items stay in trash for 30 days. */
export async function purgeOldTrash(days = 30): Promise<void> {
  const cutoff = Date.now() - days * 86400000;
  const old = await db.notebooks.filter((n) => n.trashedAt != null && n.trashedAt < cutoff).toArray();
  for (const n of old) await deleteNotebookForever(n.id);
}

export async function duplicateNotebook(id: ID): Promise<Notebook | undefined> {
  const src = await db.notebooks.get(id);
  if (!src) return;
  const pages = await db.pages.where('notebookId').equals(id).sortBy('order');
  const chapters = await db.chapters.where('notebookId').equals(id).toArray();
  const now = Date.now();
  const nb: Notebook = { ...src, id: uid(), title: `${src.title} (copy)`, createdAt: now, updatedAt: now, openedAt: now, favorite: false };
  const chMap = new Map<ID, ID>();
  const newChapters = chapters.map((c) => {
    const nid = uid();
    chMap.set(c.id, nid);
    return { ...c, id: nid, notebookId: nb.id };
  });
  const newPages = pages.map((p) => ({ ...p, id: uid(), notebookId: nb.id, chapterId: p.chapterId ? (chMap.get(p.chapterId) ?? null) : null }));
  nb.lastPageId = newPages[0]?.id;
  await db.transaction('rw', db.notebooks, db.pages, db.chapters, async () => {
    await db.notebooks.add(nb);
    await db.pages.bulkAdd(newPages);
    await db.chapters.bulkAdd(newChapters);
  });
  return nb;
}

/* ---------------- Pages ---------------- */

export async function getPages(notebookId: ID): Promise<Page[]> {
  return db.pages.where('[notebookId+order]').between([notebookId, -Infinity], [notebookId, Infinity]).toArray();
}

async function renumber(notebookId: ID): Promise<void> {
  const pages = await getPages(notebookId);
  await Promise.all(pages.map((p, i) => (p.order !== i ? db.pages.update(p.id, { order: i }) : null)));
  await db.notebooks.update(notebookId, { pageCount: pages.length, updatedAt: Date.now() });
}

export async function addPage(notebookId: ID, afterOrder?: number, extra: Partial<Page> = {}): Promise<Page> {
  return db.transaction('rw', db.pages, db.notebooks, async () => {
    const pages = await getPages(notebookId);
    const at = afterOrder == null ? pages.length : afterOrder + 1;
    const prev = pages[at - 1];
    for (const p of pages) if (p.order >= at) await db.pages.update(p.id, { order: p.order + 1 });
    const page = blankPage(notebookId, at, { chapterId: prev?.chapterId ?? null, ...extra });
    await db.pages.add(page);
    await renumber(notebookId);
    return page;
  });
}

/** Inserts a fully-formed page object at its `order`, shifting later pages. */
export async function insertPageObject(page: Page): Promise<void> {
  await db.transaction('rw', db.pages, db.notebooks, async () => {
    const pages = await getPages(page.notebookId);
    for (const p of pages) if (p.order >= page.order) await db.pages.update(p.id, { order: p.order + 1 });
    await db.pages.add({ ...page, text: htmlToText(page.html) });
    await renumber(page.notebookId);
  });
}

export async function deletePage(pageId: ID): Promise<void> {
  await db.transaction('rw', db.pages, db.notebooks, async () => {
    const page = await db.pages.get(pageId);
    if (!page) return;
    const count = await db.pages.where('notebookId').equals(page.notebookId).count();
    if (count <= 1) {
      // never leave a notebook without pages: clear the last one instead
      await db.pages.update(pageId, { html: '', text: '', ink: [], images: [], updatedAt: Date.now() });
      return;
    }
    await db.pages.delete(pageId);
    await renumber(page.notebookId);
  });
}

export async function duplicatePage(pageId: ID): Promise<Page | undefined> {
  return db.transaction('rw', db.pages, db.notebooks, async () => {
    const page = await db.pages.get(pageId);
    if (!page) return;
    const pages = await getPages(page.notebookId);
    for (const p of pages) if (p.order > page.order) await db.pages.update(p.id, { order: p.order + 1 });
    const copy: Page = { ...structuredClone(page), id: uid(), order: page.order + 1, bookmarked: false, createdAt: Date.now(), updatedAt: Date.now() };
    await db.pages.add(copy);
    await renumber(page.notebookId);
    return copy;
  });
}

export async function reorderPages(notebookId: ID, orderedIds: ID[]): Promise<void> {
  await db.transaction('rw', db.pages, db.notebooks, async () => {
    await Promise.all(orderedIds.map((id, i) => db.pages.update(id, { order: i })));
    await renumber(notebookId);
  });
}

export async function movePageToNotebook(pageId: ID, targetId: ID): Promise<void> {
  await db.transaction('rw', db.pages, db.notebooks, async () => {
    const page = await db.pages.get(pageId);
    if (!page || page.notebookId === targetId) return;
    const src = page.notebookId;
    const count = await db.pages.where('notebookId').equals(src).count();
    const targetCount = await db.pages.where('notebookId').equals(targetId).count();
    await db.pages.update(pageId, { notebookId: targetId, order: targetCount, chapterId: null });
    if (count <= 1) await db.pages.add(blankPage(src, 0));
    await renumber(src);
    await renumber(targetId);
  });
}

export async function savePage(pageId: ID, patch: Partial<Page>): Promise<void> {
  const now = Date.now();
  const full: Partial<Page> = { ...patch, updatedAt: now };
  if (patch.html !== undefined) full.text = htmlToText(patch.html);
  await db.transaction('rw', db.pages, db.notebooks, async () => {
    const page = await db.pages.get(pageId);
    if (!page) return;
    await db.pages.update(pageId, full);
    await db.notebooks.update(page.notebookId, { updatedAt: now, lastPageId: pageId });
  });
}

export async function setPagePaper(pageId: ID, paper: PaperSettings | null): Promise<void> {
  await savePage(pageId, { paper });
}

/* ---------------- Chapters ---------------- */

export async function getChapters(notebookId: ID): Promise<Chapter[]> {
  return db.chapters.where('[notebookId+order]').between([notebookId, -Infinity], [notebookId, Infinity]).toArray();
}

export async function addChapter(notebookId: ID, title?: string): Promise<{ chapter: Chapter; page: Page }> {
  const chapters = await getChapters(notebookId);
  const chapter: Chapter = { id: uid(), notebookId, title: title?.trim() || `Chapter ${chapters.length + 1}`, order: chapters.length };
  await db.chapters.add(chapter);
  const page = await addPage(notebookId, undefined, { chapterId: chapter.id });
  return { chapter, page };
}

export async function renameChapter(id: ID, title: string): Promise<void> {
  await db.chapters.update(id, { title: title.trim() || 'Untitled chapter' });
}

export async function deleteChapter(id: ID): Promise<void> {
  await db.transaction('rw', db.chapters, db.pages, async () => {
    const ch = await db.chapters.get(id);
    if (!ch) return;
    const chapters = await getChapters(ch.notebookId);
    const idx = chapters.findIndex((c) => c.id === id);
    const fallback = chapters[idx - 1]?.id ?? chapters[idx + 1]?.id ?? null;
    await db.pages.where('chapterId').equals(id).modify({ chapterId: fallback });
    await db.chapters.delete(id);
    const rest = chapters.filter((c) => c.id !== id);
    await Promise.all(rest.map((c, i) => db.chapters.update(c.id, { order: i })));
  });
}

export async function setPageChapter(pageId: ID, chapterId: ID | null): Promise<void> {
  await db.pages.update(pageId, { chapterId });
}

/* ---------------- Folders ---------------- */

export async function createFolder(name: string, parentId: ID | null, color = '#FF9A3D'): Promise<Folder> {
  const f: Folder = { id: uid(), name: name.trim() || 'New folder', parentId, color, createdAt: Date.now() };
  await db.folders.add(f);
  return f;
}

export async function renameFolder(id: ID, name: string, color?: string): Promise<void> {
  await db.folders.update(id, color ? { name, color } : { name });
}

export async function isDescendant(folderId: ID, ancestorId: ID): Promise<boolean> {
  let cur = await db.folders.get(folderId);
  while (cur) {
    if (cur.id === ancestorId) return true;
    cur = cur.parentId ? await db.folders.get(cur.parentId) : undefined;
  }
  return false;
}

export async function moveFolder(id: ID, parentId: ID | null): Promise<boolean> {
  if (parentId && (await isDescendant(parentId, id))) return false;
  await db.folders.update(id, { parentId });
  return true;
}

/** Deleting a folder keeps its contents: they move up to the parent. */
export async function deleteFolder(id: ID): Promise<void> {
  await db.transaction('rw', db.folders, db.notebooks, async () => {
    const f = await db.folders.get(id);
    if (!f) return;
    await db.folders.where('parentId').equals(id).modify({ parentId: f.parentId });
    await db.notebooks.where('folderId').equals(id).modify({ folderId: f.parentId });
    await db.folders.delete(id);
  });
}

export async function moveNotebook(id: ID, folderId: ID | null): Promise<void> {
  await db.notebooks.update(id, { folderId });
}

/* ---------------- Assets ---------------- */

export async function putAsset(blob: Blob, usage: Asset['usage']): Promise<ID> {
  const id = uid();
  await db.assets.add({ id, blob, mime: blob.type || 'image/png', createdAt: Date.now(), usage });
  return id;
}

export async function collectGarbageAssets(): Promise<number> {
  const used = new Set<ID>();
  await db.notebooks.each((n) => {
    if (n.cover.imageAssetId) used.add(n.cover.imageAssetId);
    if (n.cover.photoAssetId) used.add(n.cover.photoAssetId);
    if (n.paper.background.assetId) used.add(n.paper.background.assetId);
  });
  await db.notes.each((n) => [...n.html.matchAll(/data-asset-id="([^"]+)"/g)].forEach((m) => used.add(m[1])));
  await db.stickers.each((s) => used.add(s.assetId));
  await db.pages.each((p) => {
    p.images.forEach((im) => used.add(im.assetId));
    if (p.paper?.background.assetId) used.add(p.paper.background.assetId);
  });
  const profile = (await db.kv.get('profile'))?.value as { avatarAssetId?: ID } | undefined;
  if (profile?.avatarAssetId) used.add(profile.avatarAssetId);
  const all = await db.assets.toCollection().primaryKeys();
  const orphan = all.filter((id) => !used.has(id));
  // keep very recent assets (may belong to an unsaved edit)
  const recentCut = Date.now() - 5 * 60_000;
  const toDelete: ID[] = [];
  for (const id of orphan) {
    const a = await db.assets.get(id);
    if (a && a.createdAt < recentCut) toDelete.push(id);
  }
  await db.assets.bulkDelete(toDelete);
  return toDelete.length;
}

/* ---------------- Search ---------------- */

export interface SearchHit {
  notebook: Notebook;
  page?: Page;
  snippet?: string;
}

export function makeSnippet(text: string, q: string, radius = 40): string {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return text.slice(0, radius * 2);
  const start = Math.max(0, i - radius);
  return (start > 0 ? '…' : '') + text.slice(start, i + q.length + radius) + (i + q.length + radius < text.length ? '…' : '');
}

export async function searchAll(query: string, limit = 60): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const notebooks = await db.notebooks.filter((n) => n.trashedAt == null).toArray();
  const byId = new Map(notebooks.map((n) => [n.id, n]));
  const hits: SearchHit[] = [];
  for (const n of notebooks) {
    if (
      n.title.toLowerCase().includes(q) ||
      (n.author ?? '').toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q)) ||
      (n.description ?? '').toLowerCase().includes(q)
    )
      hits.push({ notebook: n });
  }
  await db.pages
    .filter((p) => byId.has(p.notebookId) && p.text.toLowerCase().includes(q))
    .limit(limit)
    .each((p) => {
      hits.push({ notebook: byId.get(p.notebookId)!, page: p, snippet: makeSnippet(p.text, query) });
    });
  return hits.slice(0, limit);
}

export async function searchNotebook(notebookId: ID, query: string): Promise<Page[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const pages = await getPages(notebookId);
  return pages.filter((p) => p.text.toLowerCase().includes(q));
}

/* ---------------- KV ---------------- */

export async function kvGet<T>(key: string): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined;
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  await db.kv.put({ key, value });
}
