import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Trash2, Check } from 'lucide-react';
import { uid } from '../db/repo';
import { hitTest, inkToSvgMarkup, itemBounds, itemInLasso, PEN_MAP, shapeSvg, snapAngle, strokePath, translateItem } from './ink';
import type { InkItem, InkShape, InkStroke, PenStyle, PlacedImage, ShapeKind } from '../types';
import { t } from '../i18n';

export type DrawTool = 'pen' | 'eraser' | 'shape' | 'select';

export interface ToolState {
  tool: DrawTool;
  pen: PenStyle;
  color: string;
  size: number;
  shape: ShapeKind;
  fillShape: boolean;
}

interface Props {
  w: number;
  h: number;
  active: boolean;
  items: InkItem[];
  images: PlacedImage[];
  tool: ToolState;
  penOnly: boolean;
  selectImageId?: string | null;
  onBegin: () => void;
  onChange: (items: InkItem[], images: PlacedImage[]) => void;
  onPan?: (dx: number, dy: number) => void;
  onPinch?: (factor: number) => void;
}

type Action =
  | { kind: 'stroke'; stroke: InkStroke }
  | { kind: 'erase'; changed: boolean }
  | { kind: 'shape'; shape: InkShape }
  | { kind: 'lasso'; pts: [number, number][] }
  | { kind: 'move'; x: number; y: number; items: InkItem[]; images: PlacedImage[] }
  | { kind: 'resize'; id: string; x: number; y: number; orig: PlacedImage }
  | null;

const Committed = memo(function Committed({ items }: { items: InkItem[] }) {
  const markup = useMemo(() => inkToSvgMarkup(items), [items]);
  return <g dangerouslySetInnerHTML={{ __html: markup }} />;
});

