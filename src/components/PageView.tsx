import { memo, type CSSProperties } from 'react';
import { PaperLayers, resolvePaper } from './Paper';
import { PAGE_SIZES, scaledInset } from '../design/papers';
import { BOOK_THEME_MAP, fontCss } from '../design/library';
import { inkToSvgMarkup } from '../editor/ink';
import { useAssetUrl } from '../lib/assets';
import type { Notebook, Page, PaperSettings, PlacedImage } from '../types';

export interface PageLayout {
  w: number;
  h: number;
  paper: PaperSettings;
  textBox: CSSProperties;
  textVars: CSSProperties;
  dark: boolean;
  ink: string;
  themeClass: string;
  /** chapter opening block (book chapter-start pages only) */
  chapterHead?: { top: number; height: number; left: number; right: number };
}

export function pageLayout(nb: Pick<Notebook, 'paper' | 'pageSize' | 'font' | 'theme' | 'kind'>, page?: Pick<Page, 'paper'> | null, opts: { chapterStart?: boolean } = {}): PageLayout {
  const size = PAGE_SIZES[nb.pageSize] ?? PAGE_SIZES.a4;
  const paper = page?.paper ?? nb.paper;
  const r = resolvePaper(paper);
  const theme = nb.kind === 'book' && nb.theme ? BOOK_THEME_MAP[nb.theme] : undefined;
  const inset = scaledInset(r.def, size.w);
  // keep book pages roomy and symmetric
  if (theme) {
    inset.left = Math.max(inset.left, 56);
    inset.right = Math.max(inset.right, 56);
    inset.top = Math.max(inset.top, 80);
    inset.bottom = Math.max(inset.bottom, 72);
  }
  const fontSize = theme?.fontSize ?? 18;
  let chapterHead: PageLayout['chapterHead'];
  if (theme && opts.chapterStart) {
    // chapter openings start lower on the page, like a printed book ("sink")
    const height = Math.round(size.h * 0.24);
    chapterHead = { top: inset.top, height, left: inset.left, right: inset.right };
    inset.top += height;
  }
  return {
    chapterHead,
    w: size.w,
    h: size.h,
    paper,
    dark: r.dark,
    ink: r.ink,
    themeClass: theme ? `book-theme theme-${theme.id}` : '',
    textBox: { position: 'absolute', top: inset.top, left: inset.left, right: inset.right, bottom: inset.bottom },
    textVars: {
      fontFamily: fontCss(nb.font),
      fontSize,
      color: r.ink,
      ['--rule' as string]: `${r.def.spacing}px`,
      ['--heading-font' as string]: theme ? fontCss(theme.headingFont) : 'inherit',
      ['--accent' as string]: theme?.accent ?? '#FF6B4A',
      lineHeight: `${r.def.spacing}px`,
    },
  };
}

export function ImageItem({ img }: { img: PlacedImage }) {
  const url = useAssetUrl(img.assetId);
  const sticker = img.kind === 'sticker';
  return (
    <div className={`page-image ${sticker ? 'page-sticker' : ''}`} style={{ left: img.x, top: img.y, width: img.w, height: img.h, transform: img.rotation ? `rotate(${img.rotation}deg)` : undefined }}>
      {url ? <img src={url} alt="" draggable={false} /> : <div className="page-image-ph" />}
    </div>
  );
}

/** Photos sit under the writing; stickers decorate on top of it. Array order = layer order. */
export function ImageLayer({ images, layer }: { images: PlacedImage[]; layer: 'under' | 'over' }) {
  return (
    <>
      {images
        .filter((im) => (layer === 'over') === (im.kind === 'sticker'))
        .map((im) => (
          <ImageItem key={im.id} img={im} />
        ))}
    </>
  );
}

const NUMWORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];

/** The designed opening of a chapter, styled by the book's interior theme. */
export function ChapterHead({ nb, L, title, number }: { nb: Pick<Notebook, 'theme'>; L: PageLayout; title?: string; number?: number }) {
  const theme = nb.theme ? BOOK_THEME_MAP[nb.theme] : undefined;
  if (!theme || !L.chapterHead) return null;
  const style = theme.chapterStyle ?? 'ornament';
  const { top, height, left, right } = L.chapterHead;
  const n = number ?? 1;
  const label = `Chapter ${NUMWORDS[n] ?? n}`;
  return (
    <div className={`chapter-head chs-${style}`} style={{ top, height, left, right, color: L.ink, ['--accent' as string]: theme.accent, ['--heading-font' as string]: fontCss(theme.headingFont) }} data-testid="chapter-head">
      {style === 'numeral' && <div className="ch-num">{n}</div>}
      {style === 'banner' ? (
        <>
          <div className="ch-kicker">{label}</div>
          <div className="ch-banner">
            <span>{title}</span>
          </div>
        </>
      ) : (
        <>
          {style !== 'numeral' && <div className="ch-kicker">{style === 'drop' ? `${n}.` : label}</div>}
          <div className="ch-title">{title}</div>
          {style === 'ornament' && <div className="ch-orn">{theme.ornament}</div>}
          {style === 'script' && (
            <svg className="ch-swash" viewBox="0 0 200 20">
              <path d="M10 12 C60 -4 90 26 140 8 S190 10 195 6" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          )}
          {style === 'drop' && <div className="ch-line" />}
        </>
      )}
    </div>
  );
}

