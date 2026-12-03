import type { BookThemeId, CoverDesign, CoverPattern, CoverSticker, PageSizeId, PaperType, TemplateId, NotebookKind } from '../types';

/* ---------------- Fonts ---------------- */
export interface FontDef {
  id: string;
  name: string;
  css: string;
  kind: 'sans' | 'serif' | 'hand' | 'display' | 'mono';
}

export const FONTS: FontDef[] = [
  { id: 'Nunito', name: 'Nunito', css: "'Nunito', system-ui, sans-serif", kind: 'sans' },
  { id: 'Inter', name: 'Inter', css: "'Inter', system-ui, sans-serif", kind: 'sans' },
  { id: 'Fredoka', name: 'Fredoka', css: "'Fredoka', system-ui, sans-serif", kind: 'display' },
  { id: 'Lora', name: 'Lora', css: "'Lora', Georgia, serif", kind: 'serif' },
  { id: 'Merriweather', name: 'Merriweather', css: "'Merriweather', Georgia, serif", kind: 'serif' },
  { id: 'EB Garamond', name: 'EB Garamond', css: "'EB Garamond', Georgia, serif", kind: 'serif' },
  { id: 'Playfair Display', name: 'Playfair', css: "'Playfair Display', Georgia, serif", kind: 'display' },
  { id: 'Cinzel', name: 'Cinzel', css: "'Cinzel', Georgia, serif", kind: 'display' },
  { id: 'Special Elite', name: 'Typewriter', css: "'Special Elite', 'Courier New', monospace", kind: 'mono' },
  { id: 'Caveat', name: 'Caveat', css: "'Caveat', cursive", kind: 'hand' },
  { id: 'Patrick Hand', name: 'Patrick Hand', css: "'Patrick Hand', cursive", kind: 'hand' },
  { id: 'JetBrains Mono', name: 'Mono', css: "'JetBrains Mono', monospace", kind: 'mono' },
];

export const FONT_MAP: Record<string, FontDef> = Object.fromEntries(FONTS.map((f) => [f.id, f]));
export const fontCss = (id?: string) => (id && FONT_MAP[id]?.css) || FONT_MAP.Nunito.css;

/* ---------------- Covers ---------------- */
export const COVER_COLORS: [string, string][] = [
  ['#FF7A59', '#FF4D6D'],
  ['#FFC94D', '#FF8A3D'],
  ['#C5F04A', '#7CC41E'],
  ['#6FA0FF', '#3B63E0'],
  ['#B6A4FF', '#7B61F5'],
  ['#FF9EC4', '#F25E9C'],
  ['#5FE0B6', '#1FA585'],
  ['#2A2F5A', '#14172F'],
  ['#8B2E3C', '#561522'],
  ['#2F5D50', '#183A30'],
  ['#E8D3AE', '#C49A61'],
  ['#FFFFFF', '#E9E4DA'],
];

export const COVER_PATTERNS: { id: CoverPattern; name: string }[] = [
  { id: 'none', name: 'Smooth' },
  { id: 'dots', name: 'Dots' },
  { id: 'stripes', name: 'Stripes' },
  { id: 'grid', name: 'Grid' },
  { id: 'waves', name: 'Waves' },
  { id: 'stars', name: 'Stars' },
  { id: 'floral', name: 'Floral' },
  { id: 'confetti', name: 'Confetti' },
  { id: 'linen', name: 'Linen' },
  { id: 'leather', name: 'Leather' },
];

export const COVER_STICKERS: { id: CoverSticker; name: string }[] = [
  { id: 'mascot', name: 'Pip' },
  { id: 'none', name: 'None' },
  { id: 'star', name: 'Star' },
  { id: 'heart', name: 'Heart' },
  { id: 'flower', name: 'Flower' },
  { id: 'moon', name: 'Moon' },
  { id: 'sun', name: 'Sun' },
  { id: 'leaf', name: 'Leaf' },
  { id: 'sparkle', name: 'Sparkle' },
  { id: 'crown', name: 'Crown' },
];

export function makeCover(i = 0, partial: Partial<CoverDesign> = {}): CoverDesign {
  const [c1, c2] = COVER_COLORS[i % COVER_COLORS.length];
  return {
    color: c1,
    color2: c2,
    pattern: 'none',
    sticker: 'mascot',
    textColor: readableOn(c1),
    font: 'Fredoka',
    ...partial,
  };
}

export function readableOn(hex: string): string {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? '#1D2140' : '#FFFFFF';
}

/* ---------------- Book themes ---------------- */
export interface BookTheme {
  id: BookThemeId;
  name: string;
  blurb: string;
  font: string;
  headingFont: string;
  paper: PaperType;
  ornament: string;
  dropCap: boolean;
  cover: Partial<CoverDesign> & { color: string; color2: string };
  accent: string;
  fontSize: number;
  /** chapter opening design */
  chapterStyle?: 'ornament' | 'numeral' | 'drop' | 'banner' | 'script';
  /** running heads: book title on left pages, chapter on right pages */
  header?: 'split' | 'chapter' | 'none';
  footer?: 'center' | 'outer' | 'ornament';
  /** subtle paper fibre texture on pages */
  texture?: boolean;
}

