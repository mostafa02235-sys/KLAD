import { useState } from 'react';
import { ImagePlus, Minus, Plus, Trash2 } from 'lucide-react';
import { CoverArt } from './CoverArt';
import { PaperSwatch, PaperLayers } from './Paper';
import { Segmented, Swatches } from './ui';
import { BACKGROUNDS, BG_CATEGORIES, type BgCategory } from '../design/backgrounds';
import { PAPERS, PAGE_SIZES } from '../design/papers';
import { BOOK_THEMES, COVER_COLORS, COVER_PATTERNS, COVER_STICKERS, FONTS, fontCss, makeCover, readableOn, BOOK_THEME_MAP } from '../design/library';
import { importImageFile, pickFile } from '../lib/assets';
import { t } from '../i18n';
import { toast } from '../store/app';
import type { BackgroundRef, BookThemeId, CoverDesign, NotebookKind, PageSizeId, PaperSettings } from '../types';

export interface Draft {
  kind: NotebookKind;
  title: string;
  author: string;
  description: string;
  cover: CoverDesign;
  paper: PaperSettings;
  pageSize: PageSizeId;
  font: string;
  theme?: BookThemeId;
}

export function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="design-section">
      <div className="section-head">
        <h3>{title}</h3>
        {right}
      </div>
      {children}
    </section>
  );
}

