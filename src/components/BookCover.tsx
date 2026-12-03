import { memo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { fontCss } from '../design/library';
import { ILLUSTRATION_MAP, ORNAMENT_MAP, ornateCorners } from '../design/coverArt';
import { patternStyle, StickerSvg } from './CoverArt';
import { useAssetUrl } from '../lib/assets';
import { db } from '../db/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { t } from '../i18n';
import type { CoverDesign } from '../types';

export interface BookInfo {
  title: string;
  author?: string;
  description?: string;
}

export function coverBackground(c: CoverDesign): string {
  if (c.gradient === 'none') return c.color;
  if (c.gradient === 'radial') return `radial-gradient(circle at 50% 38%, ${c.color} 0%, ${c.color2} 85%)`;
  return `linear-gradient(${c.gradientAngle ?? 160}deg, ${c.color} 0%, ${c.color2} 100%)`;
}

function Ornament({ c, color, w = '4.2em' }: { c: CoverDesign; color: string; w?: string }) {
  const o = c.ornament && c.ornament !== 'none' ? ORNAMENT_MAP[c.ornament] : null;
  if (!o) return null;
  return <svg className="bk-orn" viewBox="0 0 120 24" style={{ width: w }} dangerouslySetInnerHTML={{ __html: o.svg(color) }} />;
}

function Border({ c, color }: { c: CoverDesign; color: string }) {
  const b = c.border ?? 'none';
  if (b === 'none') return null;
  if (b === 'ornate') {
    const bg = ornateCorners(color);
    return (
      <>
        <div className="bk-border thin" style={{ borderColor: color, inset: '0.55em 0.55em 0.55em 0.9em', opacity: 0.55 }} />
        {[0, 90, 180, 270].map((r) => (
          <div key={r} className={`bk-corner c${r}`} style={{ backgroundImage: bg, transform: `rotate(${r}deg)` }} />
        ))}
      </>
    );
  }
  if (b === 'corners')
    return (
      <>
        {['tl', 'tr', 'bl', 'br'].map((k) => (
          <div key={k} className={`bk-cl ${k}`} style={{ borderColor: color }} />
        ))}
      </>
    );
  return <div className={`bk-border ${b}`} style={{ borderColor: color }} />;
}

function CustomSticker({ id, size }: { id: string; size: string }) {
  const st = useLiveQuery(() => db.stickers.get(id), [id]);
  const url = useAssetUrl(st?.assetId);
  return url ? <img src={url} alt="" className="bk-sticker-img" style={{ maxWidth: size, maxHeight: size }} draggable={false} /> : null;
}

function Art({ c, size, fill = false }: { c: CoverDesign; size: string; fill?: boolean }) {
  const photo = useAssetUrl(c.photoAssetId);
  const accent = c.accent ?? c.textColor;
  if (photo)
    return (
      <div className={`bk-photo shape-${c.photoShape ?? 'rect'} ${fill ? 'fill' : ''}`} style={fill ? undefined : { width: size, height: size }}>
        <img src={photo} alt="" draggable={false} />
      </div>
    );
  if (c.illustration && c.illustration !== 'none')
    return <svg className="bk-illu" viewBox="0 0 100 100" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: ILLUSTRATION_MAP[c.illustration].svg(c.textColor, accent) }} />;
  if (c.stickerId) return <CustomSticker id={c.stickerId} size={size} />;
  if (c.sticker && c.sticker !== 'none') return <StickerSvg sticker={c.sticker} size={size} />;
  return null;
}

