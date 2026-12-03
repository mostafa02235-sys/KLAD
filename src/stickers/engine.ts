/**
 * KLAD Studio sticker engine — runs fully on-device (no external APIs).
 *
 * Pure pixel algorithms (testable without a browser) + canvas compositing.
 */
import { loadImage } from '../lib/assets';

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

const dist = (d: Uint8ClampedArray, i: number, r: number, g: number, b: number) => Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b);

/**
 * Background removal by flood-filling from the image border.
 * Works well for photos/drawings on a fairly uniform background (paper, wall, sky, studio).
 * `tolerance` is a 0–100 slider value. Returns how many pixels were cleared.
 */
export function removeBackground(px: Pixels, tolerance = 30): number {
  const { data, width: w, height: h } = px;
  const tol = 12 + tolerance * 2.4; // sum of channel deltas
  const step = tol * 0.45; // neighbour-to-neighbour limit keeps soft gradients but stops at edges
  const visited = new Uint8Array(w * h);
  const seedOf = new Int32Array(w * h).fill(-1);
  const queue: number[] = [];
  const push = (p: number, seed: number) => {
    if (visited[p]) return;
    visited[p] = 1;
    seedOf[p] = seed;
    queue.push(p);
  };
  for (let x = 0; x < w; x++) {
    push(x, x);
    push((h - 1) * w + x, (h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w, y * w);
    push(y * w + w - 1, y * w + w - 1);
  }
  let cleared = 0;
  const bg = new Uint8Array(w * h);
  for (let qi = 0; qi < queue.length; qi++) {
    const p = queue[qi];
    const i = p * 4;
    if (data[i + 3] < 10) {
      bg[p] = 1;
    } else {
      const s = seedOf[p] * 4;
      if (dist(data, i, data[s], data[s + 1], data[s + 2]) > tol) continue;
      bg[p] = 1;
    }
    const x = p % w;
    const y = (p / w) | 0;
    const nbrs = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
    for (const n of nbrs) {
      if (n < 0 || visited[n]) continue;
      if (data[n * 4 + 3] >= 10 && dist(data, n * 4, data[i], data[i + 1], data[i + 2]) > step) continue;
      push(n, seedOf[p]);
    }
  }
  for (let p = 0; p < w * h; p++) {
    if (!bg[p]) continue;
    if (data[p * 4 + 3] > 0) cleared++;
    data[p * 4 + 3] = 0;
  }
  // soften the cut edge: pixels next to cleared ones become semi-transparent
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      if (bg[p]) continue;
      const n = bg[p - 1] + bg[p + 1] + bg[p - w] + bg[p + w];
      if (n > 0) data[p * 4 + 3] = Math.min(data[p * 4 + 3], 255 - n * 40);
    }
  }
  return cleared;
}

/** Bounding box of non-transparent pixels (alpha > threshold), or null when empty. */
export function alphaBounds(px: Pixels, threshold = 8): { x: number; y: number; w: number; h: number } | null {
  const { data, width: w, height: h } = px;
  let x1 = w,
    y1 = h,
    x2 = -1,
    y2 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > threshold) {
        if (x < x1) x1 = x;
        if (x > x2) x2 = x;
        if (y < y1) y1 = y;
        if (y > y2) y2 = y;
      }
    }
  }
  return x2 < 0 ? null : { x: x1, y: y1, w: x2 - x1 + 1, h: y2 - y1 + 1 };
}

/* ======================= canvas helpers ======================= */

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

