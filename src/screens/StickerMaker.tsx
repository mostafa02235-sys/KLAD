import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Brush, Check, Eraser, Image as ImageIcon, PenTool, RotateCcw, Shapes, Smile, Sparkles, Tag, Type, Undo2, Wand2, Palette } from 'lucide-react';
import { Segmented, Swatches, Switch, busy, promptDialog } from '../components/ui';
import { useStickerCollections } from '../db/hooks';
import { createCollection, saveSticker } from '../db/stickers';
import { ART_STICKERS, ART_MAP, EMOJI_SET } from '../stickers/builtin';
import {
  DEFAULT_STYLE,
  canvasToBlob,
  composeSticker,
  cropCanvas,
  emojiCanvas,
  fitCanvas,
  makeCanvas,
  removeBackground,
  shapeCanvas,
  svgToCanvas,
  textCanvas,
  trimCanvas,
  type CropShape,
  type LabelStyle,
  type ShapeKindSticker,
  type StickerEffect,
  type StickerStyle,
} from '../stickers/engine';
import { loadImage, pickFile } from '../lib/assets';
import { strokePath, hitTest, PEN_MAP } from '../editor/ink';
import { uid } from '../db/repo';
import { FONTS, SWATCHES } from '../design/library';
import { success, tap } from '../lib/native';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { InkStroke, PenStyle, Sticker } from '../types';

type Source = 'image' | 'draw' | 'text' | 'label' | 'emoji' | 'shape' | 'art';
type Step = 'source' | 'edit' | 'style' | 'save';

const SOURCES: { id: Source; icon: typeof ImageIcon; label: string; sub: string; color: string }[] = [
  { id: 'image', icon: ImageIcon, label: 'Photo', sub: 'From your gallery', color: 'var(--k-coral)' },
  { id: 'draw', icon: PenTool, label: 'Draw', sub: 'Hand-drawn', color: 'var(--k-blue)' },
  { id: 'text', icon: Type, label: 'Text', sub: 'Words & quotes', color: 'var(--k-lime-deep)' },
  { id: 'label', icon: Tag, label: 'Label', sub: 'Colorful tags', color: 'var(--k-orange)' },
  { id: 'emoji', icon: Smile, label: 'Emoji', sub: 'Big & bold', color: '#E0A400' },
  { id: 'shape', icon: Shapes, label: 'Shape', sub: 'Stars, hearts, badges', color: 'var(--k-pink)' },
  { id: 'art', icon: Sparkles, label: 'KLAD art', sub: 'Cute illustrations', color: 'var(--k-lavender)' },
];

/* ---------------- checkerboard preview ---------------- */
function CanvasView({ canvas, maxH = 300, testId }: { canvas: HTMLCanvasElement | null; maxH?: number; testId?: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current;
    if (!el || !canvas) return;
    el.innerHTML = '';
    canvas.style.maxWidth = '100%';
    canvas.style.maxHeight = `${maxH}px`;
    canvas.style.objectFit = 'contain';
    el.appendChild(canvas);
  }, [canvas, maxH]);
  return <div className="checker-stage" ref={host} style={{ minHeight: Math.min(maxH, 200) }} data-testid={testId} />;
}

