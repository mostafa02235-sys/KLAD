import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function onboard(page: Page, name = 'Mira') {
  await page.goto('/');
  await expect(page.getByTestId('welcome')).toBeVisible();
  await expect(page.getByTestId('splash')).toBeHidden({ timeout: 5000 });
  await page.getByTestId('get-started').click();
  for (let i = 0; i < 4; i++) await page.getByTestId('intro-next').click();
  await page.getByTestId('setup-name').fill(name);
  await page.getByTestId('setup-continue').click();
  await expect(page.getByTestId('home')).toBeVisible();
}

async function waitSaved(page: Page) {
  await expect(page.getByTestId('save-status')).toHaveAttribute('data-status', 'saved', { timeout: 10_000 });
}

async function createNotebook(page: Page, template: string, title: string) {
  await page.goto(`/#/create?template=${template}`);
  await page.getByTestId('title-input').fill(title);
  await page.getByTestId('create-submit').click();
  await expect(page.getByTestId('editor')).toBeVisible();
}

test('app starts, onboarding creates a profile and a welcome notebook', async ({ page }) => {
  await onboard(page);
  await expect(page.locator('.home-hello')).toContainText('Mira');
  await expect(page.getByTestId('continue-card')).toContainText('My first notebook');
  // all bottom navigation sections work
  for (const s of ['notebooks', 'books', 'discover', 'profile', 'home']) {
    await page.getByTestId(`nav-${s}`).click();
    await expect(page.getByTestId(s === 'notebooks' ? 'library-notebook' : s === 'books' ? 'library-book' : s)).toBeVisible();
  }
});

test('typing is autosaved and survives a reload', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'lined', 'Lecture notes');
  const editor = page.getByTestId('rich-text');
  await editor.click();
  await page.keyboard.type('Photosynthesis turns light into energy');
  await page.keyboard.press('Control+a');
  await page.getByRole('button', { name: 'Bold' }).click();
  await waitSaved(page);
  await page.reload();
  await expect(page.getByTestId('rich-text')).toContainText('Photosynthesis turns light into energy');
  await expect(page.getByTestId('rich-text').locator('strong')).toHaveCount(1);
});

test('drawing with undo/redo/eraser persists', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'blank', 'Sketches');
  await page.getByRole('tab', { name: /Draw/ }).click();
  const layer = page.getByTestId('ink-layer');
  const box = (await layer.boundingBox())!;
  const draw = async (y: number) => {
    await page.mouse.move(box.x + 40, box.y + y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + 40 + i * 12, box.y + y + Math.sin(i) * 8);
    await page.mouse.up();
  };
  await draw(80);
  await draw(160);
  const paths = layer.locator('svg.ink-svg > g > path');
  await expect(paths).toHaveCount(2);
  await page.getByTestId('ink-undo').click();
  await expect(paths).toHaveCount(1);
  await page.getByTestId('ink-redo').click();
  await expect(paths).toHaveCount(2);
  // shapes
  await page.getByTestId('tool-shape').click();
  await page.getByTestId('shape-ellipse').click();
  await page.mouse.move(box.x + 60, box.y + 220);
  await page.mouse.down();
  await page.mouse.move(box.x + 160, box.y + 300, { steps: 5 });
  await page.mouse.up();
  await expect(layer.locator('svg.ink-svg > g > ellipse')).toHaveCount(1);
  // eraser removes the first stroke
  await page.getByTestId('tool-eraser').click();
  await page.mouse.move(box.x + 100, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 100, box.y + 100, { steps: 6 });
  await page.mouse.up();
  await expect(paths).toHaveCount(1);
  await waitSaved(page);
  await page.reload();
  await page.getByRole('tab', { name: /Draw/ }).click();
  await expect(page.getByTestId('ink-layer').locator('svg.ink-svg > g > path')).toHaveCount(1);
  await expect(page.getByTestId('ink-layer').locator('svg.ink-svg > g > ellipse')).toHaveCount(1);
});

