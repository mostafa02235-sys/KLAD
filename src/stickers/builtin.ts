import { mascotSvg } from '../brand/mascotSvg';

/** Ready-made KLAD art usable as stickers (and as a starting point in the Studio). */
export interface ArtSticker {
  id: string;
  name: string;
  group: 'cute' | 'decor' | 'frames' | 'labels';
  svg: string;
}

const S = (body: string, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="512" height="512">${body}</svg>`;
const INK = '#1D2140';
const face = (cx: number, cy: number, s = 1) =>
  `<circle cx="${cx - 7 * s}" cy="${cy}" r="${3.2 * s}" fill="${INK}"/><circle cx="${cx + 7 * s}" cy="${cy}" r="${3.2 * s}" fill="${INK}"/><circle cx="${cx - 6 * s}" cy="${cy - 1 * s}" r="${1 * s}" fill="#fff"/><circle cx="${cx + 8 * s}" cy="${cy - 1 * s}" r="${1 * s}" fill="#fff"/><path d="M${cx - 4 * s} ${cy + 6 * s} Q${cx} ${cy + 10 * s} ${cx + 4 * s} ${cy + 6 * s}" stroke="${INK}" stroke-width="${2.4 * s}" fill="none" stroke-linecap="round"/>`;

export const ART_STICKERS: ArtSticker[] = [
  { id: 'pip', name: 'Pip', group: 'cute', svg: mascotSvg({ id: 'art-pip', shadow: false }).replace('width="100%" height="100%"', 'width="512" height="512"') },
  { id: 'pip-love', name: 'Pip in love', group: 'cute', svg: mascotSvg({ id: 'art-pl', mood: 'love', shadow: false, cover: ['#FFB3C6', '#F25E9C'] }).replace('width="100%" height="100%"', 'width="512" height="512"') },
  { id: 'star', name: 'Happy star', group: 'cute', svg: S(`<path d="M50 6 L62 36 L94 38 L69 59 L77 91 L50 73 L23 91 L31 59 L6 38 L38 36Z" fill="#FFD23F" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${face(50, 50)}`) },
  { id: 'heart', name: 'Heart', group: 'cute', svg: S(`<path d="M50 90 C18 66 4 50 8 31 C12 14 34 8 50 27 C66 8 88 14 92 31 C96 50 82 66 50 90Z" fill="#FF6B8A" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="30" cy="32" rx="8" ry="5" fill="#fff" opacity=".5"/>${face(50, 50)}`) },
  { id: 'cloud', name: 'Cloud', group: 'cute', svg: S(`<path d="M24 76 C10 76 6 60 18 54 C14 38 34 30 42 40 C46 24 70 24 72 42 C88 40 94 60 82 70 C82 74 78 76 74 76Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${face(50, 58, 0.9)}<ellipse cx="30" cy="64" rx="5" ry="3" fill="#FFB3C6"/><ellipse cx="70" cy="64" rx="5" ry="3" fill="#FFB3C6"/>`) },
  { id: 'sun', name: 'Sunny', group: 'cute', svg: S(`<g stroke="${INK}" stroke-width="4" stroke-linecap="round"><path d="M50 4v12M50 84v12M4 50h12M84 50h12M17 17l9 9M74 74l9 9M17 83l9-9M74 26l9-9"/></g><circle cx="50" cy="50" r="26" fill="#FFC93C" stroke="${INK}" stroke-width="4"/>${face(50, 50)}`) },
  { id: 'cat', name: 'Kitty', group: 'cute', svg: S(`<path d="M20 34 L22 10 L40 24 Q50 21 60 24 L78 10 L80 34 Q90 48 86 64 Q80 88 50 88 Q20 88 14 64 Q10 48 20 34Z" fill="#FFB061" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${face(50, 56)}<path d="M8 60h14M8 68h14M78 60h14M78 68h14" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`) },
  { id: 'coffee', name: 'Coffee', group: 'cute', svg: S(`<path d="M18 36 h56 v26 a26 26 0 0 1 -26 26 h-4 a26 26 0 0 1 -26 -26z" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M74 44 h6 a10 10 0 0 1 0 20 h-8" fill="none" stroke="${INK}" stroke-width="4"/><path d="M36 8 q6 8 0 16 M50 8 q6 8 0 16" stroke="#C49A61" stroke-width="4" fill="none" stroke-linecap="round"/>${face(46, 58)}`) },
  { id: 'planet', name: 'Planet', group: 'cute', svg: S(`<ellipse cx="50" cy="52" rx="46" ry="13" fill="none" stroke="#FF9A3D" stroke-width="6" transform="rotate(-18 50 52)"/><circle cx="50" cy="50" r="28" fill="#A99BFF" stroke="${INK}" stroke-width="4"/>${face(50, 50)}<path d="M8 66 Q50 82 92 38" stroke="#FF9A3D" stroke-width="6" fill="none" transform="rotate(-6 50 52)" stroke-linecap="round"/>`) },
  { id: 'rainbow', name: 'Rainbow', group: 'decor', svg: S(`<g fill="none" stroke-linecap="round" stroke-width="9"><path d="M12 76 a38 38 0 0 1 76 0" stroke="#FF6B6B"/><path d="M22 76 a28 28 0 0 1 56 0" stroke="#FFC93C"/><path d="M32 76 a18 18 0 0 1 36 0" stroke="#5FD3A8"/></g><circle cx="14" cy="80" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="86" cy="80" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/>`) },
  { id: 'sparkles', name: 'Sparkles', group: 'decor', svg: S(`<path d="M40 10 C43 32 50 39 72 42 C50 45 43 52 40 74 C37 52 30 45 8 42 C30 39 37 32 40 10Z" fill="#FFD23F" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M76 56 C78 66 81 69 91 70 C81 71 78 74 76 84 C74 74 71 71 61 70 C71 69 74 66 76 56Z" fill="#FF8FB1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="78" cy="22" r="4" fill="#4C7DF0"/>`) },
  { id: 'flower', name: 'Flower', group: 'decor', svg: S(`<g stroke="${INK}" stroke-width="3.5"><circle cx="50" cy="22" r="16" fill="#FFB3C6"/><circle cx="76" cy="42" r="16" fill="#FFB3C6"/><circle cx="66" cy="72" r="16" fill="#FFB3C6"/><circle cx="34" cy="72" r="16" fill="#FFB3C6"/><circle cx="24" cy="42" r="16" fill="#FFB3C6"/><circle cx="50" cy="50" r="15" fill="#FFD23F"/></g>`) },
  { id: 'leaf', name: 'Leaf', group: 'decor', svg: S(`<path d="M16 84 C16 40 46 14 88 14 C88 58 60 84 16 84Z" fill="#9BDB4D" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M20 80 L70 30 M44 56 l-4 -16 M56 44 l14 2" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`) },
  { id: 'bolt', name: 'Lightning', group: 'decor', svg: S(`<path d="M58 4 L18 56 H46 L38 96 L82 40 H54Z" fill="#FFC93C" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`) },
  { id: 'check', name: 'Done!', group: 'labels', svg: S(`<circle cx="50" cy="50" r="42" fill="#7FB10B" stroke="${INK}" stroke-width="4"/><path d="M30 52 L44 66 L72 36" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`) },
  { id: 'tape', name: 'Washi tape', group: 'labels', svg: S(`<path d="M6 38 L94 30 L96 62 L8 70 L12 62 L6 54 L10 46Z" fill="#FFB3C6" opacity=".9"/><g stroke="#fff" stroke-width="3" opacity=".7"><path d="M20 38 L24 66M36 36 L40 66M52 34 L56 64M68 33 L72 62M84 32 L88 61"/></g>`, '0 0 100 100') },
  { id: 'banner', name: 'Ribbon banner', group: 'labels', svg: S(`<path d="M4 38 H20 V66 H4 L12 52Z" fill="#C2410C"/><path d="M96 38 H80 V66 H96 L88 52Z" fill="#C2410C"/><rect x="14" y="30" width="72" height="30" rx="3" fill="#FF6B4A" stroke="${INK}" stroke-width="3"/><path d="M24 45 H76" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/>`) },
  { id: 'bubble', name: 'Speech bubble', group: 'labels', svg: S(`<path d="M14 16 H86 a8 8 0 0 1 8 8 V62 a8 8 0 0 1 -8 8 H42 L24 88 L28 70 H14 a8 8 0 0 1 -8 -8 V24 a8 8 0 0 1 8 -8Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="34" cy="43" r="5" fill="${INK}"/><circle cx="50" cy="43" r="5" fill="${INK}"/><circle cx="66" cy="43" r="5" fill="${INK}"/>`) },
  { id: 'frame-flowers', name: 'Flower frame', group: 'frames', svg: S(`<circle cx="50" cy="50" r="36" fill="none" stroke="#9BDB4D" stroke-width="4"/>${[0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a} 50 50) translate(50 14)"><circle r="6" fill="#FFB3C6"/><circle r="2.6" fill="#FFD23F"/></g>`).join('')}`) },
  { id: 'frame-polaroid', name: 'Polaroid', group: 'frames', svg: S(`<rect x="14" y="8" width="72" height="84" rx="3" fill="#fff" stroke="#E3DACB" stroke-width="2"/><rect x="20" y="14" width="60" height="56" fill="#DDEBFF"/><path d="M20 70 L40 46 L54 60 L64 50 L80 66 V70Z" fill="#9BDB4D"/><circle cx="66" cy="28" r="6" fill="#FFC93C"/>`) },
];

export const ART_MAP: Record<string, ArtSticker> = Object.fromEntries(ART_STICKERS.map((a) => [a.id, a]));

export const EMOJI_SET = ['😀', '😍', '🥳', '😎', '🤩', '😴', '🥺', '😂', '❤️', '💖', '✨', '⭐', '🌈', '🌸', '🌻', '🍀', '🔥', '⚡', '☀️', '🌙', '☁️', '❄️', '🎉', '🎈', '🎁', '📚', '✏️', '📌', '💡', '✅', '❗', '❓', '🍓', '🍩', '☕', '🧋', '🐱', '🐶', '🐰', '🦄', '🐝', '🦋', '🌍', '🚀', '🎵', '🎨', '📷', '💌'];
