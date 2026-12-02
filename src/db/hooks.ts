import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { getChapters, getPages } from './repo';
import type { Folder, ID, Notebook, Settings } from '../types';

export type LibraryFilter = {
  kind?: 'notebook' | 'book';
  folderId?: ID | null | 'any';
  favorites?: boolean;
  archived?: boolean;
  trashed?: boolean;
  tag?: string;
  template?: string;
};

export function sortNotebooks(list: Notebook[], sort: Settings['librarySort']): Notebook[] {
  const out = [...list];
  switch (sort) {
    case 'title':
      return out.sort((a, b) => a.title.localeCompare(b.title));
    case 'created':
      return out.sort((a, b) => b.createdAt - a.createdAt);
    case 'opened':
      return out.sort((a, b) => b.openedAt - a.openedAt);
    default:
      return out.sort((a, b) => b.updatedAt - a.updatedAt);
  }
}

export function matchFilter(n: Notebook, f: LibraryFilter): boolean {
  if (f.trashed) return n.trashedAt != null;
  if (n.trashedAt != null) return false;
  if (f.archived !== undefined && n.archived !== f.archived) return false;
  if (f.archived === undefined && n.archived) return false;
  if (f.kind && n.kind !== f.kind) return false;
  if (f.favorites && !n.favorite) return false;
  if (f.tag && !n.tags.includes(f.tag)) return false;
  if (f.template && n.template !== f.template) return false;
  if (f.folderId !== undefined && f.folderId !== 'any' && n.folderId !== f.folderId) return false;
  return true;
}

export function useNotebooks(filter: LibraryFilter = {}, sort: Settings['librarySort'] = 'edited'): Notebook[] | undefined {
  return useLiveQuery(async () => sortNotebooks((await db.notebooks.toArray()).filter((n) => matchFilter(n, filter)), sort), [JSON.stringify(filter), sort]);
}

export function useNotebook(id: ID | undefined) {
  return useLiveQuery(() => (id ? db.notebooks.get(id) : undefined), [id]);
}

export function usePages(notebookId: ID | undefined) {
  return useLiveQuery(() => (notebookId ? getPages(notebookId) : []), [notebookId]);
}

export function useChapters(notebookId: ID | undefined) {
  return useLiveQuery(() => (notebookId ? getChapters(notebookId) : []), [notebookId]);
}

export function useFolders(): Folder[] | undefined {
  return useLiveQuery(() => db.folders.toArray().then((f) => f.sort((a, b) => a.name.localeCompare(b.name))), []);
}

export function useAllTags(): string[] {
  return (
    useLiveQuery(async () => {
      const set = new Set<string>();
      await db.notebooks.each((n) => n.trashedAt == null && n.tags.forEach((t) => set.add(t)));
      return [...set].sort();
    }, []) ?? []
  );
}

export function useRecentPages(limit = 8) {
  return useLiveQuery(async () => {
    const pages = await db.pages.orderBy('updatedAt').reverse().limit(limit * 4).toArray();
    const nbs = new Map((await db.notebooks.toArray()).map((n) => [n.id, n]));
    return pages
      .filter((p) => {
        const n = nbs.get(p.notebookId);
        return n && n.trashedAt == null && !n.archived && (p.text.length > 0 || p.ink.length > 0 || p.images.length > 0);
      })
      .slice(0, limit)
      .map((p) => ({ page: p, notebook: nbs.get(p.notebookId)! }));
  }, [limit]);
}

export function useStats() {
  return useLiveQuery(async () => {
    const nbs = (await db.notebooks.toArray()).filter((n) => n.trashedAt == null);
    const pages = await db.pages.count();
    let words = 0;
    await db.pages.each((p) => (words += p.text ? p.text.split(/\s+/).length : 0));
    return {
      notebooks: nbs.filter((n) => n.kind === 'notebook').length,
      books: nbs.filter((n) => n.kind === 'book').length,
      pages,
      words,
      favorites: nbs.filter((n) => n.favorite).length,
    };
  }, []);
}