export function InkLayer({ w, h, active, items, images, tool, penOnly, selectImageId, onBegin, onChange, onPan, onPinch }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  const livePath = useRef<SVGPathElement>(null);
  const liveShape = useRef<SVGGElement>(null);
  const action = useRef<Action>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ cx: number; cy: number; d: number } | null>(null);
  const raf = useRef(0);
  const [lasso, setLasso] = useState<[number, number][] | null>(null);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [selImg, setSelImg] = useState<string | null>(null);
  const [eraserAt, setEraserAt] = useState<[number, number] | null>(null);
  const [moving, setMoving] = useState<{ dx: number; dy: number } | null>(null);
  const latest = useRef({ items, images });
  latest.current = { items, images };

  useEffect(() => {
    if (tool.tool !== 'select') {
      setSel(new Set());
      setSelImg(null);
    }
  }, [tool.tool]);
  useEffect(() => {
    if (selectImageId) {
      setSelImg(selectImageId);
      setSel(new Set());
    }
  }, [selectImageId]);

  const toPage = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = layer.current!.getBoundingClientRect();
    return [((e.clientX - r.left) * w) / r.width, ((e.clientY - r.top) * h) / r.height];
  };
  const pxScale = () => {
    const r = layer.current?.getBoundingClientRect();
    return r ? w / r.width : 1;
  };

  const selBounds = useMemo(() => {
    if (!sel.size) return null;
    let x1 = Infinity,
      y1 = Infinity,
      x2 = -Infinity,
      y2 = -Infinity;
    for (const it of items) {
      if (!sel.has(it.id)) continue;
      const b = itemBounds(it);
      const pad = it.type === 'stroke' ? it.size * (PEN_MAP[it.pen]?.sizeMul ?? 1) : it.size;
      x1 = Math.min(x1, b.x - pad);
      y1 = Math.min(y1, b.y - pad);
      x2 = Math.max(x2, b.x + b.w + pad);
      y2 = Math.max(y2, b.y + b.h + pad);
    }
    return x1 === Infinity ? null : { x: x1 - 6, y: y1 - 6, w: x2 - x1 + 12, h: y2 - y1 + 12 };
  }, [sel, items]);

  const image = images.find((i) => i.id === selImg) ?? null;

  const cancelAction = () => {
    action.current = null;
    livePath.current?.setAttribute('d', '');
    if (liveShape.current) liveShape.current.innerHTML = '';
    setLasso(null);
    setMoving(null);
  };

  const start = (e: React.PointerEvent) => {
    const [x, y] = toPage(e);
    const pressure = e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5;
    const tl = tool.tool;
    if (tl === 'pen') {
      onBegin();
      action.current = { kind: 'stroke', stroke: { id: uid(), type: 'stroke', pen: tool.pen, color: tool.color, size: tool.size, points: [[x, y, pressure]] } };
      livePath.current?.setAttribute('d', strokePath(action.current.stroke, false));
      const pen = PEN_MAP[tool.pen];
      livePath.current?.setAttribute('fill', tool.color);
      livePath.current?.setAttribute('opacity', String(pen.opacity));
      livePath.current?.setAttribute('style', pen.blend ? 'mix-blend-mode:multiply' : '');
    } else if (tl === 'eraser') {
      onBegin();
      action.current = { kind: 'erase', changed: false };
      erase(x, y);
    } else if (tl === 'shape') {
      onBegin();
      action.current = { kind: 'shape', shape: { id: uid(), type: 'shape', shape: tool.shape, color: tool.color, size: Math.max(2, tool.size), fill: tool.fillShape && tool.shape !== 'line' && tool.shape !== 'arrow' ? `${tool.color}33` : undefined, x1: x, y1: y, x2: x, y2: y } };
    } else if (tl === 'select') {
      const k = pxScale();
      // resize handle of selected image
      if (image && Math.hypot(x - (image.x + image.w), y - (image.y + image.h)) < 28 * k) {
        onBegin();
        action.current = { kind: 'resize', id: image.id, x, y, orig: image };
        return;
      }
      const inSel = selBounds && x >= selBounds.x && x <= selBounds.x + selBounds.w && y >= selBounds.y && y <= selBounds.y + selBounds.h;
      if (inSel) {
        onBegin();
        action.current = { kind: 'move', x, y, items: latest.current.items, images: latest.current.images };
        return;
      }
      const hitImg = [...images].reverse().find((im) => x >= im.x && x <= im.x + im.w && y >= im.y && y <= im.y + im.h);
      if (hitImg) {
        setSelImg(hitImg.id);
        setSel(new Set());
        onBegin();
        action.current = { kind: 'move', x, y, items: latest.current.items, images: latest.current.images };
        return;
      }
      setSel(new Set());
      setSelImg(null);
      action.current = { kind: 'lasso', pts: [[x, y]] };
      setLasso([[x, y]]);
    }
  };

  const erase = (x: number, y: number) => {
    const r = Math.max(8, tool.size * 2.5);
    const cur = latest.current.items;
    const next = cur.filter((it) => !hitTest(it, x, y, r));
    if (next.length !== cur.length) {
      onChange(next, latest.current.images);
      if (action.current?.kind === 'erase') action.current.changed = true;
    }
    setEraserAt([x, y]);
  };

  const move = (e: React.PointerEvent) => {
    const a = action.current;
    if (!a) {
      if (tool.tool === 'eraser' && e.pointerType !== 'touch') setEraserAt(toPage(e));
      return;
    }
    const events = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? [e.nativeEvent];
    if (a.kind === 'stroke') {
      for (const ev of events.length ? events : [e.nativeEvent]) {
        const [x, y] = toPage(ev);
        a.stroke.points.push([x, y, ev.pointerType === 'pen' ? ev.pressure || 0.5 : 0.5]);
      }
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => livePath.current?.setAttribute('d', strokePath(a.stroke, false)));
    } else if (a.kind === 'erase') {
      for (const ev of events.length ? events : [e.nativeEvent]) erase(...toPage(ev));
    } else if (a.kind === 'shape') {
      let [x, y] = toPage(e);
      if (a.shape.shape === 'line' || a.shape.shape === 'arrow') [x, y] = snapAngle(a.shape.x1, a.shape.y1, x, y);
      a.shape.x2 = x;
      a.shape.y2 = y;
      if (liveShape.current) liveShape.current.innerHTML = shapeSvg(a.shape);
    } else if (a.kind === 'lasso') {
      a.pts.push(toPage(e));
      setLasso([...a.pts]);
    } else if (a.kind === 'move') {
      const [x, y] = toPage(e);
      const dx = x - a.x;
      const dy = y - a.y;
      setMoving({ dx, dy });
      onChange(
        a.items.map((it) => (sel.has(it.id) ? translateItem(it, dx, dy) : it)),
        a.images.map((im) => (im.id === selImg ? { ...im, x: im.x + dx, y: im.y + dy } : im)),
      );
    } else if (a.kind === 'resize') {
      const [x] = toPage(e);
      const ratio = a.orig.h / a.orig.w;
      const nw = Math.max(40, a.orig.w + (x - a.x));
      onChange(
        latest.current.items,
        latest.current.images.map((im) => (im.id === a.id ? { ...im, w: nw, h: nw * ratio } : im)),
      );
    }
  };

  const end = () => {
    const a = action.current;
    action.current = null;
    if (!a) return;
    if (a.kind === 'stroke') {
      cancelAnimationFrame(raf.current);
      onChange([...latest.current.items, a.stroke], latest.current.images);
      requestAnimationFrame(() => livePath.current?.setAttribute('d', ''));
    } else if (a.kind === 'shape') {
      if (liveShape.current) liveShape.current.innerHTML = '';
      if (Math.hypot(a.shape.x2 - a.shape.x1, a.shape.y2 - a.shape.y1) > 4) onChange([...latest.current.items, a.shape], latest.current.images);
    } else if (a.kind === 'lasso') {
      setLasso(null);
      if (a.pts.length > 3) {
        const picked = latest.current.items.filter((it) => itemInLasso(it, a.pts)).map((i) => i.id);
        setSel(new Set(picked));
      }
    } else if (a.kind === 'move') {
      setMoving(null);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!active) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const touchNav = penOnly && e.pointerType === 'touch';
    if (pointers.current.size >= 2 || touchNav) {
      if (action.current && !touchNav) {
        // second finger: this is a pan/zoom gesture, drop the partial stroke
        const a = action.current;
        cancelAction();
        if (a.kind === 'erase' || a.kind === 'move' || a.kind === 'resize') end();
      }
      const pts = [...pointers.current.values()];
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      gesture.current = { cx, cy, d: pts.length >= 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0 };
      return;
    }
    e.preventDefault();
    start(e);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!active) return;
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture.current) {
      const pts = [...pointers.current.values()];
      if (!pts.length) return;
      const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
      onPan?.(gesture.current.cx - cx, gesture.current.cy - cy);
      if (pts.length >= 2 && gesture.current.d > 0) {
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (Math.abs(d / gesture.current.d - 1) > 0.02) {
          onPinch?.(d / gesture.current.d);
          gesture.current.d = d;
        }
      }
      gesture.current.cx = cx;
      gesture.current.cy = cy;
      return;
    }
    move(e);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (gesture.current) {
      if (pointers.current.size === 0) gesture.current = null;
      return;
    }
    end();
  };

  const selectionActions = (box: { x: number; y: number; w: number; h: number }, kind: 'ink' | 'image') => {
    const k = pxScale();
    return (
      <div className="sel-actions" style={{ left: box.x + box.w / 2, top: Math.max(0, box.y), transform: `translate(-50%, calc(-100% - 8px)) scale(${k})`, transformOrigin: '50% 100%' }} onPointerDown={(e) => e.stopPropagation()}>
        <button
          onClick={() => {
            onBegin();
            if (kind === 'ink') {
              const copies = items.filter((i) => sel.has(i.id)).map((i) => ({ ...translateItem(i, 24, 24), id: uid() }));
              onChange([...items, ...copies], images);
              setSel(new Set(copies.map((c) => c.id)));
            } else if (image) {
              const copy = { ...image, id: uid(), x: image.x + 24, y: image.y + 24 };
              onChange(items, [...images, copy]);
              setSelImg(copy.id);
            }
          }}
          aria-label={t('Duplicate')}
        >
          <Copy size={16} />
        </button>
        <button
          onClick={() => {
            onBegin();
            if (kind === 'ink') onChange(items.filter((i) => !sel.has(i.id)), images);
            else onChange(items, images.filter((i) => i.id !== selImg));
            setSel(new Set());
            setSelImg(null);
          }}
          aria-label={t('Delete')}
          data-testid="sel-delete"
        >
          <Trash2 size={16} />
        </button>
        <button
          onClick={() => {
            setSel(new Set());
            setSelImg(null);
          }}
          aria-label={t('Done')}
        >
          <Check size={16} />
        </button>
      </div>
    );
  };

  const k = pxScale();
  const cursor = tool.tool === 'eraser' ? 'none' : tool.tool === 'select' ? 'default' : 'crosshair';
  return (
    <div
      ref={layer}
      className={`ink-layer ${active ? 'active' : ''}`}
      style={{ width: w, height: h, cursor: active ? cursor : undefined }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => setEraserAt(null)}
      data-testid="ink-layer"
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="ink-svg">
        <Committed items={items} />
        <path ref={livePath} />
        <g ref={liveShape} />
        {lasso && lasso.length > 1 && <path d={`M${lasso.map((p) => p.join(' ')).join(' L')}`} className="lasso" style={{ strokeWidth: 2 * k }} />}
        {selBounds && <rect x={selBounds.x} y={selBounds.y} width={selBounds.w} height={selBounds.h} className="sel-box" rx={8} style={{ strokeWidth: 2 * k }} />}
        {image && (
          <>
            <rect x={image.x} y={image.y} width={image.w} height={image.h} className="sel-box" style={{ strokeWidth: 2 * k }} />
            <circle cx={image.x + image.w} cy={image.y + image.h} r={11 * k} className="sel-handle" style={{ strokeWidth: 2.5 * k }} />
          </>
        )}
        {active && tool.tool === 'eraser' && eraserAt && <circle cx={eraserAt[0]} cy={eraserAt[1]} r={Math.max(8, tool.size * 2.5)} className="eraser-cursor" style={{ strokeWidth: 1.5 * k }} />}
      </svg>
      {active && selBounds && !moving && selectionActions(selBounds, 'ink')}
      {active && image && !moving && selectionActions(image, 'image')}
    </div>
  );
}