export function BackgroundPicker({ value, onChange, paperType }: { value: BackgroundRef; onChange: (b: BackgroundRef) => void; paperType: PaperSettings['type'] }) {
  const [cat, setCat] = useState<BgCategory | 'mine'>(value.kind === 'preset' && value.value ? (BACKGROUNDS.find((b) => b.id === value.value)?.category ?? 'solid') : 'solid');
  const upload = async () => {
    const f = await pickFile('image/*');
    if (!f) return;
    try {
      const { id } = await importImageFile(f, 'background', 2400);
      onChange({ kind: 'image', assetId: id });
      setCat('mine');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };
  return (
    <div>
      <div className="chips scroll" style={{ marginBottom: 12 }}>
        <button className={`chip ${value.kind === 'none' ? 'on' : ''}`} onClick={() => onChange({ kind: 'none' })}>
          {t('Paper default')}
        </button>
        {BG_CATEGORIES.map((c) => (
          <button key={c.id} className={`chip ${cat === c.id && value.kind !== 'none' ? 'on' : ''}`} onClick={() => setCat(c.id)}>
            {t(c.name)}
          </button>
        ))}
        <button className={`chip ${cat === 'mine' ? 'on' : ''}`} onClick={() => setCat('mine')}>
          {t('My image')}
        </button>
      </div>
      {cat === 'mine' ? (
        <div className="row">
          <button className="btn btn-soft" onClick={upload} data-testid="upload-bg">
            <ImagePlus size={18} /> {t('Upload background')}
          </button>
          {value.kind === 'image' && (
            <button className="btn btn-ghost" onClick={() => onChange({ kind: 'none' })}>
              <Trash2 size={18} /> {t('Remove')}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="bg-grid">
            {BACKGROUNDS.filter((b) => b.category === cat).map((b) => (
              <button
                key={b.id}
                className={`bg-tile ${value.kind === 'preset' && value.value === b.id ? 'on' : ''}`}
                onClick={() => onChange({ kind: 'preset', value: b.id })}
                title={b.name}
                data-testid={`bg-${b.id}`}
              >
                <span className="bg-tile-inner">
                  <span style={{ position: 'absolute', inset: 0, width: 300, height: 400, transform: 'scale(.24)', transformOrigin: '0 0' }}>
                    <PaperLayers paper={{ type: paperType, background: { kind: 'preset', value: b.id } }} w={300} h={400} />
                  </span>
                </span>
                <span className="bg-name">{t(b.name)}</span>
              </button>
            ))}
          </div>
          {cat === 'solid' && (
            <div style={{ marginTop: 12 }}>
              <div className="label" style={{ marginBottom: 8 }}>
                {t('Custom color')}
              </div>
              <Swatches colors={[]} value={value.kind === 'solid' ? value.value : undefined} onChange={(c) => onChange({ kind: 'solid', value: c })} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function Designer({ draft, set, isNew }: { draft: Draft; set: (d: Partial<Draft>) => void; isNew: boolean }) {
  const isBook = draft.kind === 'book';
  const setCover = (c: Partial<CoverDesign>) => set({ cover: { ...draft.cover, ...c } });
  const uploadCover = async () => {
    const f = await pickFile('image/*');
    if (!f) return;
    try {
      const { id } = await importImageFile(f, 'cover', 1400);
      setCover({ imageAssetId: id, textColor: '#FFFFFF' });
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };
  const applyTheme = (id: BookThemeId) => {
    const th = BOOK_THEME_MAP[id];
    set({ theme: id, font: th.font, paper: { type: th.paper, background: { kind: 'none' } }, cover: makeCover(0, { ...th.cover, imageAssetId: draft.cover.imageAssetId }) });
  };

  return (
    <div className="designer">
      <Section title={isBook ? t('Book details') : t('Name')}>
        <div className="col">
          <input className="input" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder={isBook ? t('Book title') : t('Notebook title')} maxLength={80} data-testid="title-input" />
          {isBook && (
            <>
              <input className="input" value={draft.author} onChange={(e) => set({ author: e.target.value })} placeholder={t('Author name')} maxLength={60} data-testid="author-input" />
              <textarea className="textarea" value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder={t('Short description (optional)')} maxLength={400} />
            </>
          )}
        </div>
      </Section>

      {isBook && (
        <Section title={t('Book theme')}>
          <div className="theme-grid">
            {BOOK_THEMES.map((th) => (
              <button key={th.id} className={`theme-card ${draft.theme === th.id ? 'on' : ''}`} onClick={() => applyTheme(th.id)} data-testid={`theme-${th.id}`}>
                <CoverArt cover={makeCover(0, th.cover)} title={th.name.split(' ')[0]} kind="book" width={58} />
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="bold" style={{ fontFamily: fontCss(th.headingFont), display: 'block' }}>
                    {t(th.name)}
                  </span>
                  <span className="xs muted">{t(th.blurb)}</span>
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section title={t('Cover color')}>
        <div className="swatches">
          {COVER_COLORS.map(([a, b]) => (
            <button
              key={a}
              className={`swatch ${draft.cover.color === a ? 'on' : ''}`}
              style={{ background: `linear-gradient(150deg, ${a}, ${b})` }}
              onClick={() => setCover({ color: a, color2: b, textColor: draft.cover.imageAssetId ? '#FFFFFF' : readableOn(a) })}
              aria-label={a}
            />
          ))}
          <label className="swatch custom" aria-label={t('Custom color')}>
            <input type="color" value={draft.cover.color} onChange={(e) => setCover({ color: e.target.value, color2: e.target.value, textColor: readableOn(e.target.value) })} />
          </label>
        </div>
        <div className="label" style={{ margin: '16px 0 8px' }}>
          {t('Title color')}
        </div>
        <Swatches colors={['#FFFFFF', '#1D2140', '#F6E7C8', '#F2D98B', '#3D2B1A']} value={draft.cover.textColor} onChange={(c) => setCover({ textColor: c })} />
      </Section>

      <Section title={t('Cover style')}>
        <div className="label" style={{ marginBottom: 8 }}>
          {t('Pattern')}
        </div>
        <div className="chips">
          {COVER_PATTERNS.map((p) => (
            <button key={p.id} className={`chip ${draft.cover.pattern === p.id ? 'on' : ''}`} onClick={() => setCover({ pattern: p.id })}>
              {t(p.name)}
            </button>
          ))}
        </div>
        <div className="label" style={{ margin: '16px 0 8px' }}>
          {t('Sticker')}
        </div>
        <div className="chips">
          {COVER_STICKERS.map((p) => (
            <button key={p.id} className={`chip ${draft.cover.sticker === p.id ? 'on' : ''}`} onClick={() => setCover({ sticker: p.id })}>
              {t(p.name)}
            </button>
          ))}
        </div>
        <div className="label" style={{ margin: '16px 0 8px' }}>
          {t('Title font')}
        </div>
        <div className="chips">
          {FONTS.filter((f) => f.kind !== 'mono').map((f) => (
            <button key={f.id} className={`chip ${draft.cover.font === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => setCover({ font: f.id })}>
              {f.name}
            </button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button className="btn btn-soft" onClick={uploadCover} data-testid="upload-cover">
            <ImagePlus size={18} /> {draft.cover.imageAssetId ? t('Change cover image') : t('Upload cover image')}
          </button>
          {draft.cover.imageAssetId && (
            <button className="btn btn-ghost" onClick={() => setCover({ imageAssetId: undefined, textColor: readableOn(draft.cover.color) })}>
              <Trash2 size={18} /> {t('Remove')}
            </button>
          )}
        </div>
      </Section>

      <Section title={t('Paper style')}>
        <div className="h-scroll paper-scroll">
          {PAPERS.map((p) => (
            <PaperSwatch key={p.id} paper={{ type: p.id, background: draft.paper.background }} label={t(p.name)} selected={draft.paper.type === p.id} onClick={() => set({ paper: { ...draft.paper, type: p.id } })} />
          ))}
        </div>
      </Section>

      <Section title={t('Background')}>
        <BackgroundPicker value={draft.paper.background} paperType={draft.paper.type} onChange={(b) => set({ paper: { ...draft.paper, background: b } })} />
      </Section>

      <Section title={t('Writing font')}>
        <div className="chips">
          {FONTS.map((f) => (
            <button key={f.id} className={`chip ${draft.font === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => set({ font: f.id })}>
              {f.name}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t('Page size')}>
        <Segmented value={draft.pageSize} onChange={(v) => set({ pageSize: v })} options={Object.values(PAGE_SIZES).map((s) => ({ id: s.id, label: t(s.name) }))} />
        {!isNew && <p className="xs muted" style={{ marginTop: 8 }}>{t('Changing the size keeps your content; drawings stay at their position.')}</p>}
      </Section>
    </div>
  );
}

export function PageCountStepper({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="stepper">
      <button className="icon-btn sm" onClick={() => onChange(Math.max(1, value - 1))} aria-label={t('Fewer pages')}>
        <Minus size={18} />
      </button>
      <span className="stepper-val" data-testid="page-count">
        {value}
      </span>
      <button className="icon-btn sm" onClick={() => onChange(Math.min(200, value + 1))} aria-label={t('More pages')}>
        <Plus size={18} />
      </button>
    </div>
  );
}
