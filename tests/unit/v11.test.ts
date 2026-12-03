import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db/db';
import { createNote, deleteNoteForever, duplicateNote, noteAssetIds, notePreview, noteTitle, purgeOldNotes, restoreNote, searchNotes, trashNote, updateNoteMeta } from '../../src/db/notes';
import { createCollection, deleteCollection, deleteSticker, moveSticker, renameSticker, saveSticker } from '../../src/db/stickers';
import { flushSaves, queueNoteSave, recoverWAL } from '../../src/db/autosave';
import { collectGarbageAssets, createNotebook, putAsset } from '../../src/db/repo';
import { exportBackup, importBackup } from '../../src/db/backup';
import { alphaBounds, removeBackground, type Pixels } from '../../src/stickers/engine';
import { BOOK_CATEGORIES } from '../../src/design/bookDesign';
import { BOOK_THEMES } from '../../src/design/library';
import { ILLUSTRATIONS, ORNAMENTS } from '../../src/design/coverArt';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  localStorage.clear();
});

describe('normal notes', () => {
  it('creates, autosaves, favorites, searches and trashes notes', async () => {
    const n = await createNote({ title: 'Groceries' });
    queueNoteSave(n.id, { html: '<p>Buy <strong>oat milk</strong></p><ul data-type="taskList"><li data-checked="false"><p>bread</p></li></ul>' });
    expect(localStorage.getItem(`klad:walnote:${n.id}`)).toContain('oat milk');
    await flushSaves();
    const saved = (await db.notes.get(n.id))!;
    expect(saved.text).toContain('oat milk');
    expect(saved.text).toContain('bread');
    expect(localStorage.getItem(`klad:walnote:${n.id}`)).toBeNull();

    await updateNoteMeta(n.id, { favorite: true });
    expect((await db.notes.get(n.id))!.favorite).toBe(true);
    expect((await searchNotes('OAT')).map((x) => x.id)).toEqual([n.id]);

    await trashNote(n.id);
    expect(await searchNotes('oat')).toHaveLength(0);
    await restoreNote(n.id);
    expect(await searchNotes('oat')).toHaveLength(1);
    const copy = (await duplicateNote(n.id))!;
    expect(copy.title).toBe('Groceries (copy)');
    await deleteNoteForever(copy.id);
    expect(await db.notes.get(copy.id)).toBeUndefined();
  });

  it('recovers unsaved note edits from the WAL after a crash', async () => {
    const n = await createNote();
    localStorage.setItem(`klad:walnote:${n.id}`, JSON.stringify({ patch: { title: 'Recovered', html: '<p>lost words</p>' }, ts: Date.now() + 1000 }));
    expect(await recoverWAL()).toBe(1);
    const r = (await db.notes.get(n.id))!;
    expect(r.title).toBe('Recovered');
    expect(r.text).toBe('lost words');
  });

  it('purges notes trashed more than 30 days ago', async () => {
    const n = await createNote({ title: 'old' });
    await db.notes.update(n.id, { trashedAt: Date.now() - 31 * 86400000 });
    await purgeOldNotes();
    expect(await db.notes.get(n.id)).toBeUndefined();
  });

  it('derives titles, previews and image references', () => {
    expect(noteTitle({ title: '', text: 'First line of text' })).toBe('First line of text');
    expect(notePreview({ title: 'T', text: 'x'.repeat(200) }).endsWith('…')).toBe(true);
    expect(noteAssetIds('<img data-asset-id="a1"><p></p><img data-asset-id="b2">')).toEqual(['a1', 'b2']);
  });
});

