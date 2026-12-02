import Dexie, { type EntityTable } from 'dexie';
import type { Asset, Chapter, Folder, KV, Notebook, Page } from '../types';

export class KladDB extends Dexie {
  notebooks!: EntityTable<Notebook, 'id'>;
  pages!: EntityTable<Page, 'id'>;
  chapters!: EntityTable<Chapter, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  assets!: EntityTable<Asset, 'id'>;
  kv!: EntityTable<KV, 'key'>;

  constructor(name = 'klad') {
    super(name);
    this.version(1).stores({
      notebooks: 'id, kind, folderId, updatedAt, openedAt, createdAt, favorite, archived, trashedAt, *tags',
      pages: 'id, notebookId, [notebookId+order], chapterId, bookmarked, updatedAt',
      chapters: 'id, notebookId, [notebookId+order]',
      folders: 'id, parentId',
      assets: 'id, usage',
      kv: 'key',
    });
  }
}

export const db = new KladDB();

/** Ask the browser/WebView not to evict our storage under pressure. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
