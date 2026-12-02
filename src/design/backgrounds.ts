export type BgCategory = 'solid' | 'pastel' | 'pattern' | 'floral' | 'vintage' | 'abstract' | 'cute' | 'dark';

export interface BackgroundPreset {
  id: string;
  name: string;
  category: BgCategory;
  /** CSS background shorthand-safe parts */
  color: string;
  image?: string;
  size?: string;
  dark?: boolean;
}

export const BG_CATEGORIES: { id: BgCategory; name: string }[] = [
  { id: 'solid', name: 'Solid Colors' },
  { id: 'pastel', name: 'Pastel Gradients' },
  { id: 'pattern', name: 'Minimal Patterns' },
  { id: 'floral', name: 'Floral Patterns' },
  { id: 'vintage', name: 'Vintage Textures' },
  { id: 'abstract', name: 'Abstract Designs' },
  { id: 'cute', name: 'Cute Illustrations' },
  { id: 'dark', name: 'Dark Backgrounds' },
];

const svg = (s: string) => `url("data:image/svg+xml;utf8,${encodeURIComponent(s)}")`;

const flower = (c: string, center: string) =>
  `<g><circle cx="0" cy="-6" r="5" fill="${c}"/><circle cx="6" cy="0" r="5" fill="${c}"/><circle cx="0" cy="6" r="5" fill="${c}"/><circle cx="-6" cy="0" r="5" fill="${c}"/><circle r="3.5" fill="${center}"/></g>`;

const SOLIDS: [string, string][] = [
  ['White', '#FFFFFF'],
  ['Ivory', '#FFF8EC'],
  ['Butter', '#FFF1B8'],
  ['Peach', '#FFE0CC'],
  ['Blush', '#FFDCE3'],
  ['Lilac', '#E9E2FF'],
  ['Sky', '#DDEBFF'],
  ['Mint', '#D9F5E8'],
  ['Lime', '#ECF8C6'],
  ['Sand', '#EFE3CF'],
  ['Stone', '#E6E6E1'],
  ['Coral', '#FFC4B5'],
];