/* ---------------- crop ---------------- */
type Rect = { x: number; y: number; w: number; h: number };
function Cropper({ src, rect, setRect, shape }: { src: HTMLCanvasElement; rect: Rect; setRect: (r: Rect) => void; shape: CropShape }) {
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: string; x: number; y: number; r: Rect } | null>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setK(el.clientWidth / src.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [src]);
  const url = useMemo(() => src.toDataURL('image/png'), [src]);
  const down = (mode: string) => (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { mode, x: e.clientX, y: e.clientY, r: { ...rect } };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = (e.clientX - d.x) / k;
    const dy = (e.clientY - d.y) / k;
    let { x, y, w, h } = d.r;
    const min = 30;
    if (d.mode === 'move') {
      x = Math.min(Math.max(0, x + dx), src.width - w);
      y = Math.min(Math.max(0, y + dy), src.height - h);
    } else {
      if (d.mode.includes('w')) {
        const nx = Math.min(Math.max(0, x + dx), x + w - min);
        w += x - nx;
        x = nx;
      }
      if (d.mode.includes('e')) w = Math.min(Math.max(min, w + dx), src.width - x);
      if (d.mode.includes('n')) {
        const ny = Math.min(Math.max(0, y + dy), y + h - min);
        h += y - ny;
        y = ny;
      }
      if (d.mode.includes('s')) h = Math.min(Math.max(min, h + dy), src.height - y);
    }
    setRect({ x, y, w, h });
  };
  return (
    <div className="cropper" ref={box} onPointerMove={move} onPointerUp={() => (drag.current = null)} data-testid="cropper">
      <img src={url} alt="" draggable={false} />
      <div className="crop-rect" style={{ left: rect.x * k, top: rect.y * k, width: rect.w * k, height: rect.h * k, borderRadius: shape === 'circle' ? '50%' : shape === 'rounded' ? 16 : 0 }} onPointerDown={down('move')}>
        {['nw', 'ne', 'sw', 'se'].map((c) => (
          <span key={c} className={`crop-h ${c}`} onPointerDown={down(c)} />
        ))}
      </div>
    </div>
  );
}

/* ---------------- erase / restore brush ---------------- */
function BrushCanvas({ work, original, mode, size, onChange }: { work: HTMLCanvasElement; original: HTMLCanvasElement; mode: 'erase' | 'restore'; size: number; onChange: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const drawing = useRef(false);
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = '';
    work.style.maxWidth = '100%';
    work.style.maxHeight = '300px';
    work.style.touchAction = 'none';
    el.appendChild(work);
  }, [work]);
  const paint = (e: React.PointerEvent) => {
    const r = work.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * work.width;
    const y = ((e.clientY - r.top) / r.height) * work.height;
    const rad = (size * work.width) / r.width;
    const ctx = work.getContext('2d')!;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    if (mode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill();
    } else {
      ctx.clip();
      ctx.clearRect(x - rad, y - rad, rad * 2, rad * 2);
      ctx.drawImage(original, 0, 0);
    }
    ctx.restore();
  };
  return (
    <div
      className="checker-stage brush"
      ref={host}
      onPointerDown={(e) => {
        drawing.current = true;
        (e.target as Element).setPointerCapture?.(e.pointerId);
        paint(e);
      }}
      onPointerMove={(e) => drawing.current && paint(e)}
      onPointerUp={() => {
        drawing.current = false;
        onChange();
      }}
      data-testid="brush-canvas"
    />
  );
}