export const BOOK_THEMES: BookTheme[] = [
  { id: 'classic', name: 'Classic Novel', blurb: 'Garamond, cream pages, drop caps', font: 'EB Garamond', headingFont: 'EB Garamond', paper: 'cream', ornament: '❦', dropCap: true, accent: '#8B2E3C', fontSize: 19, chapterStyle: 'ornament', header: 'split', footer: 'outer', texture: true, cover: { color: '#8B2E3C', color2: '#561522', pattern: 'leather', sticker: 'none', font: 'EB Garamond', textColor: '#F6E7C8' } },
  { id: 'modern', name: 'Modern Book', blurb: 'Clean sans, crisp white pages', font: 'Inter', headingFont: 'Inter', paper: 'plain', ornament: '—', dropCap: false, accent: '#3B63E0', fontSize: 17, chapterStyle: 'numeral', header: 'chapter', footer: 'outer', cover: { color: '#6FA0FF', color2: '#3B63E0', pattern: 'none', sticker: 'none', font: 'Inter', textColor: '#FFFFFF' } },
  { id: 'fantasy', name: 'Fantasy Book', blurb: 'Cinzel titles, parchment, stars', font: 'Lora', headingFont: 'Cinzel', paper: 'vintage', ornament: '✦', dropCap: true, accent: '#7B61F5', fontSize: 18, chapterStyle: 'banner', header: 'split', footer: 'ornament', texture: true, cover: { color: '#3A2A7A', color2: '#140F30', pattern: 'stars', sticker: 'moon', font: 'Cinzel', textColor: '#F2D98B' } },
  { id: 'minimal', name: 'Minimal Book', blurb: 'Airy margins, quiet type', font: 'Lora', headingFont: 'Inter', paper: 'minimal', ornament: '·', dropCap: false, accent: '#2A2A2A', fontSize: 17, chapterStyle: 'drop', header: 'none', footer: 'center', cover: { color: '#FFFFFF', color2: '#E9E4DA', pattern: 'none', sticker: 'none', font: 'Inter', textColor: '#1D2140' } },
  { id: 'vintage', name: 'Vintage Book', blurb: 'Typewriter text on aged paper', font: 'Special Elite', headingFont: 'Playfair Display', paper: 'vintage', ornament: '✧', dropCap: false, accent: '#8A5A2B', fontSize: 16, chapterStyle: 'ornament', header: 'chapter', footer: 'ornament', texture: true, cover: { color: '#E8D3AE', color2: '#C49A61', pattern: 'linen', sticker: 'none', font: 'Playfair Display', textColor: '#3D2B1A' } },
  { id: 'journal', name: 'Personal Journal', blurb: 'Handwritten feel, lined pages', font: 'Patrick Hand', headingFont: 'Caveat', paper: 'lined', ornament: '♡', dropCap: false, accent: '#FF6B4A', fontSize: 20, chapterStyle: 'script', header: 'none', footer: 'center', cover: { color: '#FF9EC4', color2: '#F25E9C', pattern: 'floral', sticker: 'heart', font: 'Caveat', textColor: '#FFFFFF' } },
  { id: 'mystery', name: 'Mystery Noir', blurb: 'Sharp serif, smoky pages, numbered chapters', font: 'Merriweather', headingFont: 'Playfair Display', paper: 'plain', ornament: '◆', dropCap: true, accent: '#B91C1C', fontSize: 17, chapterStyle: 'numeral', header: 'split', footer: 'outer', texture: true, cover: { color: '#1F2433', color2: '#0B0D14', pattern: 'none', sticker: 'none', font: 'Playfair Display', textColor: '#F3EDE2' } },
  { id: 'adventure', name: 'Adventure Map', blurb: 'Bold headings, parchment, banner chapters', font: 'Lora', headingFont: 'Cinzel', paper: 'vintage', ornament: '✶', dropCap: true, accent: '#B45309', fontSize: 18, chapterStyle: 'banner', header: 'split', footer: 'ornament', texture: true, cover: { color: '#2F5D50', color2: '#183A30', pattern: 'none', sticker: 'none', font: 'Cinzel', textColor: '#F2D98B' } },
  { id: 'romance', name: 'Romance', blurb: 'Elegant italics, blush pages, script chapters', font: 'EB Garamond', headingFont: 'Playfair Display', paper: 'cream', ornament: '♡', dropCap: false, accent: '#BE185D', fontSize: 19, chapterStyle: 'script', header: 'chapter', footer: 'center', texture: true, cover: { color: '#F9C5D5', color2: '#E07A9B', pattern: 'none', sticker: 'none', font: 'Playfair Display', textColor: '#5B1530' } },
  { id: 'academic', name: 'Academic', blurb: 'Clear sans headings, numbered sections', font: 'Merriweather', headingFont: 'Inter', paper: 'plain', ornament: '§', dropCap: false, accent: '#1D4ED8', fontSize: 16, chapterStyle: 'drop', header: 'split', footer: 'outer', cover: { color: '#E8EEF8', color2: '#C9D6EC', pattern: 'grid', sticker: 'none', font: 'Inter', textColor: '#14213D' } },
  { id: 'children', name: "Children's Storybook", blurb: 'Big friendly type, pastel pages', font: 'Fredoka', headingFont: 'Fredoka', paper: 'cream', ornament: '★', dropCap: false, accent: '#FF8A3D', fontSize: 24, chapterStyle: 'banner', header: 'none', footer: 'center', cover: { color: '#C5F04A', color2: '#7CC41E', pattern: 'confetti', sticker: 'mascot', font: 'Fredoka', textColor: '#1D2140' } },
];

