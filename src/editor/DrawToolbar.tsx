import { useState } from 'react';
import { Smile, ArrowUpRight, Circle, Eraser, Highlighter, ImagePlus, Lasso, Minus, PenTool, Redo2, Square, Triangle, Undo2, PaintBucket, Hand } from 'lucide-react';
import { PENS } from './ink';
import type { ToolState } from './InkLayer';
import { HIGHLIGHTS, SWATCHES } from '../design/library';
import { t } from '../i18n';
import { tap } from '../lib/native';
import type { PenStyle, ShapeKind } from '../types';

const SHAPES: { id: ShapeKind; icon: typeof Square; label: string }[] = [
  { id: 'line', icon: Minus, label: 'Line' },
  { id: 'arrow', icon: ArrowUpRight, label: 'Arrow' },
  { id: 'rect', icon: Square, label: 'Rectangle' },
  { id: 'ellipse', icon: Circle, label: 'Ellipse' },
  { id: 'triangle', icon: Triangle, label: 'Triangle' },
];

interface Props {
  tool: ToolState;
  setTool: (t: Partial<ToolState>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onImage: () => void;
  onSticker: () => void;
  penOnly: boolean;
  setPenOnly: (v: boolean) => void;
}

function PenGlyph({ pen, color }: { pen: PenStyle; color: string }) {
  const w = { ballpoint: 3, fountain: 5, marker: 7, pencil: 3, brush: 9, highlighter: 12 }[pen];
  return (
    <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden>
      <path d="M3 14 C 10 2, 18 20, 31 6" stroke={color} strokeWidth={w} fill="none" strokeLinecap={pen === 'highlighter' ? 'butt' : 'round'} opacity={pen === 'highlighter' ? 0.5 : pen === 'pencil' ? 0.75 : 1} />
    </svg>
  );
}

export function DrawToolbar({ tool, setTool, canUndo, canRedo, onUndo, onRedo, onImage, onSticker, penOnly, setPenOnly }: Props) {
  const [lastPen, setLastPen] = useState<{ pen: PenStyle; color: string }>({ pen: tool.pen === 'highlighter' ? 'ballpoint' : tool.pen, color: tool.pen === 'highlighter' ? '#1D2140' : tool.color });
  const isHighlighter = tool.tool === 'pen' && tool.pen === 'highlighter';
  const isPen = tool.tool === 'pen' && !isHighlighter;
  const pick = (p: Partial<ToolState>) => {
    tap();
    setTool(p);
  };
  const colors = isHighlighter ? HIGHLIGHTS : SWATCHES;

  return (
    <div className="draw-toolbar" data-testid="draw-toolbar">
      <div className="tb-panel">
        {isPen && (
          <div className="chips" style={{ marginBottom: 10 }}>
            {PENS.filter((p) => p.id !== 'highlighter').map((p) => (
              <button
                key={p.id}
                className={`chip pen-chip ${tool.pen === p.id ? 'on' : ''}`}
                onClick={() => {
                  pick({ pen: p.id });
                  setLastPen({ pen: p.id, color: tool.color });
                }}
              >
                <PenGlyph pen={p.id} color={tool.pen === p.id ? 'currentColor' : tool.color} />
                {t(p.name)}
              </button>
            ))}
          </div>
        )}
        {tool.tool === 'shape' && (
          <div className="chips" style={{ marginBottom: 10 }}>
            {SHAPES.map(({ id, icon: I, label }) => (
              <button key={id} className={`chip ${tool.shape === id ? 'on' : ''}`} onClick={() => pick({ shape: id })} aria-label={t(label)} data-testid={`shape-${id}`}>
                <I size={17} /> {t(label)}
              </button>
            ))}
            <button className={`chip ${tool.fillShape ? 'on' : ''}`} onClick={() => pick({ fillShape: !tool.fillShape })}>
              <PaintBucket size={16} /> {t('Fill')}
            </button>
          </div>
        )}
        {tool.tool === 'select' && <div className="small muted" style={{ marginBottom: 8 }}>{t('Circle strokes to select them, or tap an image or sticker. Drag to move, use the corner to resize and the top handle to rotate.')}</div>}
        {tool.tool !== 'select' && (
          <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
            {tool.tool !== 'eraser' && (
              <div className="swatches small-swatches">
                {colors.map((c) => (
                  <button
                    key={c}
                    className={`swatch ${tool.color.toLowerCase() === c.toLowerCase() ? 'on' : ''}`}
                    style={{ background: c }}
                    onClick={() => {
                      pick({ color: c });
                      if (isPen) setLastPen({ pen: tool.pen, color: c });
                    }}
                    aria-label={c}
                  />
                ))}
                <label className="swatch custom" aria-label={t('Custom color')}>
                  <input type="color" value={/^#[0-9a-f]{6}$/i.test(tool.color) ? tool.color : '#000000'} onChange={(e) => setTool({ color: e.target.value })} />
                </label>
              </div>
            )}
            <label className="size-slider">
              <span className="xs bold muted">{tool.tool === 'eraser' ? t('Eraser size') : t('Size')}</span>
              <input type="range" min={1} max={tool.tool === 'eraser' ? 20 : 16} step={0.5} value={tool.size} onChange={(e) => setTool({ size: Number(e.target.value) })} aria-label={t('Size')} />
              <span className="size-dot" style={{ width: Math.min(28, tool.size * (tool.tool === 'eraser' ? 2.5 : 1.6) + 2), height: Math.min(28, tool.size * (tool.tool === 'eraser' ? 2.5 : 1.6) + 2), background: tool.tool === 'eraser' ? 'transparent' : tool.color }} />
            </label>
          </div>
        )}
      </div>
      <div className="tb-row">
        <button className="tb" onClick={onUndo} disabled={!canUndo} aria-label={t('Undo')} data-testid="ink-undo">
          <Undo2 size={19} />
        </button>
        <button className="tb" onClick={onRedo} disabled={!canRedo} aria-label={t('Redo')} data-testid="ink-redo">
          <Redo2 size={19} />
        </button>
        <span className="tb-sep" />
        <button className={`tb ${isPen ? 'on' : ''}`} onClick={() => pick({ tool: 'pen', pen: lastPen.pen, color: lastPen.color })} aria-label={t('Pen')} data-testid="tool-pen">
          <PenTool size={19} />
        </button>
        <button className={`tb ${isHighlighter ? 'on' : ''}`} onClick={() => pick({ tool: 'pen', pen: 'highlighter', color: HIGHLIGHTS[0] })} aria-label={t('Highlighter')} data-testid="tool-highlighter">
          <Highlighter size={19} />
        </button>
        <button className={`tb ${tool.tool === 'eraser' ? 'on' : ''}`} onClick={() => pick({ tool: 'eraser', size: Math.max(tool.size, 4) })} aria-label={t('Eraser')} data-testid="tool-eraser">
          <Eraser size={19} />
        </button>
        <button className={`tb ${tool.tool === 'shape' ? 'on' : ''}`} onClick={() => pick({ tool: 'shape' })} aria-label={t('Shapes')} data-testid="tool-shape">
          <Square size={19} />
        </button>
        <button className={`tb ${tool.tool === 'select' ? 'on' : ''}`} onClick={() => pick({ tool: 'select' })} aria-label={t('Select')} data-testid="tool-select">
          <Lasso size={19} />
        </button>
        <button className="tb" onClick={onImage} aria-label={t('Insert image')} data-testid="tool-image">
          <ImagePlus size={19} />
        </button>
        <button className="tb" onClick={onSticker} aria-label={t('Stickers')} data-testid="tool-sticker">
          <Smile size={19} />
        </button>
        <span className="tb-sep" />
        <button className={`tb ${penOnly ? 'on' : ''}`} onClick={() => setPenOnly(!penOnly)} aria-label={t('Stylus only (fingers scroll)')} title={t('Stylus only (fingers scroll)')}>
          <Hand size={19} />
        </button>
      </div>
    </div>
  );
}
