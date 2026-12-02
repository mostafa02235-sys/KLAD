import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db/db';
import {
  addChapter,
  addPage,
  createFolder,
  createNotebook,
  deleteChapter,
  deleteFolder,
  deleteNotebookForever,
  deletePage,
  duplicateNotebook,
  duplicatePage,
  getChapters,
  getPages,
  htmlToText,
  moveFolder,
  moveNotebook,
  movePageToNotebook,
  purgeOldTrash,
  reorderPages,
  restoreNotebook,
  savePage,
  searchAll,
  searchNotebook,
  trashNotebook,
} from '../../src/db/repo';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('notebooks', () => {
  it('creates a notebook from a template with its pages', async () => {
    const nb = await createNotebook({ template: 'grid', title: 'Math', initialPages: 4 });
    expect(nb.kind).toBe('notebook');
    expect(nb.paper.type).toBe('grid');
    const pages = await getPages(nb.id);
    expect(pages).toHaveLength(4);
    expect(pages.map((p) => p.order)).toEqual([0, 1, 2, 3]);
    expect((await db.notebooks.get(nb.id))!.pageCount).toBe(4);
  });

  it('creates a book with a theme and a first chapter', async () => {
    const nb = await createNotebook({ template: 'storybook', title: 'Tale', author: 'Me', theme: 'fantasy' });
    expect(nb.kind).toBe('book');
    expect(nb.theme).toBe('fantasy');
    expect(nb.font).toBe('Lora');
    const chapters = await getChapters(nb.id);
    expect(chapters).toHaveLength(1);
    const pages = await getPages(nb.id);
    expect(pages.every((p) => p.chapterId === chapters[0].id)).toBe(true);
  });

  it('trashes, restores, purges and deletes forever', async () => {
    const nb = await createNotebook({ title: 'Temp' });
    await trashNotebook(nb.id);
    expect((await db.notebooks.get(nb.id))!.trashedAt).not.toBeNull();
    await restoreNotebook(nb.id);
    expect((await db.notebooks.get(nb.id))!.trashedAt).toBeNull();
    await db.notebooks.update(nb.id, { trashedAt: Date.now() - 40 * 86400000 });
    await purgeOldTrash();
    expect(await db.notebooks.get(nb.id)).toBeUndefined();
    expect(await db.pages.where('notebookId').equals(nb.id).count()).toBe(0);

    const nb2 = await createNotebook({ title: 'Gone' });
    await deleteNotebookForever(nb2.id);
    expect(await db.notebooks.count()).toBe(0);
  });

  it('duplicates a notebook including chapters', async () => {
    const nb = await createNotebook({ template: 'storybook', title: 'Orig' });
    const pages = await getPages(nb.id);
    await savePage(pages[0].id, { html: '<p>hello</p>' });
    const copy = (await duplicateNotebook(nb.id))!;
    const copyPages = await getPages(copy.id);
    expect(copy.title).toBe('Orig (copy)');
    expect(copyPages[0].html).toBe('<p>hello</p>');
    const chapters = await getChapters(copy.id);
    expect(copyPages[0].chapterId).toBe(chapters[0].id);
  });
});

describe('pages', () => {
  it('adds, duplicates, reorders and deletes pages keeping order contiguous', async () => {
    const nb = await createNotebook({ title: 'P', initialPages: 2 });
    let pages = await getPages(nb.id);
    const inserted = await addPage(nb.id, 0);
    pages = await getPages(nb.id);
    expect(pages.map((p) => p.id)[1]).toBe(inserted.id);
    expect(pages.map((p) => p.order)).toEqual([0, 1, 2]);

    await savePage(pages[0].id, { html: '<p>first</p>' });
    const dup = (await duplicatePage(pages[0].id))!;
    pages = await getPages(nb.id);
    expect(pages[1].id).toBe(dup.id);
    expect(pages[1].html).toBe('<p>first</p>');

    const reversed = [...pages].reverse().map((p) => p.id);
    await reorderPages(nb.id, reversed);
    expect((await getPages(nb.id)).map((p) => p.id)).toEqual(reversed);

    await deletePage(reversed[0]);
    pages = await getPages(nb.id);
    expect(pages).toHaveLength(3);
    expect(pages.map((p) => p.order)).toEqual([0, 1, 2]);
    expect((await db.notebooks.get(nb.id))!.pageCount).toBe(3);
  });

  it('never deletes the last page, it clears it', async () => {
    const nb = await createNotebook({ title: 'One', initialPages: 1 });
    const [p] = await getPages(nb.id);
    await savePage(p.id, { html: '<p>x</p>' });
    await deletePage(p.id);
    const pages = await getPages(nb.id);
    expect(pages).toHaveLength(1);
    expect(pages[0].html).toBe('');
  });

  it('moves a page to another notebook', async () => {
    const a = await createNotebook({ title: 'A', initialPages: 2 });
    const b = await createNotebook({ title: 'B', initialPages: 1 });
    const [p] = await getPages(a.id);
    await movePageToNotebook(p.id, b.id);
    expect(await getPages(a.id)).toHaveLength(1);
    const bp = await getPages(b.id);
    expect(bp).toHaveLength(2);
    expect(bp[1].id).toBe(p.id);
  });

  it('stores searchable plain text and finds it', async () => {
    const nb = await createNotebook({ title: 'Diary', initialPages: 2 });
    const pages = await getPages(nb.id);
    await savePage(pages[1].id, { html: '<h2>Trip</h2><p>We saw a <strong>giraffe</strong> today</p>' });
    expect((await db.pages.get(pages[1].id))!.text).toBe('Trip We saw a giraffe today');
    const hits = await searchAll('giraffe');
    expect(hits).toHaveLength(1);
    expect(hits[0].page!.id).toBe(pages[1].id);
    expect((await searchAll('diary'))[0].notebook.id).toBe(nb.id);
    expect(await searchNotebook(nb.id, 'GIRAFFE')).toHaveLength(1);
  });
});

describe('chapters', () => {
  it('adds a chapter with its own page and reassigns pages on delete', async () => {
    const nb = await createNotebook({ template: 'storybook', title: 'Book', initialPages: 2 });
    const { chapter, page } = await addChapter(nb.id, 'The Storm');
    expect(page.chapterId).toBe(chapter.id);
    expect((await getChapters(nb.id)).map((c) => c.title)).toEqual(['Chapter 1', 'The Storm']);
    await deleteChapter(chapter.id);
    const chapters = await getChapters(nb.id);
    expect(chapters).toHaveLength(1);
    expect((await db.pages.get(page.id))!.chapterId).toBe(chapters[0].id);
  });
});

describe('folders', () => {
  it('nests folders, prevents cycles and keeps notebooks when deleted', async () => {
    const parent = await createFolder('School', null);
    const child = await createFolder('Math', parent.id);
    expect(await moveFolder(parent.id, child.id)).toBe(false);
    const nb = await createNotebook({ title: 'Algebra', folderId: child.id });
    await deleteFolder(child.id);
    expect((await db.notebooks.get(nb.id))!.folderId).toBe(parent.id);
    await moveNotebook(nb.id, null);
    expect((await db.notebooks.get(nb.id))!.folderId).toBeNull();
  });
});

describe('htmlToText', () => {
  it('separates blocks', () => {
    expect(htmlToText('<p>a</p><p>b</p><ul><li><p>c</p></li></ul>')).toBe('a b c');
  });
});