/* ---------------- drawing pad ---------------- */
const PAD = 400;
function DrawPad({ strokes, setStrokes }: { strokes: InkStroke[]; setStrokes: (s: InkStroke[]) => void }) {
  const [color, setColor] = useState('#1D2140');
  const [size, setSize] = useState(8);
  const [pen, setPen] = useState<PenStyle | 'eraser'>('marker');
  const live = useRef<InkStroke | null>(null);
  const path = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const pt = (e: React.PointerEvent): [number, number, number] => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PAD, ((e.clientY - r.top) / r.height) * PAD, e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5];
  };
  const erase = (p: [number, number, number]) => setStrokes(strokes.filter((s) => !hitTest(s, p[0], p[1], 10)));
  return (
    <div>
      <svg
        ref={svg}
        className="draw-pad"
        viewBox={`0 0 ${PAD} ${PAD}`}
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          const p = pt(e);
          if (pen === 'eraser') return erase(p);
          live.current = { id: uid(), type: 'stroke', pen, color, size, points: [p] };
        }}
        onPointerMove={(e) => {
          if (pen === 'eraser' && e.buttons) return erase(pt(e));
          if (!live.current) return;
          live.current.points.push(pt(e));
          path.current?.setAttribute('d', strokePath(live.current, false));
          path.current?.setAttribute('fill', live.current.color);
        }}
        onPointerUp={() => {
          if (live.current) setStrokes([...strokes, live.current]);
          live.current = null;
          path.current?.setAttribute('d', '');
        }}
        data-testid="draw-pad"
      >
        {strokes.map((s) => (
          <path key={s.id} d={strokePath(s)} fill={s.color} opacity={PEN_MAP[s.pen].opacity} />
        ))}
        <path ref={path} />
      </svg>
      <div className="chips" style={{ marginTop: 10 }}>
        {(['marker', 'brush', 'pencil', 'fountain'] as PenStyle[]).map((p) => (
          <button key={p} className={`chip ${pen === p ? 'on' : ''}`} onClick={() => setPen(p)}>
            <Brush size={14} /> {t(PEN_MAP[p].name)}
          </button>
        ))}
        <button className={`chip ${pen === 'eraser' ? 'on' : ''}`} onClick={() => setPen('eraser')}>
          <Eraser size={14} /> {t('Eraser')}
        </button>
        <button className="chip" onClick={() => setStrokes(strokes.slice(0, -1))} disabled={!strokes.length}>
          <Undo2 size={14} /> {t('Undo')}
        </button>
      </div>
      <div style={{ marginTop: 10 }}>
        <Swatches colors={SWATCHES} value={color} onChange={setColor} />
      </div>
      <label className="size-slider" style={{ marginTop: 10 }}>
        <span className="xs bold muted">{t('Size')}</span>
        <input type="range" min={2} max={24} value={size} onChange={(e) => setSize(Number(e.target.value))} />
      </label>
    </div>
  );
}

function rasterStrokes(strokes: InkStroke[]): HTMLCanvasElement {
  const c = makeCanvas(PAD, PAD);
  const ctx = c.getContext('2d')!;
  for (const s of strokes) {
    ctx.globalAlpha = PEN_MAP[s.pen].opacity;
    ctx.fillStyle = s.color;
    ctx.fill(new Path2D(strokePath(s)));
  }
  return trimCanvas(c, 2);
}