export const BACKGROUNDS: BackgroundPreset[] = [
  ...SOLIDS.map(([name, color]) => ({ id: `solid-${name.toLowerCase()}`, name, category: 'solid' as const, color })),

  { id: 'grad-sunrise', name: 'Sunrise', category: 'pastel', color: '#FFE7D6', image: 'linear-gradient(160deg,#FFF1D6 0%,#FFD6CF 55%,#F7D1F0 100%)' },
  { id: 'grad-lagoon', name: 'Lagoon', category: 'pastel', color: '#DDF2FF', image: 'linear-gradient(160deg,#E0F4FF 0%,#D9E4FF 50%,#E7DDFF 100%)' },
  { id: 'grad-meadow', name: 'Meadow', category: 'pastel', color: '#EAF8D8', image: 'linear-gradient(170deg,#F4FCE3 0%,#DDF5E7 60%,#D6F0F7 100%)' },
  { id: 'grad-candy', name: 'Candy', category: 'pastel', color: '#FFE3EF', image: 'linear-gradient(150deg,#FFE9F3 0%,#FFF3D9 100%)' },
  { id: 'grad-lavender', name: 'Lavender Haze', category: 'pastel', color: '#EEE7FF', image: 'linear-gradient(180deg,#F5F0FF 0%,#E6EDFF 100%)' },
  { id: 'grad-peach', name: 'Peach Fizz', category: 'pastel', color: '#FFEBDD', image: 'linear-gradient(200deg,#FFF6E9 0%,#FFDFD0 100%)' },
  { id: 'grad-aurora', name: 'Aurora', category: 'pastel', color: '#E6F7F2', image: 'radial-gradient(120% 80% at 0% 0%,#E2FFF4 0%,transparent 60%),radial-gradient(120% 80% at 100% 100%,#EDE3FF 0%,transparent 60%),linear-gradient(#F6FBFF,#F6FBFF)' },
  { id: 'grad-lemon', name: 'Lemonade', category: 'pastel', color: '#FFFBD6', image: 'linear-gradient(170deg,#FFFDE6 0%,#F1F9CF 100%)' },

  { id: 'pat-polka', name: 'Polka', category: 'pattern', color: '#FFFDF7', image: 'radial-gradient(#F3D3C4 2.2px, transparent 2.6px)', size: '28px 28px' },
  { id: 'pat-stripes', name: 'Soft Stripes', category: 'pattern', color: '#FFFFFF', image: 'repeating-linear-gradient(90deg,#F3F6FF 0 22px,#FFFFFF 22px 44px)' },
  { id: 'pat-checks', name: 'Gingham', category: 'pattern', color: '#FFFFFF', image: 'linear-gradient(90deg,rgba(255,170,150,.18) 50%,transparent 50%),linear-gradient(rgba(255,170,150,.18) 50%,transparent 50%)', size: '36px 36px' },
  { id: 'pat-diagonal', name: 'Diagonal', category: 'pattern', color: '#FCFCFF', image: 'repeating-linear-gradient(45deg,#EEF1FB 0 2px,transparent 2px 18px)' },
  { id: 'pat-waves', name: 'Waves', category: 'pattern', color: '#F7FBFF', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="60" height="24"><path d="M0 12 Q15 2 30 12 T60 12" fill="none" stroke="#D6E5FA" stroke-width="2"/></svg>`), size: '60px 24px' },
  { id: 'pat-triangles', name: 'Triangles', category: 'pattern', color: '#FFFDF8', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><path d="M24 14 L32 28 L16 28 Z" fill="none" stroke="#EAD9C6" stroke-width="1.6" stroke-linejoin="round"/></svg>`), size: '48px 48px' },

  { id: 'flo-daisy', name: 'Daisy', category: 'floral', color: '#FFFDF5', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90"><g transform="translate(22 24)" opacity=".55">${flower('#FFFFFF', '#FFD166')}</g><g transform="translate(22 24)" opacity=".9"><circle cx="0" cy="-6" r="5" fill="none" stroke="#F2D9A0"/><circle cx="6" cy="0" r="5" fill="none" stroke="#F2D9A0"/><circle cx="0" cy="6" r="5" fill="none" stroke="#F2D9A0"/><circle cx="-6" cy="0" r="5" fill="none" stroke="#F2D9A0"/><circle r="3" fill="#FFD166"/></g><g transform="translate(68 66) scale(.8)">${flower('#FFD9E2', '#FFB3C4')}</g></svg>`), size: '90px 90px' },
  { id: 'flo-roses', name: 'Rose Garden', category: 'floral', color: '#FFF3F5', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><g transform="translate(26 28)">${flower('#FFC6D3', '#FF8FAB')}</g><g transform="translate(76 78) scale(.7)">${flower('#FFD9C7', '#FFA987')}</g><path d="M60 30 q8 -10 16 0 q-8 10 -16 0z" fill="#BFE3B4"/><path d="M14 74 q8 -10 16 0 q-8 10 -16 0z" fill="#BFE3B4"/></svg>`), size: '100px 100px' },
  { id: 'flo-meadow', name: 'Wild Meadow', category: 'floral', color: '#F7FBEF', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="110" height="110"><g transform="translate(24 30) scale(.8)">${flower('#D7C8FF', '#FFE08A')}</g><g transform="translate(80 40) scale(.6)">${flower('#BFE0FF', '#FFE08A')}</g><g transform="translate(56 88) scale(.7)">${flower('#FFCFE0', '#FFE08A')}</g></svg>`), size: '110px 110px' },
  { id: 'flo-leaves', name: 'Leaves', category: 'floral', color: '#F4FAF1', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="M20 30 q14 -20 28 0 q-14 20 -28 0z" fill="#CFE9C4"/><path d="M50 66 q10 -14 20 0 q-10 14 -20 0z" fill="#DCEFD3"/><path d="M20 30 L48 30" stroke="#B5D9A7" stroke-width="1"/></svg>`), size: '80px 80px' },

  { id: 'vin-parchment', name: 'Parchment', category: 'vintage', color: '#F3E4C4', image: 'radial-gradient(ellipse at 20% 10%,rgba(255,255,255,.45),transparent 55%),radial-gradient(ellipse at 90% 90%,rgba(166,120,60,.22),transparent 55%),radial-gradient(ellipse at 10% 90%,rgba(166,120,60,.16),transparent 50%)' },
  { id: 'vin-kraft', name: 'Kraft', category: 'vintage', color: '#D9BC8C', image: 'radial-gradient(rgba(120,80,30,.10) 1px,transparent 1.4px),radial-gradient(rgba(255,255,255,.12) 1px,transparent 1.4px)', size: '7px 7px, 11px 11px' },
  { id: 'vin-linen', name: 'Linen', category: 'vintage', color: '#F1EADD', image: 'repeating-linear-gradient(0deg,rgba(140,120,90,.06) 0 1px,transparent 1px 4px),repeating-linear-gradient(90deg,rgba(140,120,90,.06) 0 1px,transparent 1px 4px)' },
  { id: 'vin-aged', name: 'Aged Letter', category: 'vintage', color: '#EAD7B0', image: 'radial-gradient(circle at 50% 50%,rgba(255,250,235,.6),transparent 70%),radial-gradient(circle at 0 0,rgba(120,80,30,.25),transparent 35%),radial-gradient(circle at 100% 0,rgba(120,80,30,.2),transparent 35%),radial-gradient(circle at 100% 100%,rgba(120,80,30,.25),transparent 35%),radial-gradient(circle at 0 100%,rgba(120,80,30,.2),transparent 35%)' },

  { id: 'abs-blobs', name: 'Soft Blobs', category: 'abstract', color: '#FFFBF5', image: 'radial-gradient(circle at 12% 18%,rgba(255,170,140,.35) 0 90px,transparent 91px),radial-gradient(circle at 88% 30%,rgba(140,180,255,.3) 0 70px,transparent 71px),radial-gradient(circle at 70% 88%,rgba(181,230,29,.25) 0 110px,transparent 111px)' },
  { id: 'abs-arcs', name: 'Arcs', category: 'abstract', color: '#FFF9F1', image: 'radial-gradient(circle at 100% 0,transparent 0 120px,rgba(255,154,61,.25) 121px 150px,transparent 151px),radial-gradient(circle at 0 100%,transparent 0 160px,rgba(76,125,240,.18) 161px 196px,transparent 197px)' },
  { id: 'abs-mesh', name: 'Mesh Glow', category: 'abstract', color: '#F7F4FF', image: 'radial-gradient(60% 50% at 20% 20%,rgba(169,155,255,.35),transparent),radial-gradient(60% 50% at 80% 70%,rgba(255,143,177,.3),transparent),radial-gradient(50% 40% at 40% 90%,rgba(95,211,168,.25),transparent)' },
  { id: 'abs-terrazzo', name: 'Terrazzo', category: 'abstract', color: '#FBF8F3', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><path d="M14 20 l10 -4 l4 9 l-9 3z" fill="#FFC9B5"/><path d="M70 14 l12 2 l-3 9 l-10 -2z" fill="#C9D8FF"/><path d="M40 60 l8 -6 l6 8 l-8 5z" fill="#DDEFA9"/><path d="M96 74 l10 3 l-5 9 l-8 -4z" fill="#FFD98A"/><path d="M18 96 l9 -2 l2 9 l-9 1z" fill="#E3D6FF"/></svg>`), size: '120px 120px' },

  { id: 'cute-stars', name: 'Starry', category: 'cute', color: '#FFFDF4', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70"><path d="M18 8 l3 7 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1z" fill="#FFE08A"/><path d="M52 44 l2 4 l4 .5 l-3 3 l.7 4 l-3.7 -2 l-3.7 2 l.7 -4 l-3 -3 l4 -.5z" fill="#FFC4D6"/></svg>`), size: '70px 70px' },
  { id: 'cute-hearts', name: 'Hearts', category: 'cute', color: '#FFF6F8', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path transform="translate(10 10) scale(.7)" d="M12 21s-8.5-5.3-10.6-10.1C-.2 6.6 2.6 2 7 2c2.3 0 3.9 1.3 5 3 1.1-1.7 2.7-3 5-3 4.4 0 7.2 4.6 5.6 8.9C20.5 15.7 12 21 12 21z" fill="#FFB8C8"/><path transform="translate(40 38) scale(.5)" d="M12 21s-8.5-5.3-10.6-10.1C-.2 6.6 2.6 2 7 2c2.3 0 3.9 1.3 5 3 1.1-1.7 2.7-3 5-3 4.4 0 7.2 4.6 5.6 8.9C20.5 15.7 12 21 12 21z" fill="#FFD6A5"/></svg>`), size: '64px 64px' },
  { id: 'cute-clouds', name: 'Clouds', category: 'cute', color: '#EEF5FF', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="90"><g fill="#FFFFFF"><circle cx="30" cy="30" r="12"/><circle cx="44" cy="26" r="15"/><circle cx="58" cy="32" r="11"/><rect x="28" y="30" width="34" height="13" rx="6"/></g><g fill="#FFFFFF" opacity=".8"><circle cx="90" cy="70" r="8"/><circle cx="100" cy="66" r="10"/><circle cx="110" cy="71" r="7"/></g></svg>`), size: '120px 90px' },
  { id: 'cute-faces', name: 'Little Faces', category: 'cute', color: '#FFFBEA', image: svg(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><circle cx="24" cy="24" r="12" fill="#D9F2A4"/><circle cx="20" cy="22" r="1.8" fill="#1D2140"/><circle cx="28" cy="22" r="1.8" fill="#1D2140"/><path d="M20 27 q4 3 8 0" stroke="#1D2140" stroke-width="1.4" fill="none" stroke-linecap="round"/><circle cx="60" cy="60" r="10" fill="#FFD0C2"/><circle cx="57" cy="58" r="1.6" fill="#1D2140"/><circle cx="63" cy="58" r="1.6" fill="#1D2140"/><path d="M57 63 q3 2.5 6 0" stroke="#1D2140" stroke-width="1.3" fill="none" stroke-linecap="round"/></svg>`), size: '80px 80px' },

  { id: 'dark-night', name: 'Midnight', category: 'dark', color: '#171A2E', dark: true },
  { id: 'dark-ink', name: 'Ink Blue', category: 'dark', color: '#14223F', dark: true, image: 'linear-gradient(170deg,#1B2C52 0%,#121A33 100%)' },
  { id: 'dark-forest', name: 'Forest', category: 'dark', color: '#14261F', dark: true, image: 'linear-gradient(170deg,#1C3A2E 0%,#0F1E18 100%)' },
  { id: 'dark-galaxy', name: 'Galaxy', category: 'dark', color: '#1A1530', dark: true, image: 'radial-gradient(rgba(255,255,255,.5) 1px,transparent 1.5px),radial-gradient(rgba(255,255,255,.25) 1px,transparent 1.5px),linear-gradient(160deg,#2A1E4D,#120F24)', size: '90px 90px, 37px 37px, 100% 100%' },
];

export const BG_MAP: Record<string, BackgroundPreset> = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b]));