export const BOOK_THEME_MAP = Object.fromEntries(BOOK_THEMES.map((t) => [t.id, t])) as Record<BookThemeId, BookTheme>;

/* ---------------- Templates ---------------- */
export interface TemplateDef {
  id: TemplateId;
  name: string;
  blurb: string;
  kind: NotebookKind;
  paper: PaperType;
  coverIndex: number;
  sticker: CoverSticker;
  pattern: CoverPattern;
  pageSize: PageSizeId;
  pages: number;
  font: string;
  theme?: BookThemeId;
  startInDraw?: boolean;
}

export const TEMPLATES: TemplateDef[] = [
  { id: 'blank', name: 'Blank Notebook', blurb: 'A clean page for anything', kind: 'notebook', paper: 'plain', coverIndex: 3, sticker: 'mascot', pattern: 'none', pageSize: 'a4', pages: 3, font: 'Nunito' },
  { id: 'lined', name: 'Lined Notebook', blurb: 'Classic ruled lines for notes', kind: 'notebook', paper: 'lined', coverIndex: 1, sticker: 'mascot', pattern: 'dots', pageSize: 'a4', pages: 3, font: 'Nunito' },
  { id: 'grid', name: 'Grid Notebook', blurb: 'Squares for math & diagrams', kind: 'notebook', paper: 'grid', coverIndex: 2, sticker: 'star', pattern: 'grid', pageSize: 'a4', pages: 3, font: 'Inter' },
  { id: 'dotted', name: 'Dotted Notebook', blurb: 'Dot grid for planning', kind: 'notebook', paper: 'dotted', coverIndex: 4, sticker: 'sparkle', pattern: 'dots', pageSize: 'a5', pages: 3, font: 'Nunito' },
  { id: 'journal', name: 'Journal', blurb: 'Daily thoughts & gratitude', kind: 'notebook', paper: 'aesthetic', coverIndex: 5, sticker: 'heart', pattern: 'floral', pageSize: 'a5', pages: 3, font: 'Patrick Hand' },
  { id: 'sketchbook', name: 'Sketchbook', blurb: 'Kraft cover, drawing first', kind: 'notebook', paper: 'cream', coverIndex: 10, sticker: 'flower', pattern: 'linen', pageSize: 'square', pages: 3, font: 'Caveat', startInDraw: true },
  { id: 'storybook', name: 'Story Book', blurb: 'Write & read a real book', kind: 'book', paper: 'cream', coverIndex: 8, sticker: 'none', pattern: 'leather', pageSize: 'a5', pages: 6, font: 'EB Garamond', theme: 'classic' },
  { id: 'custombook', name: 'Custom Book', blurb: 'Design every detail', kind: 'book', paper: 'plain', coverIndex: 3, sticker: 'none', pattern: 'none', pageSize: 'a5', pages: 4, font: 'Inter', theme: 'modern' },
];

export const TEMPLATE_MAP = Object.fromEntries(TEMPLATES.map((t) => [t.id, t])) as Record<TemplateId, TemplateDef>;

export const WRITING_PROMPTS = [
  'Three small things that made me smile today',
  'A letter to myself one year from now',
  'The place I feel most like myself',
  'What I want to learn this month',
  'A story that begins with a lost key',
  'My perfect slow Sunday',
  'Something I changed my mind about',
  'Describe a color without naming it',
];

export const SWATCHES = ['#1D2140', '#4A4F6E', '#FF6B4A', '#FF9A3D', '#FFC93C', '#8DBA0F', '#1FA585', '#4C7DF0', '#7B61F5', '#F25E9C', '#8B2E3C', '#FFFFFF'];
export const HIGHLIGHTS = ['#FFF08A', '#C9F27A', '#A8E6FF', '#FFC6D9', '#FFD3A8', '#D9CCFF'];
