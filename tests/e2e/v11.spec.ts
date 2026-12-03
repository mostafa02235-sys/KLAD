import { expect, test, type Page } from '@playwright/test';
import sharp from 'sharp';

async function onboard(page: Page) {
  await page.goto('/');
  await expect(page.getByTestId('welcome')).toBeVisible();
  await expect(page.getByTestId('splash')).toBeHidden({ timeout: 5000 });
  await page.getByTestId('get-started').click();
  for (let i = 0; i < 4; i++) await page.getByTestId('intro-next').click();
  await page.getByTestId('setup-name').fill('Mira');
  await page.getByTestId('setup-continue').click();
  await expect(page.getByTestId('home')).toBeVisible();
}

const waitSaved = (page: Page) => expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', { timeout: 10_000 });

test('Create New offers Normal Note and Notebook as two different experiences', async ({ page }) => {
  await onboard(page);
  await page.getByTestId('fab-create').click();
  const sheet = page.getByTestId('create-sheet');
  await expect(sheet.getByTestId('create-note')).toContainText('Normal Note');
  await expect(sheet.getByTestId('create-notebook')).toContainText('Notebook');
  // notebook → the paper notebook designer
  await sheet.getByTestId('create-notebook').click();
  await expect(page.getByTestId('create')).toBeVisible();
  // normal note → clean document editor, no paper page
  await page.goto('/#/');
  await page.getByTestId('fab-create').click();
  await page.getByTestId('create-note').click();
  await expect(page.getByTestId('note-editor')).toBeVisible();
  await expect(page.locator('.page')).toHaveCount(0);
  await expect(page.locator('.paper-base')).toHaveCount(0);
});

test('normal notes: rich text, checklist, tags, favorite, autosave, home section, library and search', async ({ page }) => {
  await onboard(page);
  await page.getByTestId('home-new-note').click();
  await page.getByTestId('note-title').fill('Trip packing');
  await page.getByTestId('note-body').click();
  await page.keyboard.type('Remember the charger', { delay: 5 });
  await page.keyboard.press('Shift+Home');
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.keyboard.press('End');
  await page.getByRole('button', { name: 'Bold' }).click();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Checklist' }).click();
  await page.keyboard.type('Passport');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Sunscreen');
  await page.locator('.note-content ul[data-type="taskList"] li').first().locator('input[type="checkbox"]').check();
  await page.getByTestId('note-fav').click();
  await page.getByTestId('note-menu').click();
  await page.getByRole('button', { name: 'Tags' }).click();
  await page.getByTestId('note-tag-input').fill('travel');
  await page.getByTestId('note-tag-input').press('Enter');
  await page.keyboard.press('Escape');
  await page.locator('.overlay').click({ position: { x: 5, y: 5 } });
  await waitSaved(page);

  // persisted after a reload
  await page.reload();
  await expect(page.getByTestId('note-title')).toHaveValue('Trip packing');
  await expect(page.getByTestId('note-body').locator('p > strong').first()).toHaveText('Remember the charger');
  await expect(page.locator('.note-content li[data-checked="true"]')).toContainText('Passport');
  await expect(page.locator('.note-content li[data-checked="false"]')).toContainText('Sunscreen');
  await expect(page.locator('.note-meta')).toContainText('#travel');

  // home section shows a document card with title, preview and favorite
  await page.goto('/#/');
  const card = page.getByTestId('home-notes').getByTestId('note-card').filter({ hasText: 'Trip packing' });
  await expect(card).toContainText('Remember the charger');
  await expect(card.locator('.fav-star')).toBeVisible();
  // list layout
  await page.getByTestId('home-notes').getByRole('tab', { name: 'List view' }).click();
  await expect(page.getByTestId('home-notes').locator('.note-list')).toBeVisible();
  // full library + filters
  await page.getByTestId('notes-see-all').click();
  await expect(page.getByTestId('notes-library')).toBeVisible();
  await page.getByTestId('notes-tag-travel').click();
  await expect(page.getByTestId('note-card')).toHaveCount(1);
  await page.getByTestId('notes-chip-favorites').click();
  await expect(page.getByTestId('note-card')).toHaveCount(1);
  // global search finds note content
  await page.goto('/#/search');
  await page.getByTestId('search-input').fill('sunscreen');
  await expect(page.getByTestId('search-notes')).toContainText('Trip packing');
  // notebooks and notes stay separate
  await page.goto('/#/notebooks');
  await expect(page.getByTestId('notebook-card').filter({ hasText: 'Trip packing' })).toHaveCount(0);
});