export async function svgToCanvas(svg: string, size = 512): Promise<HTMLCanvasElement> {
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = await loadImage(url);
  const k = size / Math.max(img.naturalWidth || size, img.naturalHeight || size);
  const c = makeCanvas((img.naturalWidth || size) * k, (img.naturalHeight || size) * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

export function emojiCanvas(emoji: string, size = 360): HTMLCanvasElement {
  const c = makeCanvas(size * 1.3, size * 1.3);
  const ctx = c.getContext('2d')!;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif`;
  ctx.fillText(emoji, c.width / 2, c.height / 2 + size * 0.06);
  return trimCanvas(c, 4);
}

export function trimCanvas(c: HTMLCanvasElement, margin = 0): HTMLCanvasElement {
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const px = ctx.getImageData(0, 0, c.width, c.height);
  const b = alphaBounds(px);
  if (!b) return c;
  const out = makeCanvas(b.w + margin * 2, b.h + margin * 2);
  out.getContext('2d')!.drawImage(c, b.x, b.y, b.w, b.h, margin, margin, b.w, b.h);
  return out;
}

/** Fit a canvas inside max×max (keeps aspect ratio). */
export function fitCanvas(src: HTMLCanvasElement | HTMLImageElement, max: number): HTMLCanvasElement {
  const w = 'naturalWidth' in src ? src.naturalWidth : src.width;
  const h = 'naturalHeight' in src ? src.naturalHeight : src.height;
  const k = Math.min(1, max / Math.max(w, h));
  const c = makeCanvas(w * k, h * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export type CropShape = 'rect' | 'rounded' | 'circle' | 'heart' | 'star';

function shapePath(ctx: CanvasRenderingContext2D, shape: CropShape, w: number, h: number) {
  ctx.beginPath();
  if (shape === 'circle') ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (shape === 'rounded') ctx.roundRect(0, 0, w, h, Math.min(w, h) * 0.16);
  else if (shape === 'heart') {
    ctx.moveTo(w / 2, h * 0.95);
    ctx.bezierCurveTo(w * -0.05, h * 0.62, w * 0.02, h * 0.06, w / 2, h * 0.27);
    ctx.bezierCurveTo(w * 0.98, h * 0.06, w * 1.05, h * 0.62, w / 2, h * 0.95);
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.42 : 1;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = w / 2 + Math.cos(a) * (w / 2) * r;
      const py = h / 2 + Math.sin(a) * (h / 2) * r + h * 0.04;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
  } else ctx.rect(0, 0, w, h);
}

/** Crop a region (in source pixels) and mask it with a shape. */
export function cropCanvas(src: HTMLCanvasElement, r: { x: number; y: number; w: number; h: number }, shape: CropShape): HTMLCanvasElement {
  const c = makeCanvas(r.w, r.h);
  const ctx = c.getContext('2d')!;
  shapePath(ctx, shape, c.width, c.height);
  ctx.save();
  ctx.clip();
  ctx.drawImage(src, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
  ctx.restore();
  return c;
}

/* ======================= composition ======================= */

export type StickerEffect = 'none' | 'glossy' | 'sparkle' | 'retro' | 'holo';

export interface StickerStyle {
  outline: number; // px at 512 scale
  outlineColor: string;
  shadow: boolean;
  effect: StickerEffect;
  rotation: number; // degrees
  caption: string;
  captionFont: string;
  captionColor: string;
  captionStroke: string;
  captionPos: 'bottom' | 'top' | 'center';
}

export const DEFAULT_STYLE: StickerStyle = {
  outline: 14,
  outlineColor: '#FFFFFF',
  shadow: true,
  effect: 'none',
  rotation: 0,
  caption: '',
  captionFont: 'Fredoka',
  captionColor: '#1D2140',
  captionStroke: '#FFFFFF',
  captionPos: 'bottom',
};

function silhouette(src: HTMLCanvasElement, color: string): HTMLCanvasElement {
  const c = makeCanvas(src.width, src.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function drawCaption(base: HTMLCanvasElement, s: StickerStyle): HTMLCanvasElement {
  if (!s.caption.trim()) return base;
  const fs = Math.max(34, Math.round(Math.max(base.width, base.height) * 0.16));
  const measure = makeCanvas(10, 10).getContext('2d')!;
  measure.font = `700 ${fs}px "${s.captionFont}", sans-serif`;
  const tw = measure.measureText(s.caption).width + fs * 0.6;
  const extra = s.captionPos === 'center' ? 0 : fs * 1.25;
  const W = Math.max(base.width, tw);
  const c = makeCanvas(W, base.height + extra);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(base, (W - base.width) / 2, s.captionPos === 'top' ? extra : 0);
  ctx.font = measure.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const y = s.captionPos === 'top' ? fs * 0.65 : s.captionPos === 'center' ? c.height / 2 : c.height - fs * 0.62;
  ctx.lineJoin = 'round';
  ctx.lineWidth = fs * 0.22;
  ctx.strokeStyle = s.captionStroke;
  ctx.strokeText(s.caption, W / 2, y);
  ctx.fillStyle = s.captionColor;
  ctx.fillText(s.caption, W / 2, y);
  return c;
}

/** Applies caption, outline, effects, shadow and rotation, then trims. */
export function composeSticker(base: HTMLCanvasElement, s: StickerStyle, maxSize = 512): HTMLCanvasElement {
  let art = drawCaption(base, s);
  art = fitCanvas(art, maxSize - 2 * (s.outline + 24));
  const pad = s.outline + 26;
  const W = art.width + pad * 2;
  const H = art.height + pad * 2;
  const layer = makeCanvas(W, H);
  const ctx = layer.getContext('2d')!;

  if (s.effect === 'retro') {
    const sil = silhouette(art, '#FF6B4A');
    ctx.drawImage(sil, pad + 10, pad + 10);
  }
  if (s.outline > 0) {
    const sil = silhouette(art, s.outlineColor);
    const steps = Math.max(16, Math.round(s.outline * 2.2));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(sil, pad + Math.cos(a) * s.outline, pad + Math.sin(a) * s.outline);
    }
    ctx.drawImage(sil, pad, pad);
  }
  ctx.drawImage(art, pad, pad);

  if (s.effect === 'glossy' || s.effect === 'holo') {
    const fx = makeCanvas(W, H);
    const f = fx.getContext('2d')!;
    f.drawImage(layer, 0, 0);
    f.globalCompositeOperation = 'source-atop';
    if (s.effect === 'glossy') {
      const g = f.createLinearGradient(0, 0, W * 0.6, H);
      g.addColorStop(0, 'rgba(255,255,255,.55)');
      g.addColorStop(0.38, 'rgba(255,255,255,.08)');
      g.addColorStop(0.39, 'rgba(255,255,255,0)');
      f.fillStyle = g;
    } else {
      const g = f.createLinearGradient(0, 0, W, H);
      ['rgba(255,120,200,.28)', 'rgba(120,200,255,.28)', 'rgba(180,255,140,.28)', 'rgba(255,220,120,.28)'].forEach((c, i) => g.addColorStop(i / 3, c));
      f.fillStyle = g;
    }
    f.fillRect(0, 0, W, H);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(fx, 0, 0);
  }
  if (s.effect === 'sparkle') {
    const star = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.quadraticCurveTo(x, y, x, y + r);
      ctx.quadraticCurveTo(x, y, x - r, y);
      ctx.quadraticCurveTo(x, y, x, y - r);
      ctx.fill();
    };
    star(pad * 0.9, pad * 0.9, 18, '#FFD23F');
    star(W - pad * 0.8, pad * 1.4, 12, '#FF8FB1');
    star(W - pad * 1.1, H - pad * 0.9, 16, '#8FB3FF');
    star(pad * 1.3, H - pad * 1.2, 10, '#FFD23F');
  }

  // rotation + shadow on the final canvas
  const rad = (s.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const RW = W * cos + H * sin;
  const RH = W * sin + H * cos;
  const out = makeCanvas(RW + 30, RH + 40);
  const o = out.getContext('2d')!;
  if (s.shadow) {
    o.shadowColor = 'rgba(29,33,64,.28)';
    o.shadowBlur = 14;
    o.shadowOffsetY = 7;
  }
  o.translate(out.width / 2, out.height / 2 - 5);
  o.rotate(rad);
  o.drawImage(layer, -W / 2, -H / 2);
  return trimCanvas(out, 2);
}

export function canvasToBlob(c: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not create the sticker image'))), 'image/png'));
}

/* ======================= quick builders ======================= */

export type LabelStyle = 'pill' | 'tag' | 'banner' | 'tape' | 'bubble' | 'plain';

/** Text or label sticker drawn from scratch. */
export function textCanvas(text: string, opts: { font: string; color: string; bg: string; style: LabelStyle; size?: number }): HTMLCanvasElement {
  const fs = opts.size ?? 84;
  const lines = (text || ' ').split('\n').slice(0, 4);
  const m = makeCanvas(10, 10).getContext('2d')!;
  m.font = `700 ${fs}px "${opts.font}", sans-serif`;
  const tw = Math.max(...lines.map((l) => m.measureText(l).width));
  const lh = fs * 1.15;
  const padX = opts.style === 'plain' ? 6 : fs * 0.55;
  const padY = opts.style === 'plain' ? 6 : fs * 0.35;
  const W = tw + padX * 2 + (opts.style === 'tag' ? fs * 0.6 : 0) + (opts.style === 'banner' ? fs * 1.2 : 0);
  const H = lines.length * lh + padY * 2 + (opts.style === 'bubble' ? fs * 0.5 : 0);
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = opts.bg;
  const bodyH = H - (opts.style === 'bubble' ? fs * 0.5 : 0);
  let textX = W / 2;
  switch (opts.style) {
    case 'pill':
      ctx.beginPath();
      ctx.roundRect(0, 0, W, H, H / 2);
      ctx.fill();
      break;
    case 'tag': {
      const n = fs * 0.6;
      ctx.beginPath();
      ctx.moveTo(n, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W, H);
      ctx.lineTo(n, H);
      ctx.lineTo(0, H / 2);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(n * 0.9, H / 2, fs * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      textX = n + (W - n) / 2;
      break;
    }
    case 'banner': {
      const e = fs * 0.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W, 0);
      ctx.lineTo(W - e, H / 2);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.lineTo(e, H / 2);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'tape':
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      for (let x = 0; x <= W; x += 12) ctx.lineTo(x, x % 24 ? 0 : 6);
      ctx.lineTo(W, H - 4);
      for (let x = W; x >= 0; x -= 12) ctx.lineTo(x, x % 24 ? H : H - 6);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      break;
    case 'bubble':
      ctx.beginPath();
      ctx.roundRect(0, 0, W, bodyH, fs * 0.4);
      ctx.moveTo(W * 0.25, bodyH - 1);
      ctx.lineTo(W * 0.2, H);
      ctx.lineTo(W * 0.42, bodyH - 1);
      ctx.fill();
      break;
    default:
      break;
  }
  ctx.font = m.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.color;
  lines.forEach((l, i) => ctx.fillText(l, textX, padY + lh * i + lh / 2 + fs * 0.03));
  return c;
}

export type ShapeKindSticker = 'circle' | 'star' | 'heart' | 'blob' | 'badge' | 'arrow' | 'burst';

export function shapeCanvas(kind: ShapeKindSticker, fill: string, stroke: string, text = '', font = 'Fredoka', textColor = '#FFFFFF'): HTMLCanvasElement {
  const S = 420;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const cx = S / 2;
  const cy = S / 2;
  const r = S * 0.42;
  if (kind === 'circle') ctx.arc(cx, cy, r, 0, Math.PI * 2);
  else if (kind === 'star' || kind === 'burst' || kind === 'badge') {
    const n = kind === 'star' ? 5 : kind === 'burst' ? 14 : 20;
    const inner = kind === 'star' ? 0.45 : kind === 'burst' ? 0.72 : 0.88;
    for (let i = 0; i < n * 2; i++) {
      const rr = i % 2 ? r * inner : r;
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      if (i) ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath();
  } else if (kind === 'heart') {
    ctx.moveTo(cx, S * 0.88);
    ctx.bezierCurveTo(S * 0.02, S * 0.58, S * 0.1, S * 0.08, cx, S * 0.3);
    ctx.bezierCurveTo(S * 0.9, S * 0.08, S * 0.98, S * 0.58, cx, S * 0.88);
  } else if (kind === 'arrow') {
    ctx.moveTo(S * 0.08, S * 0.38);
    ctx.lineTo(S * 0.58, S * 0.38);
    ctx.lineTo(S * 0.58, S * 0.2);
    ctx.lineTo(S * 0.94, S * 0.5);
    ctx.lineTo(S * 0.58, S * 0.8);
    ctx.lineTo(S * 0.58, S * 0.62);
    ctx.lineTo(S * 0.08, S * 0.62);
    ctx.closePath();
  } else {
    // blob
    ctx.moveTo(cx, cy - r);
    ctx.bezierCurveTo(cx + r * 1.1, cy - r * 1.1, cx + r * 1.2, cy + r * 0.5, cx + r * 0.3, cy + r * 0.9);
    ctx.bezierCurveTo(cx - r * 0.4, cy + r * 1.2, cx - r * 1.2, cy + r * 0.6, cx - r, cy - r * 0.1);
    ctx.bezierCurveTo(cx - r * 0.9, cy - r * 0.8, cx - r * 0.4, cy - r * 0.95, cx, cy - r);
  }
  ctx.fill();
  if (stroke !== 'transparent') ctx.stroke();
  if (text.trim()) {
    let fs = 90;
    ctx.font = `700 ${fs}px "${font}", sans-serif`;
    while (ctx.measureText(text).width > S * 0.62 && fs > 30) {
      fs -= 6;
      ctx.font = `700 ${fs}px "${font}", sans-serif`;
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = textColor;
    ctx.fillText(text, kind === 'arrow' ? S * 0.45 : cx, cy + fs * 0.04);
  }
  return trimCanvas(c, 8);
}
