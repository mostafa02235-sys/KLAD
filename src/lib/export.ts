import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { PageView, pageLayout } from '../components/PageView';
import { CoverArt } from '../components/CoverArt';
import { PAGE_SIZES } from '../design/papers';
import { assetUrl } from './assets';
import { getChapters, getPages } from '../db/repo';
import { db } from '../db/db';
import type { Chapter, ID, Notebook, Page } from '../types';

export interface ExportOptions {
  quality: 1 | 2 | 3;
  includeBackground: boolean;
  includeCover?: boolean;
  pageIds?: ID[];
  onProgress?: (p: number) => void;
}

let fontCssPromise: Promise<string> | null = null;

async function warmAssets(nb: Notebook, pages: Page[]) {
  const ids = new Set<ID>();
  if (nb.cover.imageAssetId) ids.add(nb.cover.imageAssetId);
  if (nb.paper.background.assetId) ids.add(nb.paper.background.assetId);
  for (const p of pages) {
    p.images.forEach((i) => ids.add(i.assetId));
    if (p.paper?.background.assetId) ids.add(p.paper.background.assetId);
  }
  await Promise.all([...ids].map((id) => assetUrl(id)));
}

async function waitImages(node: HTMLElement) {
  const imgs = [...node.querySelectorAll('img')];
  await Promise.all(imgs.map((im) => (im.complete ? (im.decode?.().catch(() => {}) ?? null) : new Promise((r) => ((im.onload = r), (im.onerror = r))))));
}

/** Render a React element offscreen and rasterise it. */
async function rasterize(el: React.ReactElement, w: number, h: number, pixelRatio: number): Promise<HTMLCanvasElement> {
  const { toCanvas, getFontEmbedCSS } = await import('html-to-image');
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${w}px;height:${h}px;pointer-events:none;z-index:-1;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(el));
    await document.fonts?.ready;
    const node = host.firstElementChild as HTMLElement;
    await waitImages(node);
    if (!fontCssPromise) fontCssPromise = getFontEmbedCSS(node).catch(() => '');
    const fontEmbedCSS = await fontCssPromise;
    return await toCanvas(node, { pixelRatio, width: w, height: h, fontEmbedCSS, cacheBust: false, backgroundColor: '#ffffff' });
  } finally {
    root.unmount();
    host.remove();
  }
}

function chapterInfo(pages: Page[], chapters: Chapter[]) {
  const titles = new Map(chapters.map((c) => [c.id, c.title]));
  const numbers = new Map(chapters.map((c, i) => [c.id, i + 1]));
  const seen = new Set<ID>();
  return pages.map((p) => {
    const start = !!p.chapterId && !seen.has(p.chapterId);
    if (p.chapterId) seen.add(p.chapterId);
    return { head: p.chapterId ? titles.get(p.chapterId) : undefined, start, number: p.chapterId ? numbers.get(p.chapterId) : undefined };
  });
}

function stripBg(nb: Notebook, p: Page, include: boolean): { nb: Notebook; p: Page } {
  if (include) return { nb, p };
  const plain = (x: Notebook['paper']) => ({ type: x.type, background: { kind: 'none' as const } });
  return { nb: { ...nb, paper: plain(nb.paper) }, p: { ...p, paper: p.paper ? plain(p.paper) : null } };
}

export async function renderPageCanvas(nb: Notebook, page: Page, opts: { quality: number; includeBackground: boolean; pageNumber?: number; head?: string; chapterStart?: boolean; chapterNumber?: number }) {
  await warmAssets(nb, [page]);
  const L = pageLayout(nb, page);
  const { nb: n2, p: p2 } = stripBg(nb, page, opts.includeBackground);
  return rasterize(createElement(PageView, { notebook: n2, page: p2, pageNumber: opts.pageNumber, runningHead: opts.head, chapterStart: opts.chapterStart, chapterNumber: opts.chapterNumber }), L.w, L.h, opts.quality);
}

