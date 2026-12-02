import { getStroke } from 'perfect-freehand';
import type { InkItem, InkShape, InkStroke, PenStyle } from '../types';

export interface PenDef {
  id: PenStyle;
  name: string;
  thinning: number;
  smoothing: number;
  streamline: number;
  sizeMul: number;
  opacity: number;
  taper: boolean;
  cap: boolean;
  blend?: 'multiply';
}

export const PENS: PenDef[] = [
  { id: 'ballpoint', name: 'Ballpoint', thinning: 0.18, smoothing: 0.6, streamline: 0.45, sizeMul: 1, opacity: 1, taper: false, cap: true },
  { id: 'fountain', name: 'Fountain', thinning: 0.62, smoothing: 0.6, streamline: 0.5, sizeMul: 1.3, opacity: 1, taper: true, cap: true },
  { id: 'marker', name: 'Marker', thinning: 0, smoothing: 0.55, streamline: 0.5, sizeMul: 1.8, opacity: 1, taper: false, cap: true },
  { id: 'pencil', name: 'Pencil', thinning: 0.25, smoothing: 0.4, streamline: 0.35, sizeMul: 0.85, opacity: 0.78, taper: false, cap: true },
  { id: 'brush', name: 'Brush', thinning: 0.8, smoothing: 0.7, streamline: 0.55, sizeMul: 2.2, opacity: 0.95, taper: true, cap: true },
  { id: 'highlighter', name: 'Highlighter', thinning: 0, smoothing: 0.6, streamline: 0.6, sizeMul: 4.5, opacity: 0.38, taper: false, cap: false, blend: 'multiply' },
];

export const PEN_MAP = Object.fromEntries(PENS.map((p) => [p.id, p])) as Record<PenStyle, PenDef>;

const avg = (a: number, b: number) => (a + b) / 2;

export function outlineToPath(points: number[][]): string {
  const len = points.length;
  if (len < 4) return '';
  let a = points[0];
  let b = points[1];
  const c = points[2];
  let d = `M${a[0].toFixed(1)},${a[1].toFixed(1)} Q${b[0].toFixed(1)},${b[1].toFixed(1)} ${avg(b[0], c[0]).toFixed(1)},${avg(b[1], c[1]).toFixed(1)} T`;
  for (let i = 2, max = len - 1; i < max; i++) {
    a = points[i];
    b = points[i + 1];
    d += `${avg(a[0], b[0]).toFixed(1)},${avg(a[1], b[1]).toFixed(1)} `;
  }
  return d + 'Z';
}

export function strokePath(s: Pick<InkStroke, 'pen' | 'size' | 'points'>, complete = true): string {
  const pen = PEN_MAP[s.pen] ?? PEN_MAP.ballpoint;
  const hasPressure = s.points.some((p) => p[2] !== 0.5 && p[2] > 0);
  const size = s.size * pen.sizeMul;
  if (s.points.length === 1) {
    // a dot
    const [x, y] = s.points[0];
    const r = size / 2;
    return `M${x - r},${y} a${r},${r} 0 1,0 ${r * 2},0 a${r},${r} 0 1,0 ${-r * 2},0`;
  }
  const outline = getStroke(s.points, {
    size,
    thinning: pen.thinning,
    smoothing: pen.smoothing,
    streamline: pen.streamline,
    simulatePressure: !hasPressure && pen.thinning > 0,
    last: complete,
    start: { taper: pen.taper ? size * 2.5 : 0, cap: pen.cap },
    end: { taper: pen.taper ? size * 2.5 : 0, cap: pen.cap },
  });
  return outlineToPath(outline);
}

export function shapeSvg(s: InkShape): string {
  const { x1, y1, x2, y2, color, size } = s;
  const stroke = `stroke="${color}" stroke-width="${size}" stroke-linecap="round" stroke-linejoin="round"`;
  const fill = s.fill ?? 'none';
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const w = Math.abs(x2 - x1);
  const h = Math.abs(y2 - y1);
  switch (s.shape) {
    case 'line':
      return `<path d="M${x1} ${y1} L${x2} ${y2}" fill="none" ${stroke}/>`;
    case 'arrow': {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(12, size * 4);
      const a1 = ang + Math.PI * 0.82;
      const a2 = ang - Math.PI * 0.82;
      return `<path d="M${x1} ${y1} L${x2} ${y2} M${x2 + Math.cos(a1) * head} ${y2 + Math.sin(a1) * head} L${x2} ${y2} L${x2 + Math.cos(a2) * head} ${y2 + Math.sin(a2) * head}" fill="none" ${stroke}/>`;
    }
    case 'rect':
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(10, w / 6, h / 6)}" fill="${fill}" ${stroke}/>`;
    case 'ellipse':
      return `<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}" ${stroke}/>`;
    case 'triangle':
      return `<path d="M${x + w / 2} ${y} L${x + w} ${y + h} L${x} ${y + h} Z" fill="${fill}" ${stroke}/>`;
  }
}

