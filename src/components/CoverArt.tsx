import { memo, type CSSProperties } from 'react';
import { mascotSvg } from '../brand/mascotSvg';
import { fontCss } from '../design/library';
import { useAssetUrl } from '../lib/assets';
import { BookFront } from './BookCover';
import type { CoverDesign, CoverPattern, CoverSticker, NotebookKind } from '../types';

const svg = (s: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(s)}")`;

export function patternStyle(p: CoverPattern): CSSProperties {
  switch (p) {
    case 'dots':
      return { backgroundImage: 'radial-gradient(rgba(255,255,255,.28) 2px, transparent 2.6px)', backgroundSize: '14px 14px' };
    case 'stripes':
      return { backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.14) 0 9px, transparent 9px 18px)' };
    case 'grid':
      return { backgroundImage: 'linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px)', backgroundSize: '14px 14px' };
    case 'waves':
      return { backgroundImage: svg('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="16"><path d="M0 8 Q10 0 20 8 T40 8" fill="none" stroke="white" stroke-opacity=".22" stroke-width="2"/></svg>'), backgroundSize: '40px 16px' };
    case 'stars':
      return { backgroundImage: svg('<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><path d="M14 6 l2 5 l5 .5 l-4 3.5 l1.2 5 l-4.2 -2.6 l-4.2 2.6 l1.2 -5 l-4 -3.5 l5 -.5z" fill="#F2D98B" fill-opacity=".55"/><circle cx="44" cy="40" r="1.5" fill="white" fill-opacity=".6"/><circle cx="30" cy="52" r="1" fill="white" fill-opacity=".5"/><circle cx="50" cy="14" r="1" fill="white" fill-opacity=".5"/></svg>'), backgroundSize: '60px 60px' };
    case 'floral':
      return { backgroundImage: svg('<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><g fill="white" fill-opacity=".25" transform="translate(14 14)"><circle cy="-5" r="4"/><circle cx="5" r="4"/><circle cy="5" r="4"/><circle cx="-5" r="4"/></g><circle cx="14" cy="14" r="2.5" fill="white" fill-opacity=".5"/><circle cx="34" cy="34" r="3" fill="white" fill-opacity=".2"/></svg>'), backgroundSize: '44px 44px' };
    case 'confetti':
      return { backgroundImage: svg('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect x="8" y="10" width="8" height="3" rx="1.5" fill="#FF6B4A" transform="rotate(30 12 11)"/><rect x="40" y="18" width="8" height="3" rx="1.5" fill="#4C7DF0" transform="rotate(-25 44 19)"/><circle cx="24" cy="44" r="2.5" fill="#FFC93C"/><rect x="48" y="46" width="7" height="3" rx="1.5" fill="#A99BFF" transform="rotate(60 51 47)"/><circle cx="54" cy="6" r="2" fill="white"/></svg>'), backgroundSize: '64px 64px' };
    case 'linen':
      return { backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,.05) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(255,255,255,.07) 0 1px, transparent 1px 3px)' };
    case 'leather':
      return { backgroundImage: 'radial-gradient(rgba(0,0,0,.12) 1px, transparent 1.3px), radial-gradient(rgba(255,255,255,.05) 1px, transparent 1.3px), radial-gradient(ellipse at 50% 40%, transparent 50%, rgba(0,0,0,.28) 100%)', backgroundSize: '5px 5px, 7px 7px, 100% 100%' };
    default:
      return {};
  }
}