export async function exportPdf(notebookId: ID, opts: ExportOptions): Promise<Blob> {
  const nb = await db.notebooks.get(notebookId);
  if (!nb) throw new Error('Notebook not found');
  let pages = await getPages(notebookId);
  const chapters = nb.kind === 'book' ? await getChapters(notebookId) : [];
  const info = chapterInfo(pages, chapters);
  const indexOf = new Map(pages.map((p, i) => [p.id, i]));
  if (opts.pageIds?.length) {
    const wanted = new Set(opts.pageIds);
    pages = pages.filter((p) => wanted.has(p.id));
  }
  await warmAssets(nb, pages);
  const { jsPDF } = await import('jspdf');
  const size = PAGE_SIZES[nb.pageSize] ?? PAGE_SIZES.a4;
  const [pw, ph] = size.pt;
  const orientation = pw > ph ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ unit: 'pt', format: [pw, ph], orientation, compress: true });
  pdf.setProperties({ title: nb.title, author: nb.author || 'KLAD', creator: 'KLAD' });
  const L = pageLayout(nb);
  const total = pages.length + (opts.includeCover ? 1 : 0);
  let first = true;
  let done = 0;
  const add = (canvas: HTMLCanvasElement) => {
    if (!first) pdf.addPage([pw, ph], orientation);
    first = false;
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, pw, ph, undefined, 'FAST');
    opts.onProgress?.(++done / total);
  };
  if (opts.includeCover) {
    const cover = createElement(CoverArt, { cover: nb.cover, title: nb.title, author: nb.author, kind: nb.kind, width: L.w, style: { height: L.h, borderRadius: 0, boxShadow: 'none' } });
    add(await rasterize(cover, L.w, L.h, opts.quality));
  }
  for (const p of pages) {
    const i = indexOf.get(p.id) ?? 0;
    add(
      await renderPageCanvas(nb, p, {
        quality: opts.quality,
        includeBackground: opts.includeBackground,
        pageNumber: nb.kind === 'book' ? i + 1 : undefined,
        head: info[i]?.head,
        chapterStart: info[i]?.start,
        chapterNumber: info[i]?.number,
      }),
    );
    // yield to keep the UI responsive on big notebooks
    await new Promise((r) => setTimeout(r, 0));
  }
  return pdf.output('blob');
}

export async function exportPagePng(notebookId: ID, pageId: ID, quality = 2, includeBackground = true): Promise<Blob> {
  const nb = await db.notebooks.get(notebookId);
  const page = await db.pages.get(pageId);
  if (!nb || !page) throw new Error('Page not found');
  const canvas = await renderPageCanvas(nb, page, { quality, includeBackground, pageNumber: nb.kind === 'book' ? page.order + 1 : undefined });
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not encode image'))), 'image/png'));
}

/** Browser printing: render pages to images inside a hidden iframe and open the print dialog. */
export async function printNotebook(notebookId: ID, opts: ExportOptions): Promise<void> {
  const nb = await db.notebooks.get(notebookId);
  if (!nb) return;
  let pages = await getPages(notebookId);
  if (opts.pageIds?.length) pages = pages.filter((p) => opts.pageIds!.includes(p.id));
  const size = PAGE_SIZES[nb.pageSize];
  const urls: string[] = [];
  for (const [i, p] of pages.entries()) {
    const c = await renderPageCanvas(nb, p, { quality: opts.quality, includeBackground: opts.includeBackground, pageNumber: nb.kind === 'book' ? p.order + 1 : undefined });
    urls.push(c.toDataURL('image/jpeg', 0.92));
    opts.onProgress?.((i + 1) / pages.length);
  }
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(`<!doctype html><html><head><title>${nb.title.replace(/</g, '')}</title><style>@page{size:${size.pt[0]}pt ${size.pt[1]}pt;margin:0}body{margin:0}img{width:100%;height:100vh;object-fit:contain;display:block;page-break-after:always}</style></head><body>${urls.map((u) => `<img src="${u}">`).join('')}</body></html>`);
  doc.close();
  await new Promise((r) => setTimeout(r, 400));
  frame.contentWindow?.focus();
  frame.contentWindow?.print();
  setTimeout(() => frame.remove(), 60_000);
}
