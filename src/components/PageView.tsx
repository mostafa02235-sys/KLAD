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
}

export function pageLayout(nb: Pick<Notebook, 'paper' | 'pageSize' | 'font' | 'theme' | 'kind'>, page?: Pick<Page, 'paper'> | null): PageLayout {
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
  return {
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
  return (
    <div className="page-image" style={{ left: img.x, top: img.y, width: img.w, height: img.h }}>
      {url ? <img src={url} alt="" draggable={false} /> : <div className="page-image-ph" />}
    </div>
  );
}

export interface PageViewProps {
  notebook: Notebook;
  page: Page;
  pageNumber?: number;
  runningHead?: string;
  chapterStart?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Faithful, non-interactive render of a page — used for thumbnails, reader and export. */
export const PageView = memo(function PageView({ notebook, page, pageNumber, runningHead, chapterStart, className = '', style }: PageViewProps) {
  const L = pageLayout(notebook, page);
  return (
    <div className={`page ${L.themeClass} ${L.dark ? 'is-dark' : ''} ${className}`} style={{ width: L.w, height: L.h, ...style }} data-page-id={page.id}>
      <PaperLayers paper={L.paper} w={L.w} h={L.h} />
      {page.images.map((im) => (
        <ImageItem key={im.id} img={im} />
      ))}
      <div className={`page-text ${chapterStart ? 'chapter-start' : ''}`} style={{ ...L.textBox, ...L.textVars }} dangerouslySetInnerHTML={{ __html: page.html }} />
      {page.ink.length > 0 && <svg className="page-ink" viewBox={`0 0 ${L.w} ${L.h}`} width={L.w} height={L.h} dangerouslySetInnerHTML={{ __html: inkToSvgMarkup(page.ink) }} />}
      {notebook.kind === 'book' && runningHead && (
        <div className="running-head" style={{ color: L.ink }}>
          {runningHead}
        </div>
      )}
      {pageNumber != null && (
        <div className="page-number" style={{ color: L.ink }}>
          {pageNumber}
        </div>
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
