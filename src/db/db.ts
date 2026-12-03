import Dexie, { type EntityTable } from 'dexie';
import type { Asset, Chapter, Folder, KV, Note, Notebook, Page, Sticker, StickerCollection } from '../types';

export class KladDB extends Dexie {
  notebooks!: EntityTable<Notebook, 'id'>;
  pages!: EntityTable<Page, 'id'>;
  chapters!: EntityTable<Chapter, 'id'>;
  folders!: EntityTable<Folder, 'id'>;
  assets!: EntityTable<Asset, 'id'>;
  kv!: EntityTable<KV, 'key'>;
  notes!: EntityTable<Note, 'id'>;
  stickers!: EntityTable<Sticker, 'id'>;
  stickerCollections!: EntityTable<StickerCollection, 'id'>;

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
    // v2: normal notes and the KLAD Studio sticker library (existing data is untouched)
    this.version(2).stores({
      notes: 'id, updatedAt, createdAt, favorite, pinned, trashedAt, *tags',
      stickers: 'id, collectionId, createdAt',
      stickerCollections: 'id, createdAt',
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