const STICKERS: Record<Exclude<CoverSticker, 'mascot' | 'none'>, string> = {
  star: '<path d="M50 8 L62 36 L92 38 L69 58 L76 88 L50 72 L24 88 L31 58 L8 38 L38 36Z" fill="#FFD23F" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><circle cx="42" cy="50" r="4" fill="#1D2140"/><circle cx="58" cy="50" r="4" fill="#1D2140"/><path d="M44 60 Q50 66 56 60" stroke="#1D2140" stroke-width="3.5" fill="none" stroke-linecap="round"/>',
  heart: '<path d="M50 88 C20 66 6 50 10 32 C14 16 34 10 50 28 C66 10 86 16 90 32 C94 50 80 66 50 88Z" fill="#FF6B8A" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><ellipse cx="32" cy="34" rx="7" ry="5" fill="#fff" opacity=".5"/>',
  flower: '<g stroke="#1D2140" stroke-width="3.5"><circle cx="50" cy="24" r="16" fill="#FFB3C6"/><circle cx="76" cy="44" r="16" fill="#FFB3C6"/><circle cx="66" cy="74" r="16" fill="#FFB3C6"/><circle cx="34" cy="74" r="16" fill="#FFB3C6"/><circle cx="24" cy="44" r="16" fill="#FFB3C6"/><circle cx="50" cy="52" r="15" fill="#FFD23F"/></g>',
  moon: '<path d="M64 10 A40 40 0 1 0 90 66 A32 32 0 1 1 64 10Z" fill="#F2D98B" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><circle cx="80" cy="22" r="3" fill="#fff"/><circle cx="88" cy="40" r="2" fill="#fff"/>',
  sun: '<g stroke="#1D2140" stroke-width="4" stroke-linecap="round"><path d="M50 4v12M50 84v12M4 50h12M84 50h12M17 17l9 9M74 74l9 9M17 83l9-9M74 26l9-9"/></g><circle cx="50" cy="50" r="24" fill="#FFC93C" stroke="#1D2140" stroke-width="4"/>',
  leaf: '<path d="M18 82 C18 40 46 14 88 14 C88 56 62 82 18 82Z" fill="#9BDB4D" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><path d="M22 78 L70 30" stroke="#1D2140" stroke-width="3.5" stroke-linecap="round"/>',
  sparkle: '<path d="M50 6 C54 36 64 46 94 50 C64 54 54 64 50 94 C46 64 36 54 6 50 C36 46 46 36 50 6Z" fill="#fff" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><path d="M80 10 C81 18 84 20 92 21 C84 22 81 25 80 32 C79 25 76 22 68 21 C76 20 79 18 80 10Z" fill="#FFD23F"/>',
  crown: '<path d="M10 76 L16 28 L36 50 L50 18 L64 50 L84 28 L90 76Z" fill="#FFD23F" stroke="#1D2140" stroke-width="4" stroke-linejoin="round"/><rect x="10" y="74" width="80" height="12" rx="4" fill="#FF9A3D" stroke="#1D2140" stroke-width="4"/><circle cx="50" cy="56" r="5" fill="#FF6B8A"/>',
};

export function StickerSvg({ sticker, size }: { sticker: CoverSticker; size: number | string }) {
  if (sticker === 'none') return null;
  const html = sticker === 'mascot' ? mascotSvg({ id: 'cv', shadow: false }) : `<svg viewBox="0 0 100 100" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">${STICKERS[sticker]}</svg>`;
  return <span className="cover-sticker" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: html }} />;
}

export interface CoverArtProps {
  cover: CoverDesign;
  title: string;
  author?: string;
  kind: NotebookKind;
  width: number;
  className?: string;
  style?: CSSProperties;
}

export const CoverArt = memo(function CoverArt(props: CoverArtProps) {
  if (props.kind === 'book') {
    const { cover, title, author, width, className, style } = props;
    const h = typeof style?.height === 'number' ? style.height : undefined;
    return <BookFront cover={cover} book={{ title, author }} width={width} height={h} className={className} style={style} />;
  }
  return <NotebookCover {...props} />;
});

function NotebookCover({ cover, title, author, kind, width, className = '', style }: CoverArtProps) {
  const img = useAssetUrl(cover.imageAssetId);
  const h = Math.round(width * 1.36);
  const fs = width / 10;
  const isBook = kind === 'book';
  return (
    <div
      className={`cover ${isBook ? 'cover-book' : 'cover-notebook'} ${className}`}
      style={{
        width,
        height: h,
        fontSize: fs,
        background: `linear-gradient(160deg, ${cover.color} 0%, ${cover.color2} 100%)`,
        color: cover.textColor,
        ...style,
      }}
    >
      <div className="cover-pattern" style={patternStyle(cover.pattern)} />
      {img && <img className="cover-img" src={img} alt="" draggable={false} />}
      {img && <div className="cover-img-shade" />}
      <div className="cover-spine" />
      {isBook ? (
        <div className="cover-book-layout" style={{ fontFamily: fontCss(cover.font) }}>
          <div className="cover-frame" style={{ borderColor: cover.textColor }} />
          <div className="cover-title-b">{title || 'Untitled'}</div>
          <div className="cover-rule" style={{ background: cover.textColor }} />
          {cover.sticker !== 'none' && (
            <div className="cover-sticker-b">
              <StickerSvg sticker={cover.sticker} size={width * 0.34} />
            </div>
          )}
          {author && <div className="cover-author">{author}</div>}
        </div>
      ) : (
        <>
          {cover.sticker !== 'none' && (
            <div className="cover-sticker-n">
              <StickerSvg sticker={cover.sticker} size={width * 0.5} />
            </div>
          )}
          <div className="cover-label" style={{ fontFamily: fontCss(cover.font) }}>
            <div className="cover-title-n">{title || 'Untitled'}</div>
          </div>
          <div className="cover-band" />
        </>
      )}
      <div className="cover-gloss" />
    </div>
  );
}