/** Front cover of a book — every field of the cover designer is reflected here. */
export const BookFront = memo(function BookFront({ cover: c, book, width, height, className = '', style }: { cover: CoverDesign; book: BookInfo; width: number; height?: number; className?: string; style?: CSSProperties }) {
  const bgImg = useAssetUrl(c.imageAssetId);
  const H = height ?? Math.round(width * 1.42);
  const layout = c.layout ?? 'classic';
  const accent = c.accent ?? c.textColor;
  const scale = c.titleScale ?? 1;
  const align = c.textAlign ?? 'center';
  const titleFont = fontCss(c.font);
  const title = <div className="bk-title" style={{ fontFamily: titleFont, fontSize: `${1.32 * scale}em` }}>{book.title || t('Your Title')}</div>;
  const subtitle = c.subtitle ? <div className="bk-sub" style={{ fontFamily: titleFont }}>{c.subtitle}</div> : null;
  const author = book.author ? <div className="bk-author" style={{ fontFamily: fontCss(c.authorFont ?? c.font) }}>{book.author}</div> : null;
  const rule = <div className="bk-rule" style={{ background: accent }} />;
  const orn = <Ornament c={c} color={accent} />;
  const art = (sz: string) => <Art c={c} size={sz} />;
  const hasArt = !!(c.photoAssetId || (c.illustration && c.illustration !== 'none') || c.stickerId || (c.sticker && c.sticker !== 'none'));

  let content: ReactNode;
  switch (layout) {
    case 'centered':
      content = (
        <>
          <div className="bk-flex" />
          {hasArt && <div className="bk-art-slot small">{art('2.6em')}</div>}
          {orn}
          {title}
          {subtitle}
          {rule}
          <div className="bk-flex" />
          {author}
        </>
      );
      break;
    case 'top':
      content = (
        <>
          {title}
          {subtitle}
          {orn}
          <div className="bk-art-slot">{art('5.4em')}</div>
          {author}
        </>
      );
      break;
    case 'bottom':
      content = (
        <>
          {author && <div className="bk-author top">{book.author}</div>}
          <div className="bk-art-slot">{art('5.4em')}</div>
          {orn}
          {title}
          {subtitle}
        </>
      );
      break;
    case 'band':
      content = (
        <>
          {author && <div className="bk-author top">{book.author}</div>}
          <div className="bk-art-slot">{hasArt ? art('4em') : null}</div>
          <div className="bk-band" style={{ background: accent, color: c.color }}>
            {title}
            {subtitle}
          </div>
          {orn}
          <div style={{ height: '0.8em' }} />
        </>
      );
      break;
    case 'split':
      content = (
        <>
          <div className="bk-split-art">{hasArt ? <Art c={c} size="5em" fill /> : <div className="bk-split-fill" style={{ background: accent }} />}</div>
          <div className="bk-split-panel" style={{ background: 'rgba(255,255,255,.12)' }}>
            {title}
            {subtitle}
            {rule}
            {author}
          </div>
        </>
      );
      break;
    case 'frame':
      content = (
        <>
          <div className="bk-art-slot">{art('4.4em')}</div>
          <div className="bk-label" style={{ borderColor: accent, background: 'rgba(255,250,240,.9)', color: c.textColor === '#FFFFFF' ? '#2B2620' : c.textColor }}>
            {title}
            {subtitle}
            <Ornament c={c} color={accent} w="3em" />
            {author}
          </div>
        </>
      );
      break;
    default:
      content = (
        <>
          {title}
          {subtitle}
          {rule}
          <div className="bk-art-slot">{art('4.8em')}</div>
          {orn}
          {author}
        </>
      );
  }

  return (
    <div className={`bk bk-front layout-${layout} align-${align} ${className}`} style={{ width, height: H, fontSize: width / 10, background: coverBackground(c), color: c.textColor, ...style }} data-testid="book-front">
      <div className="cover-pattern" style={patternStyle(c.pattern)} />
      {bgImg && <img className="cover-img" src={bgImg} alt="" draggable={false} />}
      {bgImg && <div className="cover-img-shade" />}
      <Border c={c} color={accent} />
      <div className="bk-content">{content}</div>
      <div className="cover-spine" />
      <div className="cover-gloss" />
    </div>
  );
});