/* ======================= screen ======================= */
export function StickerMaker() {
  const nav = useNavigate();
  const collections = useStickerCollections() ?? [];
  const [step, setStep] = useState<Step>('source');
  const [source, setSource] = useState<Source>('image');
  // image
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null);
  const [crop, setCrop] = useState<Rect>({ x: 0, y: 0, w: 1, h: 1 });
  const [cropShape, setCropShape] = useState<CropShape>('rect');
  const [cropped, setCropped] = useState<HTMLCanvasElement | null>(null);
  const [work, setWork] = useState<HTMLCanvasElement | null>(null);
  const [tolerance, setTolerance] = useState(30);
  const [brush, setBrush] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState(16);
  const [rev, setRev] = useState(0);
  // other sources
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [text, setText] = useState('');
  const [font, setFont] = useState('Fredoka');
  const [textColor, setTextColor] = useState('#FF6B4A');
  const [bg, setBg] = useState('#FFC93C');
  const [labelStyle, setLabelStyle] = useState<LabelStyle>('pill');
  const [emoji, setEmoji] = useState('😍');
  const [shape, setShape] = useState<ShapeKindSticker>('star');
  const [art, setArt] = useState(ART_STICKERS[0].id);
  // style & save
  const [style, setStyle] = useState<StickerStyle>(DEFAULT_STYLE);
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const [result, setResult] = useState<HTMLCanvasElement | null>(null);
  const [name, setName] = useState('');
  const [collectionId, setCollectionId] = useState<string | null>(null);

  const setS = (p: Partial<StickerStyle>) => setStyle((s) => ({ ...s, ...p }));

  // live previews for generated sources
  const [quick, setQuick] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (step !== 'edit') return;
    let alive = true;
    void (async () => {
      let c: HTMLCanvasElement | null = null;
      if (source === 'text') c = textCanvas(text || t('Hello!'), { font, color: textColor, bg: 'transparent', style: 'plain', size: 96 });
      else if (source === 'label') c = textCanvas(text || t('To do'), { font, color: textColor, bg, style: labelStyle });
      else if (source === 'emoji') c = emojiCanvas(emoji, 300);
      else if (source === 'shape') c = shapeCanvas(shape, bg, '#1D2140', text, font, textColor);
      else if (source === 'art') c = await svgToCanvas(ART_MAP[art].svg, 420);
      if (alive) setQuick(c);
    })();
    return () => {
      alive = false;
    };
  }, [step, source, text, font, textColor, bg, labelStyle, emoji, shape, art]);

  // compose the final sticker whenever the style changes
  useEffect(() => {
    if (step !== 'style' && step !== 'save') return;
    if (!base) return;
    const id = requestAnimationFrame(() => setResult(composeSticker(base, style)));
    return () => cancelAnimationFrame(id);
  }, [base, style, step]);

  const choose = async (s: Source) => {
    tap();
    setSource(s);
    setStyle({ ...DEFAULT_STYLE, outline: s === 'text' ? 10 : 14, shadow: s !== 'label' });
    if (s === 'image') {
      const f = await pickFile('image/*');
      if (!f) return;
      busy.start(t('Opening photo…'));
      try {
        const url = URL.createObjectURL(f);
        const img = await loadImage(url);
        URL.revokeObjectURL(url);
        const c = fitCanvas(img, 1200);
        setOriginal(c);
        const m = Math.round(Math.min(c.width, c.height) * 0.08);
        setCrop({ x: m, y: m, w: c.width - 2 * m, h: c.height - 2 * m });
        setCropped(null);
        setWork(null);
      } catch (e) {
        toast((e as Error).message, 'error');
        return;
      } finally {
        busy.stop();
      }
    }
    setStep('edit');
  };

  const applyCrop = () => {
    if (!original) return;
    const c = fitCanvas(cropCanvas(original, crop, cropShape), 600);
    setCropped(c);
    const w = makeCanvas(c.width, c.height);
    w.getContext('2d')!.drawImage(c, 0, 0);
    setWork(w);
  };

  const autoRemove = () => {
    if (!work || !cropped) return;
    const ctx = work.getContext('2d', { willReadFrequently: true })!;
    ctx.clearRect(0, 0, work.width, work.height);
    ctx.drawImage(cropped, 0, 0);
    const px = ctx.getImageData(0, 0, work.width, work.height);
    const n = removeBackground(px, tolerance);
    ctx.putImageData(px, 0, 0);
    setRev((r) => r + 1);
    toast(n > 0 ? t('Background removed — touch up with the brush if needed') : t('No plain background found. Try a higher tolerance or the eraser.'));
  };

  const toStyle = () => {
    let b: HTMLCanvasElement | null = null;
    if (source === 'image') b = work ? trimCanvas(work, 2) : null;
    else if (source === 'draw') b = strokes.length ? rasterStrokes(strokes) : null;
    else b = quick;
    if (!b) {
      toast(source === 'draw' ? t('Draw something first') : t('Choose a photo first'), 'error');
      return;
    }
    setBase(b);
    if (!name) setName(source === 'emoji' ? emoji : source === 'text' || source === 'label' ? (text || t('Sticker')).slice(0, 24) : source === 'art' ? ART_MAP[art].name : t('My sticker'));
    setStep('style');
  };

  const save = async () => {
    if (!result) return;
    busy.start(t('Saving sticker…'));
    try {
      const s = await saveSticker(await canvasToBlob(result), { name: name || t('Sticker'), w: result.width, h: result.height, source: (source === 'art' ? 'art' : source) as Sticker['source'], collectionId });
      success();
      toast(t('Sticker saved to your library'), 'success');
      nav(`/studio?saved=${s.id}`, { replace: true });
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      busy.stop();
    }
  };

  const steps: Step[] = ['source', 'edit', 'style', 'save'];
  const back = () => {
    const i = steps.indexOf(step);
    if (i <= 0) nav(-1);
    else setStep(steps[i - 1]);
  };

  return (
    <div className="screen no-nav studio-maker" data-testid="sticker-maker">
      <div className="topbar">
        <button className="icon-btn" onClick={back} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="title">
          <div className="xs bold studio-kicker">KLAD STUDIO</div>
          <h1 style={{ fontSize: 24 }}>{t('Sticker Maker')}</h1>
        </div>
      </div>
      <div className="wizard-steps">
        {steps.map((s, i) => (
          <span key={s} className={`ws-dot ${steps.indexOf(step) >= i ? 'on' : ''}`} />
        ))}
      </div>

      {step === 'source' && (
        <>
          <h2 className="wizard-h">{t('Start from…')}</h2>
          <div className="source-grid">
            {SOURCES.map(({ id, icon: I, label, sub, color }) => (
              <button key={id} className="source-tile" onClick={() => void choose(id)} data-testid={`source-${id}`}>
                <span className="source-ico" style={{ background: color }}>
                  <I size={24} color="#fff" />
                </span>
                <span className="bold">{t(label)}</span>
                <span className="xs muted">{t(sub)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 'edit' && source === 'image' && original && !work && (
        <>
          <h2 className="wizard-h">{t('Crop your photo')}</h2>
          <Cropper src={original} rect={crop} setRect={setCrop} shape={cropShape} />
          <div className="chips" style={{ marginTop: 12 }}>
            {(['rect', 'rounded', 'circle', 'heart', 'star'] as CropShape[]).map((s) => (
              <button key={s} className={`chip ${cropShape === s ? 'on' : ''}`} onClick={() => setCropShape(s)}>
                {t({ rect: 'Square', rounded: 'Rounded', circle: 'Circle', heart: 'Heart', star: 'Star' }[s])}
              </button>
            ))}
          </div>
          <button className="btn btn-primary block" style={{ marginTop: 16 }} onClick={applyCrop} data-testid="apply-crop">
            <Check size={18} /> {t('Apply crop')}
          </button>
          <button className="btn btn-ghost block" onClick={() => void choose('image')}>
            {t('Choose another photo')}
          </button>
        </>
      )}

      {step === 'edit' && source === 'image' && work && original && (
        <>
          <h2 className="wizard-h">{t('Remove the background')}</h2>
          <BrushCanvas key={rev} work={work} original={cropped ?? original} mode={brush} size={brushSize} onChange={() => {}} />
          <div className="card stack-4" style={{ marginTop: 12 }}>
            <div className="settings-line">
              <div className="grow">
                <div className="bold">{t('Magic remove')}</div>
                <div className="xs muted">{t('Best for plain backgrounds (paper, wall, sky).')}</div>
              </div>
              <button className="btn sm btn-coral" onClick={autoRemove} data-testid="auto-remove">
                <Wand2 size={16} /> {t('Remove')}
              </button>
            </div>
            <label className="size-slider">
              <span className="xs bold muted">{t('Tolerance')}</span>
              <input type="range" min={0} max={100} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} />
            </label>
            <div className="settings-line">
              <Segmented
                value={brush}
                onChange={setBrush}
                options={[
                  { id: 'erase', label: <><Eraser size={15} /> {t('Erase')}</> },
                  { id: 'restore', label: <><RotateCcw size={15} /> {t('Restore')}</> },
                ]}
              />
              <label className="size-slider" style={{ minWidth: 120 }}>
                <input type="range" min={4} max={40} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} aria-label={t('Brush size')} />
              </label>
            </div>
            <button className="btn btn-ghost" onClick={() => setWork(null)}>
              {t('Back to crop')}
            </button>
          </div>
          <button className="btn btn-primary block" style={{ marginTop: 16 }} onClick={toStyle} data-testid="to-style">
            {t('Next: style')}
          </button>
        </>
      )}

      {step === 'edit' && source === 'draw' && (
        <>
          <h2 className="wizard-h">{t('Draw your sticker')}</h2>
          <DrawPad strokes={strokes} setStrokes={setStrokes} />
          <button className="btn btn-primary block" style={{ marginTop: 16 }} onClick={toStyle} data-testid="to-style">
            {t('Next: style')}
          </button>
        </>
      )}

      {step === 'edit' && source !== 'image' && source !== 'draw' && (
        <>
          <h2 className="wizard-h">{t(SOURCES.find((s) => s.id === source)!.label)}</h2>
          <CanvasView canvas={quick} maxH={220} testId="quick-preview" />
          <div className="card stack-4" style={{ marginTop: 12 }}>
            {(source === 'text' || source === 'label' || source === 'shape') && (
              <>
                <textarea className="textarea" style={{ minHeight: 60 }} value={text} onChange={(e) => setText(e.target.value)} placeholder={source === 'shape' ? t('Text inside (optional)') : t('Type your text…')} maxLength={60} data-testid="sticker-text" />
                <div className="chips">
                  {FONTS.filter((f) => f.kind !== 'mono').map((f) => (
                    <button key={f.id} className={`chip ${font === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => setFont(f.id)}>
                      {f.name}
                    </button>
                  ))}
                </div>
                <div>
                  <div className="label" style={{ marginBottom: 6 }}>
                    {t('Text color')}
                  </div>
                  <Swatches colors={SWATCHES} value={textColor} onChange={setTextColor} />
                </div>
              </>
            )}
            {source === 'label' && (
              <div className="chips">
                {(['pill', 'tag', 'banner', 'tape', 'bubble'] as LabelStyle[]).map((l) => (
                  <button key={l} className={`chip ${labelStyle === l ? 'on' : ''}`} onClick={() => setLabelStyle(l)}>
                    {t({ pill: 'Pill', tag: 'Tag', banner: 'Banner', tape: 'Tape', bubble: 'Bubble', plain: 'Plain' }[l])}
                  </button>
                ))}
              </div>
            )}
            {source === 'shape' && (
              <div className="chips">
                {(['star', 'heart', 'circle', 'burst', 'badge', 'blob', 'arrow'] as ShapeKindSticker[]).map((s) => (
                  <button key={s} className={`chip ${shape === s ? 'on' : ''}`} onClick={() => setShape(s)}>
                    {t({ star: 'Star', heart: 'Heart', circle: 'Circle', burst: 'Burst', badge: 'Badge', blob: 'Blob', arrow: 'Arrow' }[s])}
                  </button>
                ))}
              </div>
            )}
            {(source === 'label' || source === 'shape') && (
              <div>
                <div className="label" style={{ marginBottom: 6 }}>
                  <Palette size={13} style={{ verticalAlign: -2 }} /> {t('Fill color')}
                </div>
                <Swatches colors={['#FFC93C', '#FF6B4A', '#FF8FB1', '#B5E61D', '#5FD3A8', '#8FB3FF', '#A99BFF', '#FFFFFF', '#1D2140']} value={bg} onChange={setBg} />
              </div>
            )}
            {source === 'emoji' && (
              <div className="emoji-grid">
                {EMOJI_SET.map((e) => (
                  <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>
                    {e}
                  </button>
                ))}
              </div>
            )}
            {source === 'art' && (
              <div className="sticker-grid">
                {ART_STICKERS.map((a) => (
                  <button key={a.id} className={`sticker-thumb ${art === a.id ? 'on' : ''}`} onClick={() => setArt(a.id)}>
                    <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(a.svg)}`} alt={a.name} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <button className="btn btn-primary block" style={{ marginTop: 16 }} onClick={toStyle} data-testid="to-style">
            {t('Next: style')}
          </button>
        </>
      )}

      {(step === 'style' || step === 'save') && (
        <>
          <h2 className="wizard-h">{step === 'style' ? t('Style it') : t('Save to your library')}</h2>
          <CanvasView canvas={result} maxH={240} testId="sticker-result" />
        </>
      )}

      {step === 'style' && (
        <>
          <div className="card stack-4" style={{ marginTop: 12 }}>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>
                {t('Outline')}
              </div>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <Swatches colors={['#FFFFFF', '#1D2140', '#FFC93C', '#FF8FB1', '#B5E61D', '#8FB3FF']} value={style.outlineColor} onChange={(c) => setS({ outlineColor: c })} />
              </div>
              <label className="size-slider" style={{ marginTop: 8 }}>
                <span className="xs bold muted">{t('Width')}</span>
                <input type="range" min={0} max={30} value={style.outline} onChange={(e) => setS({ outline: Number(e.target.value) })} data-testid="outline-width" />
              </label>
            </div>
            <div className="settings-line">
              <div className="grow bold">{t('Shadow')}</div>
              <Switch on={style.shadow} onChange={(v) => setS({ shadow: v })} />
            </div>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>
                {t('Effect')}
              </div>
              <div className="chips">
                {(['none', 'glossy', 'sparkle', 'retro', 'holo'] as StickerEffect[]).map((ef) => (
                  <button key={ef} className={`chip ${style.effect === ef ? 'on' : ''}`} onClick={() => setS({ effect: ef })}>
                    {t({ none: 'None', glossy: 'Glossy', sparkle: 'Sparkles', retro: 'Retro', holo: 'Holographic' }[ef])}
                  </button>
                ))}
              </div>
            </div>
            <label className="size-slider">
              <span className="xs bold muted">{t('Rotate')}</span>
              <input type="range" min={-45} max={45} value={style.rotation} onChange={(e) => setS({ rotation: Number(e.target.value) })} />
              <span className="xs bold">{style.rotation}°</span>
            </label>
            <div>
              <div className="label" style={{ marginBottom: 6 }}>
                {t('Add text')}
              </div>
              <input className="input" value={style.caption} onChange={(e) => setS({ caption: e.target.value })} placeholder={t('Caption (optional)')} maxLength={30} data-testid="caption" />
              {style.caption && (
                <>
                  <div className="chips" style={{ marginTop: 8 }}>
                    {(['bottom', 'top', 'center'] as const).map((p) => (
                      <button key={p} className={`chip ${style.captionPos === p ? 'on' : ''}`} onClick={() => setS({ captionPos: p })}>
                        {t({ bottom: 'Bottom', top: 'Top', center: 'Center' }[p])}
                      </button>
                    ))}
                    {['Fredoka', 'Caveat', 'Playfair Display', 'Inter'].map((f) => (
                      <button key={f} className={`chip ${style.captionFont === f ? 'on' : ''}`} style={{ fontFamily: `'${f}'` }} onClick={() => setS({ captionFont: f })}>
                        {f.split(' ')[0]}
                      </button>
                    ))}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <Swatches colors={SWATCHES} value={style.captionColor} onChange={(c) => setS({ captionColor: c })} />
                  </div>
                </>
              )}
            </div>
          </div>
          <button className="btn btn-primary block" style={{ marginTop: 16 }} onClick={() => setStep('save')} data-testid="to-save">
            {t('Next: save')}
          </button>
        </>
      )}

      {step === 'save' && (
        <div className="card stack-4" style={{ marginTop: 12 }}>
          <div className="field">
            <label>{t('Name')}</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} data-testid="sticker-name" />
          </div>
          <div>
            <div className="label" style={{ marginBottom: 8 }}>
              {t('Collection')}
            </div>
            <div className="chips">
              <button className={`chip ${collectionId === null ? 'on' : ''}`} onClick={() => setCollectionId(null)}>
                {t('Unsorted')}
              </button>
              {collections.map((c) => (
                <button key={c.id} className={`chip ${collectionId === c.id ? 'on' : ''}`} onClick={() => setCollectionId(c.id)}>
                  {c.emoji} {c.name}
                </button>
              ))}
              <button
                className="chip"
                onClick={async () => {
                  const n = await promptDialog(t('New sticker pack'), '', { placeholder: t('Pack name'), confirm: t('Create') });
                  if (n?.trim()) setCollectionId((await createCollection(n)).id);
                }}
                data-testid="new-pack"
              >
                + {t('New pack')}
              </button>
            </div>
          </div>
          <button className="btn btn-coral block" onClick={save} data-testid="save-sticker">
            <Check size={20} /> {t('Save sticker')}
          </button>
        </div>
      )}
    </div>
  );
}