test('guided book creation: category, template, cover design, details, interior, then read', async ({ page }) => {
  await onboard(page);
  await page.getByTestId('qc-book').click();
  await expect(page.getByTestId('book-wizard')).toBeVisible();
  // 1 category
  await page.getByTestId('cat-mystery').click();
  // 2 template
  await page.getByTestId('tpl-mystery-noir').click();
  await page.getByTestId('wizard-next').click();
  // 3 cover customization
  await page.getByTestId('subtitle-input').fill('A Detective Story');
  await page.getByTestId('layout-band').click();
  await page.getByTestId('designer-tab-background').click();
  await page.getByTestId('border-double').click();
  await page.getByTestId('designer-tab-decor').click();
  await page.getByTestId('illu-compass').click();
  await page.getByTestId('designer-tab-back').click();
  await page.getByTestId('back-text').fill('Nobody saw the clock stop. Except her.');
  await expect(page.getByTestId('book-front').first()).toContainText('A Detective Story');
  await page.getByTestId('wizard-next').click();
  // 4 details
  await page.getByTestId('title-input').fill('Midnight at the Museum');
  await page.getByTestId('author-input').fill('Mira Hart');
  await page.getByTestId('wizard-next').click();
  // 5 interior
  await page.getByTestId('interior-romance').click();
  await page.getByTestId('wizard-next').click();
  // 6 review & create
  await expect(page.getByTestId('book-3d')).toBeVisible();
  await page.getByTestId('wizard-finish').click();
  await expect(page.getByTestId('editor')).toBeVisible();
  await expect(page.getByTestId('chapter-head')).toBeVisible();
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('The clock in the east wing stopped at midnight.');
  await page.getByTestId('next-page').click();
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Second page of the mystery.');
  await waitSaved(page);

  // design persisted on the book
  await page.goto('/#/books');
  await page.getByTestId('notebook-card').locator('.nb-cover-btn').first().click();
  const cover = page.getByTestId('reader-cover');
  await expect(cover.getByTestId('book-front')).toContainText('Midnight at the Museum');
  await expect(cover.locator('.layout-band')).toHaveCount(1);
  await expect(cover.locator('.bk-border.double')).toHaveCount(1);
  await page.getByTestId('face-back').click();
  await expect(page.getByTestId('book-back')).toContainText('Nobody saw the clock stop');
  await page.getByTestId('face-3d').click();
  await expect(page.getByTestId('book-spine')).toContainText('Midnight at the Museum');
  await page.getByTestId('face-front').click();
  await page.getByTestId('open-book').click();
  await expect(page.getByTestId('reader')).toBeVisible({ timeout: 4000 });
  await expect(page.getByTestId('book')).toContainText('The clock in the east wing');
  await page.getByTestId('reader-next').click();
  await expect(page.getByTestId('reader-page-label')).toContainText('2 / 6');
  await expect(page.getByTestId('book')).toContainText('Second page of the mystery');

  // edit the design later
  await page.getByTestId('close-book').click();
  await page.getByTestId('reader-design').click();
  await expect(page.getByTestId('book-wizard')).toBeVisible();
  await page.getByTestId('step-details').click();
  await page.getByTestId('title-input').fill('Midnight at the Old Museum');
  await page.getByTestId('wizard-save').click();
  await expect(page.getByTestId('reader-cover').getByTestId('book-front')).toContainText('Midnight at the Old Museum');
});

test('KLAD Studio: make text, emoji and drawn stickers, organize them in packs', async ({ page }) => {
  await onboard(page);
  // label sticker into a new pack
  await page.goto('/#/studio/new');
  await page.getByTestId('source-label').click();
  await page.getByTestId('sticker-text').fill('Done!');
  await page.getByTestId('to-style').click();
  await expect(page.getByTestId('sticker-result').locator('canvas')).toBeVisible();
  await page.getByRole('button', { name: 'Sparkles' }).click();
  await page.getByTestId('to-save').click();
  await page.getByTestId('sticker-name').fill('Done label');
  await page.getByTestId('new-pack').click();
  await page.getByTestId('prompt-input').fill('School');
  await page.getByTestId('dialog-confirm').click();
  await page.getByTestId('save-sticker').click();
  await expect(page.getByTestId('studio')).toBeVisible();
  // emoji sticker
  await page.getByTestId('studio-new').click();
  await page.getByTestId('source-emoji').click();
  await page.getByTestId('to-style').click();
  await page.getByTestId('caption').fill('yay');
  await page.getByTestId('to-save').click();
  await page.getByTestId('save-sticker').click();
  // hand-drawn sticker
  await page.getByTestId('studio-new').click();
  await page.getByTestId('source-draw').click();
  const pad = (await page.getByTestId('draw-pad').boundingBox())!;
  await page.mouse.move(pad.x + 40, pad.y + 60);
  await page.mouse.down();
  for (let i = 1; i <= 15; i++) await page.mouse.move(pad.x + 40 + i * 14, pad.y + 60 + Math.sin(i / 2) * 50);
  await page.mouse.up();
  await page.getByTestId('to-style').click();
  await page.getByTestId('to-save').click();
  await page.getByTestId('sticker-name').fill('Squiggle');
  await page.getByTestId('save-sticker').click();

  await expect(page.getByTestId('studio-grid').getByTestId('sticker-thumb')).toHaveCount(3);
  await page.getByTestId('pack-chip').filter({ hasText: 'School' }).click();
  await expect(page.getByTestId('studio-grid').getByTestId('sticker-thumb')).toHaveCount(1);
  // rename
  await page.getByTestId('studio-grid').getByTestId('sticker-thumb').first().click();
  await page.getByTestId('rename-sticker').click();
  await page.getByTestId('prompt-input').fill('All done!');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('studio-grid')).toContainText('All done!');
  // survives a restart
  await page.reload();
  await expect(page.getByTestId('studio-grid').getByTestId('sticker-thumb')).toHaveCount(3);
});

