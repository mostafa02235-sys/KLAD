import { db } from '../db/db';
import { kvGet, kvSet, putAsset } from '../db/repo';
import { ART_MAP } from './builtin';
import { canvasToBlob, composeSticker, DEFAULT_STYLE, emojiCanvas, svgToCanvas } from './engine';
import type { ID, Sticker } from '../types';

export interface PickedSticker {
  assetId: ID;
  w: number;
  h: number;
}

/** Built-in art and emoji are rasterised once and cached as local assets. */
async function cached(key: string, make: () => Promise<HTMLCanvasElement>): Promise<PickedSticker> {
  const map = (await kvGet<Record<string, PickedSticker>>('stickerCache')) ?? {};
  const hit = map[key];
  if (hit && (await db.assets.get(hit.assetId))) return hit;
  const c = await make();
  const assetId = await putAsset(await canvasToBlob(c), 'sticker');
  const v = { assetId, w: c.width, h: c.height };
  await kvSet('stickerCache', { ...map, [key]: v });
  return v;
}

export function artSticker(id: string): Promise<PickedSticker> {
  return cached(`art:${id}`, async () => composeSticker(await svgToCanvas(ART_MAP[id].svg, 420), { ...DEFAULT_STYLE, outline: 10 }));
}

export function emojiSticker(emoji: string): Promise<PickedSticker> {
  return cached(`emoji:${emoji}`, async () => composeSticker(emojiCanvas(emoji, 300), { ...DEFAULT_STYLE, outline: 10 }));
}

export function fromSticker(s: Sticker): PickedSticker {
  return { assetId: s.assetId, w: s.w, h: s.h };
}
