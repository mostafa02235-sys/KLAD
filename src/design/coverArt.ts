import type { CoverBorder, CoverIllustration, CoverOrnament } from '../types';

/** Line-art illustrations for book covers. `c` = main ink colour, `a` = accent. */
export const ILLUSTRATIONS: { id: CoverIllustration; name: string; svg: (c: string, a: string) => string }[] = [
  { id: 'none', name: 'None', svg: () => '' },
  {
    id: 'key',
    name: 'Old key',
    svg: (c, a) =>
      `<g fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="26" r="15"/><circle cx="50" cy="26" r="7"/><path d="M50 41 V90 M50 66 H62 M50 76 H58 M50 86 H64"/></g><circle cx="50" cy="26" r="3" fill="${a}"/>`,
  },
  {
    id: 'castle',
    name: 'Castle',
    svg: (c, a) =>
      `<g fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"><path d="M14 92 V48 h8 v-6 h6 v6 h6 V92 M66 92 V48 h6 v-6 h6 v6 h8 V92 M34 92 V34 h32 V92 M34 34 l16 -22 l16 22 M44 92 v-14 a6 6 0 0 1 12 0 v14 M10 92 H90"/><path d="M50 12 V4 l8 3 l-8 3" fill="${a}" stroke="${a}"/></g><circle cx="50" cy="50" r="4" fill="${a}"/>`,
  },
  {
    id: 'mountains',
    name: 'Mountains',
    svg: (c, a) =>
      `<circle cx="70" cy="26" r="10" fill="${a}" opacity=".9"/><g fill="none" stroke="${c}" stroke-width="2.8" stroke-linejoin="round"><path d="M4 88 L34 40 L52 64 L66 46 L96 88 Z"/><path d="M26 52 l8 6 l6 -6 M58 56 l8 -2 l5 5"/></g><path d="M10 94 H90" stroke="${c}" stroke-width="2" stroke-dasharray="4 5"/>`,
  },
  {
    id: 'moonforest',
    name: 'Moon & forest',
    svg: (c, a) =>
      `<path d="M62 10 A20 20 0 1 0 82 38 A15 15 0 1 1 62 10Z" fill="${a}"/><g fill="${c}" opacity=".9"><path d="M14 94 l10 -30 l10 30z"/><path d="M28 94 l12 -40 l12 40z"/><path d="M46 94 l9 -26 l9 26z"/><path d="M60 94 l13 -44 l13 44z"/></g><circle cx="22" cy="20" r="1.6" fill="${c}"/><circle cx="36" cy="12" r="1.2" fill="${c}"/><circle cx="90" cy="60" r="1.4" fill="${c}"/>`,
  },
  {
    id: 'magnifier',
    name: 'Magnifier',
    svg: (c, a) =>
      `<g fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"><circle cx="42" cy="40" r="24"/><path d="M60 58 L86 84"/></g><path d="M30 34 a14 14 0 0 1 10 -8" stroke="${a}" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="${a}"><circle cx="40" cy="48" r="2"/><circle cx="48" cy="44" r="2"/></g>`,
  },
  {
    id: 'compass',
    name: 'Compass',
    svg: (c, a) =>
      `<g fill="none" stroke="${c}" stroke-width="2.6"><circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="30" stroke-dasharray="2 4"/></g><path d="M50 14 L58 50 L50 86 L42 50Z" fill="${c}" opacity=".85"/><path d="M50 14 L58 50 L42 50Z" fill="${a}"/><path d="M14 50 L50 44 L86 50 L50 56Z" fill="${c}" opacity=".35"/><circle cx="50" cy="50" r="4" fill="${a}"/>`,
  },
  {
    id: 'rose',
    name: 'Rose',
    svg: (c, a) =>
      `<path d="M50 52 V94 M50 74 q-14 -4 -18 -14 q12 0 18 14 M50 82 q12 -6 16 -16 q-12 2 -16 16" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/><g fill="${a}" stroke="${c}" stroke-width="2"><path d="M50 20 c14 0 20 10 18 20 c-2 10 -10 14 -18 14 c-8 0 -16 -4 -18 -14 c-2 -10 4 -20 18 -20z"/></g><path d="M50 26 c6 2 8 8 4 12 c-4 4 -10 0 -8 -6 M44 40 c4 6 12 6 16 0" fill="none" stroke="${c}" stroke-width="1.8"/>`,
  },
  {
    id: 'feather',
    name: 'Quill',
    svg: (c, a) =>
      `<path d="M78 8 C48 16 28 44 24 86 C40 70 70 48 78 8Z" fill="${a}" opacity=".85" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 92 L70 20" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/><path d="M36 64 l12 2 M42 54 l14 0 M50 42 l12 -2" stroke="${c}" stroke-width="1.6"/>`,
  },
  {
    id: 'books',
    name: 'Book stack',
    svg: (c, a) =>
      `<g stroke="${c}" stroke-width="2.6" stroke-linejoin="round"><rect x="18" y="70" width="64" height="14" rx="2" fill="${a}"/><rect x="24" y="56" width="56" height="14" rx="2" fill="none"/><rect x="14" y="42" width="60" height="14" rx="2" fill="${a}" opacity=".6"/><path d="M30 42 L40 14 L52 18 L42 42" fill="none"/></g><path d="M24 77 H76 M30 63 H72" stroke="${c}" stroke-width="1.6"/>`,
  },
  {
    id: 'balloon',
    name: 'Hot-air balloon',
    svg: (c, a) =>
      `<path d="M50 10 C28 10 20 30 24 44 C28 56 42 64 44 72 H56 C58 64 72 56 76 44 C80 30 72 10 50 10Z" fill="${a}" stroke="${c}" stroke-width="2.6"/><path d="M50 10 C40 26 40 56 46 72 M50 10 C60 26 60 56 54 72" fill="none" stroke="${c}" stroke-width="2"/><path d="M44 72 L42 82 H58 L56 72" fill="none" stroke="${c}" stroke-width="2"/><rect x="42" y="82" width="16" height="10" rx="2" fill="${c}"/>`,
  },
  {
    id: 'whale',
    name: 'Whale',
    svg: (c, a) =>
      `<path d="M12 56 C12 36 34 28 54 32 C70 35 80 46 84 56 L94 44 L92 62 L96 76 L84 66 C78 78 60 84 42 82 C22 80 12 70 12 56Z" fill="${a}" stroke="${c}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="30" cy="54" r="3" fill="${c}"/><path d="M20 66 q14 8 32 4" fill="none" stroke="${c}" stroke-width="2"/><path d="M40 24 q-2 -10 4 -14 M44 24 q4 -8 12 -8" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
  },
  {
    id: 'ship',
    name: 'Sailing ship',
    svg: (c, a) =>
      `<g stroke="${c}" stroke-width="2.4" stroke-linejoin="round"><path d="M14 66 H86 L76 82 H24Z" fill="${a}"/><path d="M50 66 V10" fill="none"/><path d="M50 14 C66 24 68 44 50 58Z" fill="none"/><path d="M48 20 C34 30 34 48 48 58Z" fill="none"/></g><path d="M50 10 l10 4 l-10 4" fill="${a}"/><path d="M8 90 q8 -6 16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="${c}" stroke-width="2"/>`,
  },
  {
    id: 'atom',
    name: 'Science',
    svg: (c, a) =>
      `<g fill="none" stroke="${c}" stroke-width="2.4"><ellipse cx="50" cy="50" rx="38" ry="14"/><ellipse cx="50" cy="50" rx="38" ry="14" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="38" ry="14" transform="rotate(-60 50 50)"/></g><circle cx="50" cy="50" r="6" fill="${a}"/><circle cx="88" cy="50" r="3" fill="${a}"/>`,
  },
];