export function itemSvg(item: InkItem): string {
  if (item.type === 'shape') return shapeSvg(item);
  const pen = PEN_MAP[item.pen] ?? PEN_MAP.ballpoint;
  const blend = pen.blend ? ' style="mix-blend-mode:multiply"' : '';
  return `<path d="${strokePath(item)}" fill="${item.color}" opacity="${pen.opacity}"${blend}/>`;
}

export function inkToSvgMarkup(items: InkItem[]): string {
  return items.map(itemSvg).join('');
}

/* ---------- geometry ---------- */

function distToSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function itemBounds(item: InkItem): { x: number; y: number; w: number; h: number } {
  if (item.type === 'shape') {
    const x = Math.min(item.x1, item.x2);
    const y = Math.min(item.y1, item.y2);
    return { x, y, w: Math.abs(item.x2 - item.x1), h: Math.abs(item.y2 - item.y1) };
  }
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const [x, y] of item.points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

/** Does an eraser circle at (x,y) with radius r touch this item? */
export function hitTest(item: InkItem, x: number, y: number, r: number): boolean {
  if (item.type === 'stroke') {
    const pen = PEN_MAP[item.pen] ?? PEN_MAP.ballpoint;
    const reach = r + (item.size * pen.sizeMul) / 2;
    const pts = item.points;
    if (pts.length === 1) return Math.hypot(pts[0][0] - x, pts[0][1] - y) <= reach;
    for (let i = 1; i < pts.length; i++) {
      if (distToSeg(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]) <= reach) return true;
    }
    return false;
  }
  const reach = r + item.size / 2;
  const { x1, y1, x2, y2 } = item;
  if (item.shape === 'line' || item.shape === 'arrow') return distToSeg(x, y, x1, y1, x2, y2) <= reach;
  const b = itemBounds(item);
  if (item.fill && item.fill !== 'none' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
  if (item.shape === 'ellipse') {
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const rx = Math.max(1, b.w / 2);
    const ry = Math.max(1, b.h / 2);
    const k = Math.hypot((x - cx) / rx, (y - cy) / ry);
    return Math.abs(k - 1) * Math.min(rx, ry) <= reach;
  }
  if (item.shape === 'triangle') {
    const p = [
      [b.x + b.w / 2, b.y],
      [b.x + b.w, b.y + b.h],
      [b.x, b.y + b.h],
    ];
    return [0, 1, 2].some((i) => distToSeg(x, y, p[i][0], p[i][1], p[(i + 1) % 3][0], p[(i + 1) % 3][1]) <= reach);
  }
  const edges = [
    [b.x, b.y, b.x + b.w, b.y],
    [b.x + b.w, b.y, b.x + b.w, b.y + b.h],
    [b.x, b.y + b.h, b.x + b.w, b.y + b.h],
    [b.x, b.y, b.x, b.y + b.h],
  ];
  return edges.some(([ax, ay, bx, by]) => distToSeg(x, y, ax, ay, bx, by) <= reach);
}

/** Point-in-polygon for lasso selection. */
export function pointInPolygon(x: number, y: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
  }
  return inside;
}

export function itemInLasso(item: InkItem, poly: [number, number][]): boolean {
  if (item.type === 'shape') {
    const b = itemBounds(item);
    return pointInPolygon(b.x + b.w / 2, b.y + b.h / 2, poly);
  }
  const pts = item.points;
  let inside = 0;
  for (const [x, y] of pts) if (pointInPolygon(x, y, poly)) inside++;
  return inside / pts.length > 0.6;
}

export function translateItem(item: InkItem, dx: number, dy: number): InkItem {
  if (item.type === 'shape') return { ...item, x1: item.x1 + dx, y1: item.y1 + dy, x2: item.x2 + dx, y2: item.y2 + dy };
  return { ...item, points: item.points.map(([x, y, p]) => [x + dx, y + dy, p] as [number, number, number]) };
}

/** Straight-line snapping for shapes when holding the line tool. */
export function snapAngle(x1: number, y1: number, x2: number, y2: number, step = Math.PI / 12): [number, number] {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const snapped = Math.round(ang / step) * step;
  if (Math.abs(snapped - ang) < 0.06) return [x1 + Math.cos(snapped) * len, y1 + Math.sin(snapped) * len];
  return [x2, y2];
}
