import type { PageSizeId, PaperType } from '../types';

export interface PageSize {
  id: PageSizeId;
  name: string;
  w: number;
  h: number;
  /** PDF size in points */
  pt: [number, number];
}

export const PAGE_SIZES: Record<PageSizeId, PageSize> = {
  a4: { id: 'a4', name: 'A4', w: 794, h: 1123, pt: [595.28, 841.89] },
  a5: { id: 'a5', name: 'A5', w: 560, h: 794, pt: [419.53, 595.28] },
  letter: { id: 'letter', name: 'Letter', w: 816, h: 1056, pt: [612, 792] },
  square: { id: 'square', name: 'Square', w: 800, h: 800, pt: [600, 600] },
  phone: { id: 'phone', name: 'Phone', w: 420, h: 747, pt: [315, 560] },
};

export interface PaperDef {
  id: PaperType;
  name: string;
  base: string;
  line: string;
  /** text colour suited for this paper */
  ink: string;
  dark?: boolean;
  /** spacing between rules — text line-height snaps to it */
  spacing: number;
  /** text area insets */
  inset: { top: number; left: number; right: number; bottom: number };
}

const L = { top: 96, left: 88, right: 40, bottom: 48 };

export const PAPERS: PaperDef[] = [
  { id: 'plain', name: 'Plain White', base: '#FFFFFF', line: 'transparent', ink: '#1D2140', spacing: 30, inset: { top: 64, left: 56, right: 56, bottom: 56 } },
  { id: 'cream', name: 'Cream Paper', base: '#FFF6E3', line: 'transparent', ink: '#2B2620', spacing: 30, inset: { top: 64, left: 56, right: 56, bottom: 56 } },
  { id: 'lined', name: 'Lined Paper', base: '#FFFEF9', line: '#BCD0F0', ink: '#1D2140', spacing: 32, inset: L },
  { id: 'wide', name: 'Wide-Ruled', base: '#FFFEF9', line: '#BCD0F0', ink: '#1D2140', spacing: 40, inset: { ...L, top: 100 } },
  { id: 'college', name: 'College-Ruled', base: '#FFFEF9', line: '#C3D5F2', ink: '#1D2140', spacing: 28, inset: { ...L, top: 92 } },
  { id: 'grid', name: 'Grid Paper', base: '#FFFFFF', line: '#D3DFF4', ink: '#1D2140', spacing: 32, inset: { top: 64, left: 64, right: 48, bottom: 48 } },
  { id: 'smallgrid', name: 'Small Grid', base: '#FFFFFF', line: '#DDE6F6', ink: '#1D2140', spacing: 32, inset: { top: 64, left: 64, right: 48, bottom: 48 } },
  { id: 'dotted', name: 'Dotted Paper', base: '#FFFFFC', line: '#AEB7CF', ink: '#1D2140', spacing: 28, inset: { top: 56, left: 56, right: 56, bottom: 56 } },
  { id: 'bullet', name: 'Bullet Journal', base: '#FFFBF2', line: '#C6B9A2', ink: '#2B2620', spacing: 24, inset: { top: 120, left: 48, right: 48, bottom: 48 } },
  { id: 'music', name: 'Music Sheet', base: '#FFFEFA', line: '#7E86A3', ink: '#1D2140', spacing: 30, inset: { top: 64, left: 56, right: 56, bottom: 56 } },
  { id: 'cornell', name: 'Cornell Notes', base: '#FFFFFF', line: '#C8D6EE', ink: '#1D2140', spacing: 32, inset: { top: 128, left: 236, right: 36, bottom: 48 } },
  { id: 'vintage', name: 'Vintage Paper', base: '#F2E2C2', line: '#CDB083', ink: '#3D2B1A', spacing: 32, inset: { top: 96, left: 72, right: 56, bottom: 56 } },
  { id: 'aesthetic', name: 'Aesthetic Paper', base: '#FFF1F2', line: '#F6C3CE', ink: '#4A2B3A', spacing: 34, inset: { top: 132, left: 64, right: 56, bottom: 56 } },
  { id: 'minimal', name: 'Minimal Paper', base: '#FAFAF6', line: '#ECEBE3', ink: '#2A2A2A', spacing: 36, inset: { top: 104, left: 80, right: 80, bottom: 72 } },
  { id: 'dark', name: 'Dark Paper', base: '#1F2236', line: '#363B5A', ink: '#ECEEFF', dark: true, spacing: 32, inset: { top: 96, left: 72, right: 48, bottom: 48 } },
];

export const PAPER_MAP = Object.fromEntries(PAPERS.map((p) => [p.id, p])) as Record<PaperType, PaperDef>;

export function paperDef(type: PaperType | undefined): PaperDef {
  return PAPER_MAP[type ?? 'plain'] ?? PAPER_MAP.plain;
}

/** Margins designed for A4-wide pages shrink proportionally on smaller pages. */
export function insetScale(w: number): number {
  return Math.min(1, Math.max(0.5, w / 794));
}

export function scaledInset(def: PaperDef, w: number): PaperDef['inset'] {
  const k = insetScale(w);
  return { top: Math.round(def.inset.top * k), left: Math.round(def.inset.left * k), right: Math.round(def.inset.right * k), bottom: Math.round(def.inset.bottom * k) };
}