export const ILLUSTRATION_MAP = Object.fromEntries(ILLUSTRATIONS.map((i) => [i.id, i])) as Record<CoverIllustration, (typeof ILLUSTRATIONS)[number]>;

/** Small decorative elements placed near the title. viewBox 0 0 120 24 */
export const ORNAMENTS: { id: CoverOrnament; name: string; svg: (c: string) => string }[] = [
  { id: 'none', name: 'None', svg: () => '' },
  { id: 'flourish', name: 'Flourish', svg: (c) => `<path d="M8 12 C24 2 36 22 52 12 M68 12 C84 2 96 22 112 12" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/><path d="M60 4 L64 12 L60 20 L56 12Z" fill="${c}"/>` },
  { id: 'stars', name: 'Stars', svg: (c) => [30, 60, 90].map((x, i) => `<path transform="translate(${x} 12) scale(${i === 1 ? 1 : 0.6})" d="M0 -9 L2.6 -2.8 L9 -2.8 L3.8 1.2 L5.6 8 L0 4 L-5.6 8 L-3.8 1.2 L-9 -2.8 L-2.6 -2.8Z" fill="${c}"/>`).join('') },
  { id: 'laurel', name: 'Laurel', svg: (c) => `<g fill="${c}">${[0, 1, 2, 3].map((i) => `<ellipse cx="${30 - i * 7}" cy="${12 - (i % 2 ? 3 : -3)}" rx="4.5" ry="2" transform="rotate(${i % 2 ? -30 : 30} ${30 - i * 7} 12)"/><ellipse cx="${90 + i * 7}" cy="${12 - (i % 2 ? 3 : -3)}" rx="4.5" ry="2" transform="rotate(${i % 2 ? 30 : -30} ${90 + i * 7} 12)"/>`).join('')}</g><circle cx="60" cy="12" r="3" fill="${c}"/>` },
  { id: 'diamond', name: 'Diamond', svg: (c) => `<path d="M14 12 H50 M70 12 H106" stroke="${c}" stroke-width="1.4"/><path d="M60 3 L69 12 L60 21 L51 12Z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M60 8 L64 12 L60 16 L56 12Z" fill="${c}"/>` },
  { id: 'leaves', name: 'Leaves', svg: (c) => `<path d="M10 12 H110" stroke="${c}" stroke-width="1.2"/><g fill="${c}"><path d="M60 12 q-8 -10 -18 -6 q8 8 18 6z"/><path d="M60 12 q8 -10 18 -6 q-8 8 -18 6z"/></g>` },
  { id: 'rule', name: 'Double rule', svg: (c) => `<path d="M20 9 H100 M20 15 H100" stroke="${c}" stroke-width="1.4"/>` },
  { id: 'hearts', name: 'Hearts', svg: (c) => [40, 60, 80].map((x, i) => `<path transform="translate(${x} 13) scale(${i === 1 ? 0.9 : 0.55})" d="M0 8 C-10 0 -10 -8 -4 -9 C-1 -9.5 0 -7 0 -6 C0 -7 1 -9.5 4 -9 C10 -8 10 0 0 8Z" fill="${c}"/>`).join('') },
  { id: 'crest', name: 'Crest', svg: (c) => `<path d="M52 4 H68 V14 Q60 22 52 14Z" fill="none" stroke="${c}" stroke-width="1.6"/><path d="M8 12 H44 M76 12 H112" stroke="${c}" stroke-width="1.4" stroke-dasharray="1 3" stroke-linecap="round"/><circle cx="60" cy="11" r="2.2" fill="${c}"/>` },
];

export const ORNAMENT_MAP = Object.fromEntries(ORNAMENTS.map((o) => [o.id, o])) as Record<CoverOrnament, (typeof ORNAMENTS)[number]>;

export const BORDERS: { id: CoverBorder; name: string }[] = [
  { id: 'none', name: 'None' },
  { id: 'thin', name: 'Thin line' },
  { id: 'double', name: 'Double line' },
  { id: 'inset', name: 'Inset frame' },
  { id: 'corners', name: 'Corners' },
  { id: 'ornate', name: 'Ornate' },
];

const svgUri = (s: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(s)}")`;

/** Corner flourish used by the ornate border, as a CSS background */
export function ornateCorners(color: string): string {
  const corner = `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40"><path d="M2 38 V14 Q2 2 14 2 H38" fill="none" stroke="${color}" stroke-width="1.6"/><path d="M8 32 V18 Q8 8 18 8 H32" fill="none" stroke="${color}" stroke-width="1"/><circle cx="14" cy="14" r="2.4" fill="${color}"/></svg>`;
  return svgUri(corner);
}