describe('sticker library', () => {
  it('saves, renames, organizes and deletes stickers and packs', async () => {
    const s = await saveSticker(new Blob(['png'], { type: 'image/png' }), { name: 'Cat', w: 100, h: 80, source: 'draw' });
    expect((await db.assets.get(s.assetId))?.usage).toBe('sticker');
    await renameSticker(s.id, 'Kitty');
    const pack = await createCollection('Animals', '#f00', '🐱');
    await moveSticker(s.id, pack.id);
    expect((await db.stickers.get(s.id))!).toMatchObject({ name: 'Kitty', collectionId: pack.id });
    await deleteCollection(pack.id);
    expect((await db.stickers.get(s.id))!.collectionId).toBeNull();
    await deleteSticker(s.id);
    expect(await db.stickers.count()).toBe(0);
  });

  it('keeps assets used by notes and stickers during storage cleanup', async () => {
    const old = Date.now() - 3600_000;
    const noteImg = await putAsset(new Blob(['a']), 'note');
    const stickerImg = await putAsset(new Blob(['b']), 'sticker');
    const orphan = await putAsset(new Blob(['c']), 'image');
    await db.assets.toCollection().modify({ createdAt: old });
    await createNote({ html: `<img data-asset-id="${noteImg}">` });
    await db.stickers.add({ id: 's', name: 's', assetId: stickerImg, collectionId: null, w: 1, h: 1, source: 'art', createdAt: old });
    expect(await collectGarbageAssets()).toBe(1);
    expect(await db.assets.get(orphan)).toBeUndefined();
    expect(await db.assets.get(noteImg)).toBeDefined();
    expect(await db.assets.get(stickerImg)).toBeDefined();
  });

  it('includes notes, stickers and packs in backups', async () => {
    await createNote({ title: 'Backed up' });
    await createCollection('Pack');
    await saveSticker(new Blob(['x'], { type: 'image/png' }), { name: 'S', w: 1, h: 1, source: 'emoji' });
    const text = await (await exportBackup()).text();
    await Promise.all(db.tables.map((t) => t.clear()));
    await importBackup(text);
    expect(await db.notes.count()).toBe(1);
    expect(await db.stickers.count()).toBe(1);
    expect(await db.stickerCollections.count()).toBe(1);
  });
});

function img(w: number, h: number, fill: [number, number, number, number]): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set(fill, i * 4);
  return { data, width: w, height: h };
}
function rect(p: Pixels, x0: number, y0: number, x1: number, y1: number, c: [number, number, number, number]) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) p.data.set(c, (y * p.width + x) * 4);
}

describe('sticker engine', () => {
  it('removes a plain background but keeps the subject', () => {
    const p = img(40, 30, [250, 250, 245, 255]); // paper-white background
    rect(p, 10, 8, 30, 22, [220, 60, 50, 255]); // red subject
    const cleared = removeBackground(p, 30);
    expect(cleared).toBeGreaterThan(40 * 30 - 20 * 14 - 10);
    expect(p.data[3]).toBe(0); // corner is transparent
    expect(p.data[(15 * 40 + 20) * 4 + 3]).toBe(255); // subject centre is opaque
    expect(alphaBounds(p)).toEqual({ x: 10, y: 8, w: 20, h: 14 });
  });

  it('does not eat into a subject that touches a different-coloured background', () => {
    const p = img(20, 20, [30, 120, 220, 255]); // blue sky
    rect(p, 5, 5, 15, 15, [255, 255, 255, 255]); // white cloud
    removeBackground(p, 20);
    expect(p.data[(10 * 20 + 10) * 4 + 3]).toBe(255);
  });

  it('reports empty images', () => {
    expect(alphaBounds(img(4, 4, [0, 0, 0, 0]))).toBeNull();
  });
});

describe('book design system', () => {
  it('has 11 categories, each with cover templates and a valid interior theme', () => {
    expect(BOOK_CATEGORIES).toHaveLength(11);
    const themeIds = new Set(BOOK_THEMES.map((t) => t.id));
    for (const c of BOOK_CATEGORIES) {
      expect(c.templates.length).toBeGreaterThanOrEqual(2);
      expect(themeIds.has(c.theme)).toBe(true);
    }
    for (const t of BOOK_THEMES) expect(t.chapterStyle).toBeDefined();
  });

  it('renders every illustration and ornament to SVG markup', () => {
    for (const i of ILLUSTRATIONS.filter((x) => x.id !== 'none')) expect(i.svg('#000', '#f00')).toMatch(/<(path|circle|g|ellipse|rect)/);
    for (const o of ORNAMENTS.filter((x) => x.id !== 'none')) expect(o.svg('#000')).toMatch(/<(path|circle|g|ellipse)/);
  });

  it('stores the book category on creation', async () => {
    const nb = await createNotebook({ kind: 'book', template: 'storybook', title: 'B', category: 'mystery', theme: 'mystery' });
    expect((await db.notebooks.get(nb.id))!).toMatchObject({ category: 'mystery', theme: 'mystery', kind: 'book' });
  });
});