test('page navigation, adding pages and the overview', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'dotted', 'Planner');
  await expect(page.getByTestId('page-indicator')).toHaveText('1 / 3');
  await page.getByTestId('next-page').click();
  await expect(page.getByTestId('page-indicator')).toHaveText('2 / 3');
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Second page text');
  await page.getByTestId('next-page').click();
  await page.getByTestId('next-page').click(); // last page: "+" adds a page
  await expect(page.getByTestId('page-indicator')).toHaveText('4 / 4');
  await page.getByTestId('prev-page').click();
  await page.getByTestId('prev-page').click();
  await expect(page.getByTestId('rich-text')).toContainText('Second page text');
  await page.getByTestId('page-indicator').click();
  await expect(page.getByTestId('pages-overview')).toBeVisible();
  await expect(page.getByTestId('page-thumb')).toHaveCount(4);
  await page.getByTestId('add-page-thumb').click();
  await expect(page.getByTestId('page-thumb')).toHaveCount(5);
});

test('text overflowing a page flows onto the next page', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/create?template=lined');
  await page.getByTestId('title-input').fill('Long essay');
  await page.getByRole('tab', { name: 'A5' }).click();
  await page.getByTestId('create-submit').click();
  await page.getByTestId('rich-text').click();
  for (let i = 0; i < 26; i++) {
    await page.keyboard.type(`Line ${i + 1}`, { delay: 15 });
    await page.keyboard.press('Enter');
  }
  await expect(page.getByTestId('page-indicator')).toHaveText(/^2 \/ 3$/);
  await expect(page.getByTestId('rich-text')).toContainText('Line 26');
  // nothing was lost or reordered across the two pages
  await page.getByTestId('prev-page').click();
  await expect(page.getByTestId('page-indicator')).toHaveText('1 / 3');
  await expect(page.getByTestId('rich-text')).toContainText('Line 1');
  const first = await page.getByTestId('rich-text').innerText();
  await page.getByTestId('next-page').click();
  await expect(page.getByTestId('page-indicator')).toHaveText('2 / 3');
  await expect(page.getByTestId('rich-text')).toContainText('Line 26');
  const second = await page.getByTestId('rich-text').innerText();
  const lines = (first + '\n' + second).split('\n').map((l) => l.trim()).filter(Boolean);
  expect(lines).toEqual(Array.from({ length: 26 }, (_, i) => `Line ${i + 1}`));
});

test('book creation, opening animation, page flipping and chapters', async ({ page }) => {
  await onboard(page);
  // the old template link now opens the guided book wizard
  await page.goto('/#/create?template=storybook');
  await expect(page.getByTestId('book-wizard')).toBeVisible();
  await page.getByTestId('cat-fantasy').click();
  await page.getByTestId('step-details').click();
  await page.getByTestId('title-input').fill('The Moon Key');
  await page.getByTestId('author-input').fill('A. Writer');
  await page.getByTestId('step-review').click();
  await page.getByTestId('wizard-finish').click();
  await expect(page.getByTestId('editor')).toBeVisible();
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Once upon a time there was a key made of moonlight.');
  await page.getByTestId('chapters-btn').click();
  await page.getByTestId('add-chapter').click();
  await page.getByTestId('prompt-input').fill('The Journey');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.locator('.editor-title')).toContainText('The Journey');
  await waitSaved(page);
  await page.goto('/#/books');
  await page.getByTestId('notebook-card').filter({ hasText: 'The Moon Key' }).locator('.nb-cover-btn').click();
  await expect(page.getByTestId('reader-cover')).toBeVisible();
  await expect(page.getByTestId('reader-cover')).toContainText('by A. Writer');
  await page.getByTestId('open-book').click();
  await expect(page.getByTestId('reader')).toBeVisible({ timeout: 4000 });
  await expect(page.getByTestId('reader-page-label')).toContainText('1 / 7');
  await expect(page.getByTestId('book')).toContainText('Once upon a time');
  await page.getByTestId('reader-next').click();
  await expect(page.getByTestId('reader-page-label')).toContainText('2 / 7');
  // drag to flip
  const book = (await page.getByTestId('book').boundingBox())!;
  await page.mouse.move(book.x + book.width * 0.85, book.y + book.height / 2);
  await page.mouse.down();
  await page.mouse.move(book.x + book.width * 0.1, book.y + book.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByTestId('reader-page-label')).toContainText('3 / 7');
  // chapter navigation
  await page.getByTestId('reader-chapters').click();
  await page.getByTestId('chapters-sheet').getByText('The Journey').click();
  await expect(page.getByTestId('reader-page-label')).toContainText('7 / 7');
  await expect(page.getByTestId('book').getByTestId('chapter-head')).toContainText('The Journey');
});