export const BookBack = memo(function BookBack({ cover: c, book, width, height }: { cover: CoverDesign; book: BookInfo; width: number; height?: number }) {
  const H = height ?? Math.round(width * 1.42);
  const accent = c.accent ?? c.textColor;
  const bg = c.backColor ? `linear-gradient(160deg, ${c.backColor}, ${c.color2})` : `linear-gradient(200deg, ${c.color2} 0%, ${c.color} 100%)`;
  const blurb = c.backText || book.description || t('Write a short blurb for the back cover in the book designer.');
  return (
    <div className="bk bk-back" style={{ width, height: H, fontSize: width / 10, background: bg, color: c.textColor }} data-testid="book-back">
      <div className="cover-pattern" style={patternStyle(c.pattern)} />
      <Border c={c} color={accent} />
      <div className="bk-content back">
        <div className="bk-back-title" style={{ fontFamily: fontCss(c.font) }}>
          {book.title || t('Your Title')}
        </div>
        <Ornament c={c} color={accent} w="3.4em" />
        <p className="bk-blurb">{blurb}</p>
        <div className="bk-flex" />
        <div className="bk-back-foot">
          <span className="bk-author" style={{ fontFamily: fontCss(c.authorFont ?? c.font) }}>
            {book.author}
          </span>
          <span className="bk-barcode" aria-hidden>
            {Array.from({ length: 22 }, (_, i) => (
              <i key={i} style={{ width: [1, 2, 1, 3][i % 4] }} />
            ))}
          </span>
        </div>
      </div>
    </div>
  );
});

export const BookSpine = memo(function BookSpine({ cover: c, book, width, height }: { cover: CoverDesign; book: BookInfo; width: number; height: number }) {
  const accent = c.accent ?? c.textColor;
  const style = c.spineStyle ?? 'plain';
  return (
    <div className={`bk-spine spine-${style}`} style={{ width, height, background: c.spineColor ?? `linear-gradient(90deg, ${c.color2}, ${c.color} 50%, ${c.color2})`, color: c.textColor, fontSize: Math.max(8, width / 2.4), ['--accent' as string]: accent }} data-testid="book-spine">
      {(style === 'bands' || style === 'gilded') && (
        <>
          <i className="sp-band top" />
          <i className="sp-band bottom" />
        </>
      )}
      {style === 'stripe' && <i className="sp-stripe" />}
      <span className="sp-title" style={{ fontFamily: fontCss(c.font) }}>
        {book.title || t('Your Title')}
      </span>
      {book.author && <span className="sp-author">{book.author}</span>}
    </div>
  );
});

/** A rotatable 3D book: front, spine, page edges and back. */
export function Book3D({ cover, book, width = 180, initial = -28 }: { cover: CoverDesign; book: BookInfo; width?: number; initial?: number }) {
  const [rot, setRot] = useState(initial);
  const drag = useRef<{ x: number; r: number } | null>(null);
  const H = Math.round(width * 1.42);
  const D = Math.round(width * 0.16);
  return (
    <div className="b3d-wrap">
      <div
        className="b3d-scene"
        style={{ width: width + D, height: H + 20 }}
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          drag.current = { x: e.clientX, r: rot };
        }}
        onPointerMove={(e) => drag.current && setRot(drag.current.r + (e.clientX - drag.current.x) * 0.6)}
        onPointerUp={() => (drag.current = null)}
        data-testid="book-3d"
      >
        <div className="b3d" style={{ width, height: H, transform: `rotateX(-6deg) rotateY(${rot}deg)`, transition: drag.current ? 'none' : undefined }}>
          <div className="b3d-face" style={{ transform: `translateZ(${D / 2}px)` }}>
            <BookFront cover={cover} book={book} width={width} height={H} />
          </div>
          <div className="b3d-face" style={{ transform: `rotateY(180deg) translateZ(${D / 2}px)` }}>
            <BookBack cover={cover} book={book} width={width} height={H} />
          </div>
          <div className="b3d-face" style={{ width: D, left: (width - D) / 2, transform: `rotateY(-90deg) translateZ(${width / 2}px)` }}>
            <BookSpine cover={cover} book={book} width={D} height={H} />
          </div>
          <div className="b3d-face b3d-pages" style={{ width: D - 4, left: (width - D) / 2 + 2, height: H - 8, top: 4, transform: `rotateY(90deg) translateZ(${width / 2 - 3}px)` }} />
          <div className="b3d-face b3d-pages top" style={{ width: width - 6, height: D - 4, top: (H - D) / 2 + 2, left: 2, transform: `rotateX(90deg) translateZ(${H / 2 - 4}px)` }} />
        </div>
      </div>
      <div className="segmented b3d-views">
        {[
          { id: -28, label: t('3D') },
          { id: 0, label: t('Front') },
          { id: 90, label: t('Spine') },
          { id: 180, label: t('Back') },
        ].map((v) => (
          <button key={v.id} className={Math.round(rot) === v.id ? 'on' : ''} onClick={() => setRot(v.id)} type="button">
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
