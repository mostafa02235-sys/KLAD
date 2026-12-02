import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../src/db/db';
import { createNotebook, getPages } from '../../src/db/repo';
import { flushSaves, hasPending, queueSave, recoverWAL } from '../../src/db/autosave';
import { exportBackup, importBackup } from '../../src/db/backup';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
  localStorage.clear();
});

describe('autosave', () => {
  it('debounces edits, writes a WAL entry and commits atomically', async () => {
    const nb = await createNotebook({ title: 'Auto' });
    const [p] = await getPages(nb.id);
    queueSave(p.id, { html: '<p>one</p>' });
    queueSave(p.id, { ink: [{ id: 's1', type: 'stroke', pen: 'ballpoint', color: '#000', size: 3, points: [[1, 2, 0.5]] }] });
    expect(hasPending()).toBe(true);
    expect(localStorage.getItem(`klad:wal:${p.id}`)).toContain('one');
    await flushSaves();
    const saved = (await db.pages.get(p.id))!;
    expect(saved.html).toBe('<p>one</p>');
    expect(saved.text).toBe('one');
    expect(saved.ink).toHaveLength(1);
    expect(localStorage.getItem(`klad:wal:${p.id}`)).toBeNull();
    expect((await db.notebooks.get(nb.id))!.lastPageId).toBe(p.id);
  });

  it('recovers edits left in the WAL after a crash', async () => {
    const nb = await createNotebook({ title: 'Crash' });
    const [p] = await getPages(nb.id);
    localStorage.setItem(`klad:wal:${p.id}`, JSON.stringify({ patch: { html: '<p>unsaved words</p>' }, ts: Date.now() + 1000 }));
    expect(await recoverWAL()).toBe(1);
    expect((await db.pages.get(p.id))!.html).toBe('<p>unsaved words</p>');
    expect(localStorage.getItem(`klad:wal:${p.id}`)).toBeNull();
  });

  it('ignores stale WAL entries', async () => {
    const nb = await createNotebook({ title: 'Stale' });
    const [p] = await getPages(nb.id);
    localStorage.setItem(`klad:wal:${p.id}`, JSON.stringify({ patch: { html: '<p>old</p>' }, ts: 1 }));
    expect(await recoverWAL()).toBe(0);
    expect((await db.pages.get(p.id))!.html).toBe('');
  });
});

describe('backup', () => {
  it('round-trips the whole library', async () => {
    const nb = await createNotebook({ title: 'Keep me', initialPages: 2 });
    const pages = await getPages(nb.id);
    queueSave(pages[1].id, { html: '<p>precious</p>' });
    await flushSaves();
    const blob = await exportBackup();
    const text = await blob.text();
    await Promise.all(db.tables.map((t) => t.clear()));
    expect(await db.notebooks.count()).toBe(0);
    const res = await importBackup(text);
    expect(res.notebooks).toBe(1);
    expect((await db.pages.get(pages[1].id))!.html).toBe('<p>precious</p>');
  });

  it('rejects foreign files', async () => {
    await expect(importBackup('{"hello":1}')).rejects.toThrow();
  });
});
