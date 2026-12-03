import type { BookCategory, BookThemeId, CoverDesign } from '../types';

export interface CoverTemplate {
  id: string;
  name: string;
  cover: Partial<CoverDesign> & { color: string; color2: string; textColor: string; font: string };
  sampleTitle: string;
}

export interface CategoryDef {
  id: BookCategory;
  name: string;
  blurb: string;
  theme: BookThemeId;
  swatch: [string, string];
  templates: CoverTemplate[];
}

const base = { pattern: 'none' as const, sticker: 'none' as const };

export const BOOK_CATEGORIES: CategoryDef[] = [
  {
    id: 'classic',
    name: 'Classic Literature',
    blurb: 'Leather, gilt frames and timeless serif type',
    theme: 'classic',
    swatch: ['#8B2E3C', '#561522'],
    templates: [
      { id: 'classic-gilt', name: 'Gilt Leather', sampleTitle: 'The Silent Garden', cover: { ...base, color: '#8B2E3C', color2: '#561522', pattern: 'leather', textColor: '#F2D98B', font: 'EB Garamond', layout: 'classic', border: 'ornate', ornament: 'flourish', illustration: 'key', spineStyle: 'gilded', accent: '#F2D98B', gradient: 'radial' } },
      { id: 'classic-cloth', name: 'Cloth Bound', sampleTitle: 'Letters of Autumn', cover: { ...base, color: '#1F3A5F', color2: '#13253D', pattern: 'linen', textColor: '#F6E7C8', font: 'Playfair Display', layout: 'frame', border: 'double', ornament: 'laurel', illustration: 'none', spineStyle: 'bands', accent: '#E8C77A' } },
    ],
  },
  {
    id: 'modern',
    name: 'Modern Fiction',
    blurb: 'Bold type, color blocks and clean layouts',
    theme: 'modern',
    swatch: ['#FF7A59', '#FF4D6D'],
    templates: [
      { id: 'modern-block', name: 'Color Block', sampleTitle: 'Neon Summer', cover: { ...base, color: '#FF7A59', color2: '#FF4D6D', textColor: '#FFFFFF', font: 'Inter', layout: 'bottom', textAlign: 'left', titleScale: 1.35, illustration: 'balloon', accent: '#FFE066', spineStyle: 'stripe', gradient: 'linear', gradientAngle: 200 } },
      { id: 'modern-band', name: 'Band', sampleTitle: 'Small Hours', cover: { ...base, color: '#F5F1E8', color2: '#E8E2D4', textColor: '#1D2140', font: 'Inter', layout: 'band', accent: '#4C7DF0', illustration: 'none', ornament: 'none', spineStyle: 'stripe', titleScale: 1.15 } },
    ],
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    blurb: 'Night skies, castles and glowing gold',
    theme: 'fantasy',
    swatch: ['#3A2A7A', '#140F30'],
    templates: [
      { id: 'fantasy-realm', name: 'Moonlit Realm', sampleTitle: 'The Moon Key', cover: { ...base, color: '#3A2A7A', color2: '#140F30', pattern: 'stars', textColor: '#F2D98B', font: 'Cinzel', layout: 'top', illustration: 'castle', ornament: 'stars', border: 'corners', accent: '#F2D98B', spineStyle: 'gilded', gradient: 'radial' } },
      { id: 'fantasy-forest', name: 'Enchanted Forest', sampleTitle: 'Whisperwood', cover: { ...base, color: '#14463C', color2: '#0A231E', textColor: '#E9F5D0', font: 'Cinzel', layout: 'bottom', illustration: 'moonforest', ornament: 'leaves', accent: '#C5F04A', spineStyle: 'bands', gradient: 'linear', gradientAngle: 180 } },
    ],
  },
  {
    id: 'mystery',
    name: 'Mystery',
    blurb: 'Noir shadows and a single red clue',
    theme: 'mystery',
    swatch: ['#1F2433', '#0B0D14'],
    templates: [
      { id: 'mystery-noir', name: 'Noir', sampleTitle: 'The Last Witness', cover: { ...base, color: '#1F2433', color2: '#0B0D14', textColor: '#F3EDE2', font: 'Playfair Display', layout: 'centered', illustration: 'magnifier', ornament: 'diamond', accent: '#DC2626', spineStyle: 'stripe', gradient: 'radial', titleScale: 1.1 } },
      { id: 'mystery-file', name: 'Case File', sampleTitle: 'Room 213', cover: { ...base, color: '#D9C7A3', color2: '#BFA675', pattern: 'linen', textColor: '#2B1D12', font: 'Special Elite', layout: 'frame', border: 'thin', illustration: 'key', ornament: 'rule', accent: '#B91C1C', spineStyle: 'plain' } },
    ],
  },
  {
    id: 'adventure',
    name: 'Adventure',
    blurb: 'Maps, compasses and faraway horizons',
    theme: 'adventure',
    swatch: ['#2F5D50', '#183A30'],
    templates: [
      { id: 'adv-compass', name: 'Explorer', sampleTitle: 'Beyond the Ridge', cover: { ...base, color: '#2F5D50', color2: '#183A30', textColor: '#F2D98B', font: 'Cinzel', layout: 'classic', illustration: 'compass', ornament: 'crest', border: 'inset', accent: '#F2B84B', spineStyle: 'bands' } },
      { id: 'adv-sea', name: 'High Seas', sampleTitle: 'Salt & Stars', cover: { ...base, color: '#1E6091', color2: '#0B2F4F', pattern: 'waves', textColor: '#FFFFFF', font: 'Playfair Display', layout: 'top', illustration: 'ship', ornament: 'stars', accent: '#FFC93C', spineStyle: 'stripe', gradient: 'linear', gradientAngle: 180 } },
    ],
  },
  {
    id: 'romance',
    name: 'Romance',
    blurb: 'Blush tones, roses and script elegance',
    theme: 'romance',
    swatch: ['#F9C5D5', '#E07A9B'],
    templates: [
      { id: 'rom-rose', name: 'Rose Garden', sampleTitle: 'All the Little Letters', cover: { ...base, color: '#F9C5D5', color2: '#E07A9B', textColor: '#5B1530', font: 'Playfair Display', layout: 'centered', illustration: 'rose', ornament: 'hearts', border: 'thin', accent: '#BE185D', spineStyle: 'plain', gradient: 'linear', gradientAngle: 170 } },
      { id: 'rom-dusk', name: 'Dusk', sampleTitle: 'Paris at Dusk', cover: { ...base, color: '#7C3A5B', color2: '#3E1C33', textColor: '#FBE3EC', font: 'Playfair Display', layout: 'band', accent: '#F9A8C9', ornament: 'flourish', illustration: 'none', spineStyle: 'gilded', gradient: 'radial' } },
    ],
  },
  {
    id: 'minimal',
    name: 'Minimalist',
    blurb: 'Quiet space, one line, one idea',
    theme: 'minimal',
    swatch: ['#FFFFFF', '#E9E4DA'],
    templates: [
      { id: 'min-white', name: 'Paper White', sampleTitle: 'Less', cover: { ...base, color: '#FFFFFF', color2: '#EFEBE3', textColor: '#1D2140', font: 'Inter', layout: 'bottom', textAlign: 'left', illustration: 'none', ornament: 'rule', accent: '#FF6B4A', spineStyle: 'plain', gradient: 'none' } },
      { id: 'min-ink', name: 'Ink', sampleTitle: 'Still Water', cover: { ...base, color: '#1D2140', color2: '#1D2140', textColor: '#FFFFFF', font: 'Lora', layout: 'centered', illustration: 'none', ornament: 'none', accent: '#B5E61D', spineStyle: 'plain', gradient: 'none', titleScale: 0.95 } },
    ],
  },
  {
    id: 'vintage',
    name: 'Vintage',
    blurb: 'Aged paper, typewriters and old labels',
    theme: 'vintage',
    swatch: ['#E8D3AE', '#C49A61'],
    templates: [
      { id: 'vin-label', name: 'Bookshop Label', sampleTitle: 'Recipes from Grandma', cover: { ...base, color: '#E8D3AE', color2: '#C49A61', pattern: 'linen', textColor: '#3D2B1A', font: 'Playfair Display', layout: 'frame', border: 'double', ornament: 'flourish', illustration: 'feather', accent: '#8A5A2B', spineStyle: 'bands' } },
      { id: 'vin-postcard', name: 'Postcard', sampleTitle: 'Summer of 1962', cover: { ...base, color: '#D96C4A', color2: '#A8432A', textColor: '#FFF4E0', font: 'Special Elite', layout: 'top', illustration: 'mountains', ornament: 'rule', border: 'inset', accent: '#FFD9A0', spineStyle: 'stripe' } },
    ],
  },
  {
    id: 'academic',
    name: 'Academic',
    blurb: 'Clear structure for notes, theses and textbooks',
    theme: 'academic',
    swatch: ['#E8EEF8', '#C9D6EC'],
    templates: [
      { id: 'acad-clean', name: 'Textbook', sampleTitle: 'Introduction to Physics', cover: { ...base, color: '#E8EEF8', color2: '#C9D6EC', pattern: 'grid', textColor: '#14213D', font: 'Inter', layout: 'split', textAlign: 'left', illustration: 'atom', ornament: 'none', accent: '#1D4ED8', spineStyle: 'stripe' } },
      { id: 'acad-thesis', name: 'Thesis', sampleTitle: 'On Patterns in Nature', cover: { ...base, color: '#14213D', color2: '#0B1426', textColor: '#FFFFFF', font: 'Merriweather', layout: 'classic', illustration: 'books', ornament: 'rule', border: 'thin', accent: '#FCA311', spineStyle: 'plain' } },
    ],
  },
  {
    id: 'journal',
    name: 'Personal Journal',
    blurb: 'Soft, handwritten and personal',
    theme: 'journal',
    swatch: ['#FF9EC4', '#F25E9C'],
    templates: [
      { id: 'jr-bloom', name: 'Bloom', sampleTitle: 'My Year in Pages', cover: { ...base, color: '#FF9EC4', color2: '#F25E9C', pattern: 'floral', sticker: 'heart', textColor: '#FFFFFF', font: 'Caveat', layout: 'centered', titleScale: 1.4, ornament: 'hearts', illustration: 'none', accent: '#FFE3EC', spineStyle: 'plain' } },
      { id: 'jr-kraft', name: 'Kraft Diary', sampleTitle: 'Little Moments', cover: { ...base, color: '#D9BC8C', color2: '#B8955E', pattern: 'linen', textColor: '#3D2B1A', font: 'Caveat', layout: 'frame', titleScale: 1.3, ornament: 'leaves', illustration: 'none', sticker: 'leaf', accent: '#7FB10B', spineStyle: 'bands' } },
    ],
  },
  {
    id: 'children',
    name: "Children's Books",
    blurb: 'Big friendly letters, bright colors and characters',
    theme: 'children',
    swatch: ['#C5F04A', '#7CC41E'],
    templates: [
      { id: 'kid-whale', name: 'Ocean Friends', sampleTitle: 'Wally the Whale', cover: { ...base, color: '#7FC8F8', color2: '#3D8BD9', pattern: 'waves', textColor: '#FFFFFF', font: 'Fredoka', layout: 'top', titleScale: 1.3, illustration: 'whale', accent: '#FFC93C', spineStyle: 'stripe' } },
      { id: 'kid-pip', name: 'Pip Adventure', sampleTitle: 'Pip Goes Exploring', cover: { ...base, color: '#C5F04A', color2: '#7CC41E', pattern: 'confetti', sticker: 'mascot', textColor: '#1D2140', font: 'Fredoka', layout: 'bottom', titleScale: 1.3, illustration: 'none', accent: '#FF6B4A', spineStyle: 'stripe' } },
    ],
  },
];

export const CATEGORY_MAP = Object.fromEntries(BOOK_CATEGORIES.map((c) => [c.id, c])) as Record<BookCategory, CategoryDef>;

export const BLANK_COVER: CoverTemplate['cover'] = { ...base, color: '#6FA0FF', color2: '#3B63E0', textColor: '#FFFFFF', font: 'Playfair Display', layout: 'classic', ornament: 'none', illustration: 'none', border: 'none', spineStyle: 'plain', gradient: 'linear' };

const NUM = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
export const numberWord = (n: number) => NUM[n] ?? String(n);
