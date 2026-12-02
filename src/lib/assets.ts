import { useEffect, useState } from 'react';
import { db } from '../db/db';
import { putAsset } from '../db/repo';
import type { Asset, ID } from '../types';

const urlCache = new Map<ID, string>();
const inflight = new Map<ID, Promise<string | undefined>>();

export async function assetUrl(id: ID | undefined): Promise<string | undefined> {
  if (!id) return undefined;
  const hit = urlCache.get(id);
  if (hit) return hit;
  let p = inflight.get(id);
  if (!p) {
    p = db.assets.get(id).then((a) => {
      inflight.delete(id);
      if (!a) return undefined;
      const url = URL.createObjectURL(a.blob);
      urlCache.set(id, url);
      return url;
    });
    inflight.set(id, p);
  }
  return p;
}

export function peekAssetUrl(id: ID | undefined): string | undefined {
  return id ? urlCache.get(id) : undefined;
}

export function useAssetUrl(id: ID | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(() => peekAssetUrl(id));
  useEffect(() => {
    let alive = true;
    setUrl(peekAssetUrl(id));
    void assetUrl(id).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id]);
  return url;
}

/** Load an image file, downscale it so huge photos don't bloat storage, and store it. */
export async function importImageFile(file: File | Blob, usage: Asset['usage'], maxSide = 2000): Promise<{ id: ID; w: number; h: number }> {
  const bmpUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(bmpUrl);
    let { naturalWidth: w, naturalHeight: h } = img;
    let blob: Blob = file;
    if (Math.max(w, h) > maxSide || file.size > 1.5 * 1024 * 1024) {
      const k = Math.min(1, maxSide / Math.max(w, h));
      w = Math.round(w * k);
      h = Math.round(h * k);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      c.getContext('2d')!.drawImage(img, 0, 0, w, h);
      const isPng = file.type === 'image/png';
      blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode failed'))), isPng ? 'image/png' : 'image/jpeg', 0.88));
    }
    const id = await putAsset(blob, usage);
    return { id, w, h };
  } finally {
    URL.revokeObjectURL(bmpUrl);
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read this image'));
    img.src = src;
  });
}

/** Opens the system file / photo picker. */
export function pickFile(accept = 'image/*'): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.style.display = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', () => {
      resolve(input.files?.[0] ?? null);
      input.remove();
    });
    input.addEventListener('cancel', () => {
      resolve(null);
      input.remove();
    });
    input.click();
  });
}
