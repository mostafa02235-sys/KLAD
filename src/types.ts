export type ID = string;

export type NotebookKind = 'notebook' | 'book';

export type TemplateId =
  | 'blank'
  | 'lined'
  | 'grid'
  | 'dotted'
  | 'journal'
  | 'sketchbook'
  | 'storybook'
  | 'custombook';

export type PaperType =
  | 'plain'
  | 'cream'
  | 'lined'
  | 'wide'
  | 'college'
  | 'grid'
  | 'smallgrid'
  | 'dotted'
  | 'bullet'
  | 'music'
  | 'cornell'
  | 'vintage'
  | 'aesthetic'
  | 'minimal'
  | 'dark';

export type PageSizeId = 'a4' | 'a5' | 'letter' | 'square' | 'phone';

export type BookThemeId = 'classic' | 'modern' | 'fantasy' | 'minimal' | 'vintage' | 'journal' | 'children';

export interface BackgroundRef {
  /** 'none' means use the paper's own base colour */
  kind: 'none' | 'solid' | 'preset' | 'image';
  /** solid colour hex, or preset id */
  value?: string;
  assetId?: ID;
}

export interface PaperSettings {
  type: PaperType;
  background: BackgroundRef;
}

export type CoverPattern = 'none' | 'dots' | 'stripes' | 'grid' | 'waves' | 'stars' | 'floral' | 'linen' | 'leather' | 'confetti';
export type CoverSticker = 'mascot' | 'none' | 'star' | 'heart' | 'flower' | 'moon' | 'sun' | 'leaf' | 'sparkle' | 'crown';

export interface CoverDesign {
  color: string;
  color2: string;
  pattern: CoverPattern;
  sticker: CoverSticker;
  imageAssetId?: ID;
  textColor: string;
  font: string;
}

export interface Notebook {
  id: ID;
  kind: NotebookKind;
  template: TemplateId;
  title: string;
  author?: string;
  description?: string;
  cover: CoverDesign;
  paper: PaperSettings;
  pageSize: PageSizeId;
  /** body font for pages */
  font: string;
  theme?: BookThemeId;
  folderId: ID | null;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  trashedAt: number | null;
  createdAt: number;
  updatedAt: number;
  openedAt: number;
  pageCount: number;
  lastPageId?: ID;
}

export type PenStyle = 'ballpoint' | 'fountain' | 'marker' | 'pencil' | 'brush' | 'highlighter';
export type ShapeKind = 'line' | 'arrow' | 'rect' | 'ellipse' | 'triangle';

export interface InkStroke {
  id: ID;
  type: 'stroke';
  pen: PenStyle;
  color: string;
  size: number;
  /** [x, y, pressure] in page coordinates */
  points: [number, number, number][];
}

export interface InkShape {
  id: ID;
  type: 'shape';
  shape: ShapeKind;
  color: string;
  size: number;
  fill?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PlacedImage {
  id: ID;
  type: 'image';
  assetId: ID;
  x: number;
  y: number;
  w: number;
  h: number;
}

export type InkItem = InkStroke | InkShape;

export interface Page {
  id: ID;
  notebookId: ID;
  order: number;
  chapterId?: ID | null;
  /** rich text HTML */
  html: string;
  /** plain text for search */
  text: string;
  ink: InkItem[];
  images: PlacedImage[];
  /** per-page paper override */
  paper?: PaperSettings | null;
  bookmarked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Chapter {
  id: ID;
  notebookId: ID;
  title: string;
  order: number;
}

export interface Folder {
  id: ID;
  name: string;
  parentId: ID | null;
  color: string;
  createdAt: number;
}

export interface Asset {
  id: ID;
  blob: Blob;
  mime: string;
  createdAt: number;
  /** what the asset is used for — helps storage management */
  usage: 'cover' | 'background' | 'image' | 'avatar';
}

export interface KV {
  key: string;
  value: unknown;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type Lang = 'en' | 'ar';

export interface Profile {
  name: string;
  avatarColor: string;
  avatarMood: 'happy' | 'wink' | 'wow' | 'love';
  email?: string;
  passwordHash?: string;
  salt?: string;
  signedIn: boolean;
}

export interface Settings {
  onboarded: boolean;
  theme: ThemeMode;
  lang: Lang;
  defaultPaper: PaperType;
  defaultFont: string;
  defaultPageSize: PageSizeId;
  libraryView: 'grid' | 'list';
  librarySort: 'edited' | 'opened' | 'created' | 'title';
  exportQuality: 1 | 2 | 3;
  exportIncludeBackground: boolean;
  haptics: boolean;
  appLock: boolean;
  autoFlow: boolean;
  penOnly: boolean;
}
