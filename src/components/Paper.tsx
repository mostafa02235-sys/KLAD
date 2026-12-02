import type { CSSProperties, ReactElement } from 'react';
import { BG_MAP } from '../design/backgrounds';
import { insetScale, paperDef, scaledInset, type PaperDef } from '../design/papers';
import { useAssetUrl } from '../lib/assets';
import type { PaperSettings } from '../types';

export interface ResolvedPaper {
  def: PaperDef;
  base: CSSProperties;
  line: string;
  ink: string;
  dark: boolean;
}

export function resolvePaper(paper: PaperSettings, bgUrl?: string): ResolvedPaper {
  const def = paperDef(paper.type);
  const bg = paper.background;
  let base: CSSProperties = { backgroundColor: def.base };
  let dark = !!def.dark;
  if (bg.kind === 'solid' && bg.value) {
    base = { backgroundColor: bg.value };
    dark = isDarkColor(bg.value);
  } else if (bg.kind === 'preset' && bg.value && BG_MAP[bg.value]) {
    const p = BG_MAP[bg.value];
    base = { backgroundColor: p.color, backgroundImage: p.image, backgroundSize: p.size };
    dark = !!p.dark;
  } else if (bg.kind === 'image' && bgUrl) {
    base = { backgroundColor: def.base, backgroundImage: `url("${bgUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
  }
  const line = dark && !def.dark ? 'rgba(255,255,255,.22)' : def.line;
  const ink = dark ? '#EEF0FF' : def.ink;
  return { def, base, line, ink, dark };
}

export function isDarkColor(hex: string): boolean {
  const h = hex.replace('#', '');
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function rules(spacing: number, color: string, thickness = 1.5): CSSProperties {
  return {
    backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${spacing - thickness}px, ${color} ${spacing - thickness}px ${spacing}px)`,
  };
}

/** Decorative pattern layers of a paper type, drawn over the background. */
export function PaperLayers({ paper, w, h }: { paper: PaperSettings; w: number; h: number }) {
  const bgUrl = useAssetUrl(paper.background.kind === 'image' ? paper.background.assetId : undefined);
  const r = resolvePaper(paper, bgUrl);
  const { def, line } = r;
  const s = def.spacing;
  const k = insetScale(w);
  const ins = scaledInset(def, w);
  const abs: CSSProperties = { position: 'absolute', pointerEvents: 'none' };
  const layers: ReactElement[] = [];
  const ruledFrom = (top: number, left = 0, right = 0, bottom = 0, key = 'r') =>
    layers.push(<div key={key} style={{ ...abs, top: top - s * 0.25, left, right, bottom, ...rules(s, line) }} />);

  switch (def.id) {
    case 'lined':
    case 'wide':
    case 'college':
      ruledFrom(ins.top);
      layers.push(<div key="m" style={{ ...abs, top: 0, bottom: 0, left: ins.left - 18, width: 2, background: r.dark ? 'rgba(255,140,140,.5)' : '#F5A9A9' }} />);
      break;
    case 'minimal':
      ruledFrom(ins.top, ins.left, ins.right, ins.bottom);
      break;
    case 'vintage':
      layers.push(<div key="v" style={{ ...abs, inset: 0, background: 'radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(120,80,30,.22) 100%), radial-gradient(circle at 80% 20%, rgba(255,255,255,.35), transparent 40%)' }} />);
      ruledFrom(ins.top, ins.left - 16, ins.right - 16, 40);
      break;
    case 'aesthetic':
      layers.push(
        <div key="band" style={{ ...abs, top: 0, left: 0, right: 0, height: 92 * k, background: 'linear-gradient(180deg, rgba(255,190,205,.55), rgba(255,190,205,0))' }}>
          <div style={{ position: 'absolute', top: 30 * k, left: 0, right: 0, textAlign: 'center', color: '#F29BB2', fontSize: 22 * Math.max(k, 0.7), letterSpacing: 14 * k }}>✿ ♡ ✿</div>
        </div>,
      );
      ruledFrom(ins.top, ins.left - 12, ins.right - 12, 40);
      break;
    case 'dark':
      ruledFrom(ins.top);
      break;
    case 'grid':
      layers.push(
        <div key="g" style={{ ...abs, inset: 0, backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px)`, backgroundSize: `${s}px ${s}px`, backgroundPosition: '-1px -1px' }} />,
      );
      break;
    case 'smallgrid':
      layers.push(
        <div
          key="g"
          style={{
            ...abs,
            inset: 0,
            backgroundImage: `linear-gradient(${line} 1px, transparent 1px), linear-gradient(90deg, ${line} 1px, transparent 1px), linear-gradient(rgba(140,170,230,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(140,170,230,.18) 1px, transparent 1px)`,
            backgroundSize: `80px 80px, 80px 80px, 16px 16px, 16px 16px`,
            backgroundPosition: '-1px -1px',
          }}
        />,
      );
      break;
    case 'dotted':
      layers.push(<div key="d" style={{ ...abs, inset: 0, backgroundImage: `radial-gradient(circle, ${line} 1.6px, transparent 2px)`, backgroundSize: `${s}px ${s}px`, backgroundPosition: `${s / 2}px ${s / 2}px` }} />);
      break;
    case 'bullet':
      layers.push(<div key="d" style={{ ...abs, top: 104 * k, left: 24, right: 24, bottom: 24, backgroundImage: `radial-gradient(circle, ${line} 1.3px, transparent 1.7px)`, backgroundSize: `${s}px ${s}px` }} />);
      layers.push(<div key="h" style={{ ...abs, top: 84 * k, left: 48 * k, right: 48 * k, height: 2, background: line, opacity: 0.7 }} />);
      break;
    case 'music': {
      const st = 10;
      const period = 96;
      const stops = [0, 1, 2, 3, 4]
        .map((i) => `${line} ${i * st}px ${i * st + 1}px, transparent ${i * st + 1}px ${i === 4 ? period : (i + 1) * st}px`)
        .join(', ');
      layers.push(
        <div
          key="m"
          style={{
            ...abs,
            top: 72 * k,
            left: 40 * k,
            right: 40 * k,
            bottom: 40,
            backgroundImage: `repeating-linear-gradient(to bottom, ${stops})`,
          }}
        />,
      );
      break;
    }
    case 'cornell':
      ruledFrom(ins.top);
      layers.push(<div key="v" style={{ ...abs, top: 96 * k, bottom: Math.round(h * 0.22), left: ins.left - 24 * k, width: 2, background: '#F5A9A9' }} />);
      layers.push(<div key="h" style={{ ...abs, top: 94 * k, left: 0, right: 0, height: 2, background: '#9DB6E8' }} />);
      layers.push(<div key="s" style={{ ...abs, bottom: Math.round(h * 0.22), left: 0, right: 0, height: 2, background: '#9DB6E8' }} />);
      layers.push(
        <div key="lbl" style={{ ...abs, bottom: Math.round(h * 0.22) - 26, left: 24, fontSize: 12, fontWeight: 800, letterSpacing: 2, color: '#9DB6E8' }}>
          SUMMARY
        </div>,
      );
      break;
    default:
      break;
  }
  return (
    <>
      <div className="paper-base" style={{ ...abs, inset: 0, ...r.base }} />
      {layers}
    </>
  );
}

/** Small swatch preview of a paper (used in pickers). */
export function PaperSwatch({ paper, label, selected, onClick }: { paper: PaperSettings; label?: string; selected?: boolean; onClick?: () => void }) {
  const W = 300;
  const H = 400;
  return (
    <button type="button" className={`paper-swatch ${selected ? 'on' : ''}`} onClick={onClick} aria-pressed={selected}>
      <div className="paper-swatch-frame">
        <div style={{ position: 'absolute', width: W, height: H, transform: `scale(${100 / W})`, transformOrigin: '0 0' }}>
          <PaperLayers paper={paper} w={W} h={H} />
        </div>
      </div>
      {label && <span className="paper-swatch-label">{label}</span>}
    </button>
  );
}
