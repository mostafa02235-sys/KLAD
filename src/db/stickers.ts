import { db } from './db';
import { putAsset, uid } from './repo';
import type { ID, Sticker, StickerCollection } from '../types';

export async function saveSticker(blob: Blob, info: Pick<Sticker, 'name' | 'w' | 'h' | 'source'> & { collectionId?: ID | null }): Promise<Sticker> {
  const assetId = await putAsset(blob, 'sticker');
  const s: Sticker = { id: uid(), name: info.name.trim() || 'Sticker', assetId, collectionId: info.collectionId ?? null, w: info.w, h: info.h, source: info.source, createdAt: Date.now() };
  await db.stickers.add(s);
  return s;
}

export async function renameSticker(id: ID, name: string): Promise<void> {
  await db.stickers.update(id, { name: name.trim() || 'Sticker' });
}

export async function moveSticker(id: ID, collectionId: ID | null): Promise<void> {
  await db.stickers.update(id, { collectionId });
}

/** The image stays as an asset while pages still use it; storage cleanup removes it later. */
export async function deleteSticker(id: ID): Promise<void> {
  await db.stickers.delete(id);
}

export async function createCollection(name: string, color = '#FF9A3D', emoji = '✨'): Promise<StickerCollection> {
  const c: StickerCollection = { id: uid(), name: name.trim() || 'My pack', color, emoji, createdAt: Date.now() };
  await db.stickerCollections.add(c);
  return c;
}

export async function updateCollection(id: ID, patch: Partial<StickerCollection>): Promise<void> {
  await db.stickerCollections.update(id, patch);
}

/** Deleting a pack keeps its stickers (they become unsorted). */
export async function deleteCollection(id: ID): Promise<void> {
  await db.transaction('rw', db.stickers, db.stickerCollections, async () => {
    await db.stickers.where('collectionId').equals(id).modify({ collectionId: null });
    await db.stickerCollections.delete(id);
  });
}