/** Running head + folio (page number) for book pages. */
function BookFurniture({ nb, L, pageNumber, runningHead, chapterStart, side }: { nb: Notebook; L: PageLayout; pageNumber?: number; runningHead?: string; chapterStart?: boolean; side: 'left' | 'right' }) {
  const theme = nb.theme ? BOOK_THEME_MAP[nb.theme] : undefined;
  const header = theme?.header ?? 'chapter';
  const footer = theme?.footer ?? 'center';
  const head = chapterStart || header === 'none' ? null : header === 'split' ? (side === 'left' ? nb.title : (runningHead ?? nb.title)) : runningHead;
  const align = footer === 'outer' ? (side === 'left' ? 'left' : 'right') : 'center';
  return (
    <>
      {head && (
        <div className="running-head" style={{ color: L.ink }}>
          {head}
        </div>
      )}
      {pageNumber != null && (
        <div className={`page-number folio-${footer}`} style={{ color: L.ink, textAlign: align, paddingLeft: L.textBox.left as number, paddingRight: L.textBox.right as number }}>
          {footer === 'ornament' ? `${theme?.ornament ?? '·'}  ${pageNumber}  ${theme?.ornament ?? '·'}` : pageNumber}
        </div>
      )}
    </>
  );
}

export interface PageViewProps {
  notebook: Notebook;
  page: Page;
  pageNumber?: number;
  runningHead?: string;
  chapterStart?: boolean;
  chapterNumber?: number;
  /** which side of a spread the page is on (books) */
  side?: 'left' | 'right';
  className?: string;
  style?: CSSProperties;
}

/** Faithful, non-interactive render of a page — used for thumbnails, reader and export. */
export const PageView = memo(function PageView({ notebook, page, pageNumber, runningHead, chapterStart, chapterNumber, side, className = '', style }: PageViewProps) {
  const isBook = notebook.kind === 'book';
  const L = pageLayout(notebook, page, { chapterStart: isBook && chapterStart });
  const theme = isBook && notebook.theme ? BOOK_THEME_MAP[notebook.theme] : undefined;
  return (
    <div className={`page ${L.themeClass} ${L.dark ? 'is-dark' : ''} ${className}`} style={{ width: L.w, height: L.h, ...style }} data-page-id={page.id}>
      <PaperLayers paper={L.paper} w={L.w} h={L.h} />
      {theme?.texture && <div className="book-texture" />}
      <ImageLayer images={page.images} layer="under" />
      {isBook && chapterStart && <ChapterHead nb={notebook} L={L} title={runningHead} number={chapterNumber} />}
      <div className={`page-text ${chapterStart ? 'chapter-start' : ''}`} style={{ ...L.textBox, ...L.textVars }} dangerouslySetInnerHTML={{ __html: page.html }} />
      <ImageLayer images={page.images} layer="over" />
      {page.ink.length > 0 && <svg className="page-ink" viewBox={`0 0 ${L.w} ${L.h}`} width={L.w} height={L.h} dangerouslySetInnerHTML={{ __html: inkToSvgMarkup(page.ink) }} />}
      {isBook ? (
        <BookFurniture nb={notebook} L={L} pageNumber={pageNumber} runningHead={runningHead} chapterStart={chapterStart} side={side ?? (pageNumber != null && pageNumber % 2 === 0 ? 'left' : 'right')} />
      ) : (
        pageNumber != null && (
          <div className="page-number" style={{ color: L.ink }}>
            {pageNumber}
          </div>
        )
      )}
    </div>
  );
});

/** Scales a fixed-size page to fit a box. */
export function ScaledPage({ width, children, pageW, pageH }: { width: number; pageW: number; pageH: number; children: React.ReactNode }) {
  const k = width / pageW;
  return (
    <div className="scaled-page" style={{ width, height: pageH * k }}>
      <div style={{ width: pageW, height: pageH, transform: `scale(${k})`, transformOrigin: '0 0' }}>{children}</div>
    </div>
  );
}