test('photo sticker: crop, remove a plain background and save', async ({ page }) => {
  await onboard(page);
  // a red ball photographed on white paper
  const png = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200"><rect width="240" height="200" fill="#fbfbf7"/><circle cx="120" cy="100" r="60" fill="#e0453a"/></svg>')).png().toBuffer();
  await page.goto('/#/studio/new');
  const chooser = page.waitForEvent('filechooser');
  await page.getByTestId('source-image').click();
  await (await chooser).setFiles({ name: 'ball.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('cropper')).toBeVisible();
  await page.getByRole('button', { name: 'Circle' }).click();
  await page.getByTestId('apply-crop').click();
  await page.getByRole('button', { name: 'Square' }).count(); // crop step done
  await page.getByTestId('auto-remove').click();
  // centre stays opaque, corner becomes transparent
  const alpha = await page.getByTestId('brush-canvas').locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const ctx = c.getContext('2d')!;
    const mid = ctx.getImageData(c.width / 2, c.height / 2, 1, 1).data[3];
    const edge = ctx.getImageData(c.width / 2, 2, 1, 1).data[3];
    return { mid, edge };
  });
  expect(alpha.mid).toBe(255);
  expect(alpha.edge).toBe(0);
  await page.getByTestId('to-style').click();
  await page.getByTestId('to-save').click();
  await page.getByTestId('sticker-name').fill('Red ball');
  await page.getByTestId('save-sticker').click();
  await expect(page.getByTestId('studio-grid')).toContainText('Red ball');
});

test('stickers go into notebooks, books and notes; they can be moved, rotated and are saved', async ({ page }) => {
  await onboard(page);
  // notebook page
  await page.goto('/#/create?template=lined');
  await page.getByTestId('title-input').fill('Scrapbook');
  await page.getByTestId('create-submit').click();
  await page.getByTestId('editor-menu').click();
  await page.getByTestId('menu-stickers').click();
  await page.getByTestId('picker-art').click();
  await page.getByTestId('art-star').click();
  const sticker = page.locator('.page.editing .page-sticker');
  await expect(sticker).toHaveCount(1);
  // rotate with the handle
  const handle = (await page.getByTestId('rotate-handle').boundingBox())!;
  const box = (await sticker.boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 80, box.y + box.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(sticker).toHaveAttribute('style', /rotate\(/);
  // move it
  const before = (await sticker.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 40, before.y + before.height / 2 + 60, { steps: 6 });
  await page.mouse.up();
  const after = (await sticker.boundingBox())!;
  expect(after.y).toBeGreaterThan(before.y + 20);
  await waitSaved(page);
  await page.reload();
  await expect(page.locator('.page.editing .page-sticker')).toHaveAttribute('style', /rotate\(/);

  // book page
  await page.goto('/#/create-book');
  await page.getByTestId('cat-children').click();
  await page.getByTestId('step-details').click();
  await page.getByTestId('title-input').fill('Sticker Story');
  await page.getByTestId('step-review').click();
  await page.getByTestId('wizard-finish').click();
  await expect(page.getByTestId('editor')).toBeVisible();
  await page.getByRole('tab', { name: /Draw/ }).click();
  await page.getByTestId('tool-sticker').click();
  await page.getByTestId('sticker-picker').getByRole('button', { name: 'Emoji' }).click();
  await page.getByTestId('sticker-picker').locator('.emoji-grid button').first().click();
  await expect(page.locator('.page.editing .page-sticker')).toHaveCount(1);
  await waitSaved(page);

  // normal note
  await page.goto('/#/');
  await page.getByTestId('home-new-note').click();
  await page.getByTestId('note-body').click();
  await page.keyboard.type('Look at this:');
  await page.getByRole('button', { name: 'Stickers' }).click();
  await page.getByTestId('picker-art').click();
  await page.getByTestId('art-heart').click();
  await expect(page.locator('.note-content .note-img-wrap.is-sticker img')).toBeVisible();
  await waitSaved(page);
  await page.reload();
  await expect(page.locator('.note-content .note-img-wrap.is-sticker img')).toBeVisible();
});

test('book PDF export includes the designed cover and chapter pages', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/create-book');
  await page.getByTestId('cat-fantasy').click();
  await page.getByTestId('step-details').click();
  await page.getByTestId('title-input').fill('Printable Tale');
  await page.getByTestId('step-review').click();
  await page.getByTestId('wizard-finish').click();
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Once upon a time.');
  await waitSaved(page);
  await page.getByTestId('editor-menu').click();
  await page.getByTestId('menu-export').click();
  const dl = page.waitForEvent('download', { timeout: 60_000 });
  await page.getByTestId('export-pdf').click();
  const file = await dl;
  expect(file.suggestedFilename()).toBe('Printable Tale.pdf');
  const { readFileSync } = await import('node:fs');
  const bytes = readFileSync((await file.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  // cover + 6 pages
  expect((bytes.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length).toBe(7);
});