test('background customization applies to the page', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'lined', 'Pretty');
  await page.getByTestId('editor-menu').click();
  await page.getByTestId('menu-page-design').click();
  await page.getByTestId('page-design').getByRole('button', { name: 'Pastel Gradients' }).click();
  await page.getByTestId('bg-grad-lagoon').click();
  await page.getByTestId('apply-design').click();
  await expect(page.locator('.page.editing .paper-base')).toHaveCSS('background-image', /linear-gradient/);
  await page.reload();
  await expect(page.locator('.page.editing .paper-base')).toHaveCSS('background-image', /linear-gradient/);
});

test('PDF export produces a real PDF', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'grid', 'Export me');
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Hello PDF');
  await waitSaved(page);
  await page.getByTestId('editor-menu').click();
  await page.getByTestId('menu-export').click();
  const downloadPromise = page.waitForEvent('download', { timeout: 45_000 });
  await page.getByTestId('export-pdf').click();
  const dl = await downloadPromise;
  expect(dl.suggestedFilename()).toBe('Export me.pdf');
  const bytes = readFileSync((await dl.path())!);
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
  expect(bytes.length).toBeGreaterThan(5000);
});

test('library: folders, favorites, search, trash and restore', async ({ page }) => {
  await onboard(page);
  await createNotebook(page, 'grid', 'Chemistry');
  await page.getByTestId('rich-text').click();
  await page.keyboard.type('Avogadro number');
  await waitSaved(page);
  await page.goto('/#/notebooks');
  await page.getByTestId('new-folder').click();
  await page.getByTestId('prompt-input').fill('Science');
  await page.getByTestId('dialog-confirm').click();
  await expect(page.getByTestId('folder-card')).toContainText('Science');
  const card = page.getByTestId('notebook-card').filter({ hasText: 'Chemistry' });
  await card.getByTestId('card-more').click();
  await page.getByRole('button', { name: 'Move to folder' }).click();
  await page.locator('.sheet').getByRole('button', { name: 'Science' }).click();
  await page.getByRole('button', { name: 'Move here' }).click();
  await expect(page.getByTestId('notebook-card').filter({ hasText: 'Chemistry' })).toHaveCount(0);
  await page.getByTestId('folder-card').click();
  await expect(page.getByTestId('notebook-card').filter({ hasText: 'Chemistry' })).toHaveCount(1);
  // search inside page content
  await page.goto('/#/search');
  await page.getByTestId('search-input').fill('avogadro');
  await expect(page.getByTestId('search-results')).toContainText('Chemistry');
  // trash & restore
  await page.goto('/#/notebooks');
  await page.getByTestId('chip-favorites').click();
  await page.getByTestId('chip-all').click();
  await page.getByTestId('folder-card').click();
  await page.getByTestId('notebook-card').getByTestId('card-more').click();
  await page.getByTestId('move-to-trash').click();
  await page.goto('/#/c/trash');
  await expect(page.getByTestId('notebook-card')).toHaveCount(1);
  await page.getByTestId('notebook-card').locator('.nb-cover-btn').click();
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByTestId('notebook-card')).toHaveCount(0);
});

test('settings: dark mode and Arabic RTL', async ({ page }) => {
  await onboard(page);
  await page.goto('/#/settings');
  await page.getByRole('tab', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('tab', { name: 'العربية' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
