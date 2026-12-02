import { db } from './db';
import type { Asset } from '../types';

interface BackupFile {
  app: 'KLAD';
  version: 1;
  exportedAt: number;
  notebooks: unknown[];
  pages: unknown[];
  chapters: unknown[];
  folders: unknown[];
  kv: unknown[];
  assets: { id: string; mime: string; usage: Asset['usage']; createdAt: number; data: string }[];
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(body);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export async function exportBackup(): Promise<Blob> {
  const assets = await db.assets.toArray();
  const file: BackupFile = {
    app: 'KLAD',
    version: 1,
    exportedAt: Date.now(),
    notebooks: await db.notebooks.toArray(),
    pages: await db.pages.toArray(),
    chapters: await db.chapters.toArray(),
    folders: await db.folders.toArray(),
    kv: (await db.kv.toArray()).filter((k) => k.key !== 'session'),
    assets: await Promise.all(
      assets.map(async (a) => ({ id: a.id, mime: a.mime, usage: a.usage, createdAt: a.createdAt, data: await blobToDataUrl(a.blob) })),
    ),
  };
  return new Blob([JSON.stringify(file)], { type: 'application/json' });
}

/** Merges a backup into the current library (existing items with the same id are replaced). */
export async function importBackup(text: string): Promise<{ notebooks: number }> {
  const data = JSON.parse(text) as BackupFile;
  if (data?.app !== 'KLAD' || !Array.isArray(data.notebooks)) throw new Error('This file is not a KLAD backup.');
  await db.transaction('rw', [db.notebooks, db.pages, db.chapters, db.folders, db.assets, db.kv], async () => {
    await db.notebooks.bulkPut(data.notebooks as never[]);
    await db.pages.bulkPut(data.pages as never[]);
    await db.chapters.bulkPut(data.chapters as never[]);
    await db.folders.bulkPut(data.folders as never[]);
    await db.assets.bulkPut(
      data.assets.map((a) => ({ id: a.id, mime: a.mime, usage: a.usage, createdAt: a.createdAt, blob: dataUrlToBlob(a.data) })),
    );
  });
  return { notebooks: data.notebooks.length };
}
