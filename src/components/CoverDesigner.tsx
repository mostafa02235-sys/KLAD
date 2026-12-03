import { useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ImagePlus, Trash2 } from 'lucide-react';
import { Segmented, Swatches } from './ui';
import { BookFront } from './BookCover';
import { StickerThumb } from './StickerPicker';
import { BORDERS, ILLUSTRATIONS, ORNAMENTS } from '../design/coverArt';
import { COVER_COLORS, COVER_PATTERNS, COVER_STICKERS, FONTS, readableOn } from '../design/library';
import { importImageFile, pickFile } from '../lib/assets';
import { useStickers } from '../db/hooks';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { CoverDesign, CoverLayout } from '../types';

type Tab = 'text' | 'colors' | 'background' | 'decor' | 'back';
const LAYOUTS: { id: CoverLayout; name: string }[] = [
  { id: 'classic', name: 'Classic' },
  { id: 'centered', name: 'Centered' },
  { id: 'top', name: 'Title top' },
  { id: 'bottom', name: 'Title bottom' },
  { id: 'band', name: 'Band' },
  { id: 'split', name: 'Split' },
  { id: 'frame', name: 'Label' },
];
const TEXT_COLORS = ['#FFFFFF', '#1D2140', '#F6E7C8', '#F2D98B', '#3D2B1A', '#5B1530', '#14213D'];
const ACCENTS = ['#F2D98B', '#FFC93C', '#FF6B4A', '#DC2626', '#BE185D', '#4C7DF0', '#B5E61D', '#FFFFFF', '#1D2140'];

async function upload(usage: 'cover', max: number): Promise<string | null> {
  const f = await pickFile('image/*');
  if (!f) return null;
  try {
    return (await importImageFile(f, usage, max)).id;
  } catch (e) {
    toast((e as Error).message, 'error');
    return null;
  }
}

export function CoverDesigner({ cover: c, set, book }: { cover: CoverDesign; set: (p: Partial<CoverDesign>) => void; book: { title: string; author?: string } }) {
  const [tab, setTab] = useState<Tab>('text');
  const stickers = useStickers('all') ?? [];
  return (
    <div className="cover-designer">
      <div className="chips scroll" style={{ marginBottom: 14 }}>
        {(
          [
            ['text', 'Text & layout'],
            ['colors', 'Colors'],
            ['background', 'Background'],
            ['decor', 'Decorations'],
            ['back', 'Back & spine'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button key={id} className={`chip ${tab === id ? 'on' : ''}`} onClick={() => setTab(id)} data-testid={`designer-tab-${id}`}>
            {t(label)}
          </button>
        ))}
      </div>

      {tab === 'text' && (
        <div className="stack-4">
          <div>
            <div className="label">{t('Layout')}</div>
            <div className="layout-grid">
              {LAYOUTS.map((l) => (
                <button key={l.id} className={`layout-card ${(c.layout ?? 'classic') === l.id ? 'on' : ''}`} onClick={() => set({ layout: l.id })} data-testid={`layout-${l.id}`}>
                  <BookFront cover={{ ...c, layout: l.id }} book={book} width={58} />
                  <span className="xs bold">{t(l.name)}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="settings-line">
            <span className="bold grow">{t('Alignment')}</span>
            <Segmented
              value={c.textAlign ?? 'center'}
              onChange={(v) => set({ textAlign: v })}
              options={[
                { id: 'left', label: <AlignLeft size={16} aria-label="left" /> },
                { id: 'center', label: <AlignCenter size={16} aria-label="center" /> },
                { id: 'right', label: <AlignRight size={16} aria-label="right" /> },
              ]}
            />
          </div>
          <label className="size-slider">
            <span className="xs bold muted">{t('Title size')}</span>
            <input type="range" min={0.7} max={1.8} step={0.05} value={c.titleScale ?? 1} onChange={(e) => set({ titleScale: Number(e.target.value) })} />
          </label>
          <div>
            <div className="label">{t('Title font')}</div>
            <div className="chips">
              {FONTS.filter((f) => f.kind !== 'mono').map((f) => (
                <button key={f.id} className={`chip ${c.font === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => set({ font: f.id })}>
                  {f.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Author font')}</div>
            <div className="chips">
              {['Inter', 'Nunito', 'EB Garamond', 'Playfair Display', 'Cinzel', 'Caveat', 'Special Elite'].map((f) => (
                <button key={f} className={`chip ${(c.authorFont ?? c.font) === f ? 'on' : ''}`} style={{ fontFamily: `'${f}'` }} onClick={() => set({ authorFont: f })}>
                  {f.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Text color')}</div>
            <Swatches colors={TEXT_COLORS} value={c.textColor} onChange={(v) => set({ textColor: v })} />
          </div>
        </div>
      )}

      {tab === 'colors' && (
        <div className="stack-4">
          <div>
            <div className="label">{t('Cover colors')}</div>
            <div className="swatches">
              {COVER_COLORS.map(([a, b]) => (
                <button key={a} className={`swatch ${c.color === a ? 'on' : ''}`} style={{ background: `linear-gradient(150deg, ${a}, ${b})` }} onClick={() => set({ color: a, color2: b, textColor: c.imageAssetId ? c.textColor : readableOn(a) })} aria-label={a} />
              ))}
            </div>
          </div>
          <div className="row" style={{ gap: 18 }}>
            <label className="color-pick">
              <span className="xs bold muted">{t('Color 1')}</span>
              <input type="color" value={c.color} onChange={(e) => set({ color: e.target.value })} />
            </label>
            <label className="color-pick">
              <span className="xs bold muted">{t('Color 2')}</span>
              <input type="color" value={c.color2} onChange={(e) => set({ color2: e.target.value })} />
            </label>
          </div>
          <div className="settings-line">
            <span className="bold grow">{t('Gradient')}</span>
            <Segmented
              value={c.gradient ?? 'linear'}
              onChange={(v) => set({ gradient: v })}
              options={[
                { id: 'linear', label: t('Linear') },
                { id: 'radial', label: t('Radial') },
                { id: 'none', label: t('Solid') },
              ]}
            />
          </div>
          {(c.gradient ?? 'linear') === 'linear' && (
            <label className="size-slider">
              <span className="xs bold muted">{t('Angle')}</span>
              <input type="range" min={0} max={360} value={c.gradientAngle ?? 160} onChange={(e) => set({ gradientAngle: Number(e.target.value) })} />
            </label>
          )}
          <div>
            <div className="label">{t('Accent (rules, ornaments, borders)')}</div>
            <Swatches colors={ACCENTS} value={c.accent ?? c.textColor} onChange={(v) => set({ accent: v })} />
          </div>
        </div>
      )}

      {tab === 'background' && (
        <div className="stack-4">
          <div>
            <div className="label">{t('Texture & pattern')}</div>
            <div className="chips">
              {COVER_PATTERNS.map((p) => (
                <button key={p.id} className={`chip ${c.pattern === p.id ? 'on' : ''}`} onClick={() => set({ pattern: p.id })}>
                  {t(p.name)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Background image')}</div>
            <div className="row">
              <button
                className="btn btn-soft"
                onClick={async () => {
                  const id = await upload('cover', 1600);
                  if (id) set({ imageAssetId: id, textColor: '#FFFFFF' });
                }}
                data-testid="upload-cover-bg"
              >
                <ImagePlus size={18} /> {c.imageAssetId ? t('Change') : t('Upload')}
              </button>
              {c.imageAssetId && (
                <button className="btn btn-ghost" onClick={() => set({ imageAssetId: undefined })}>
                  <Trash2 size={18} /> {t('Remove')}
                </button>
              )}
            </div>
          </div>
          <div>
            <div className="label">{t('Border')}</div>
            <div className="chips">
              {BORDERS.map((b) => (
                <button key={b.id} className={`chip ${(c.border ?? 'none') === b.id ? 'on' : ''}`} onClick={() => set({ border: b.id })} data-testid={`border-${b.id}`}>
                  {t(b.name)}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'decor' && (
        <div className="stack-4">
          <div>
            <div className="label">{t('Illustration')}</div>
            <div className="illu-grid">
              {ILLUSTRATIONS.map((i) => (
                <button key={i.id} className={`illu-tile ${(c.illustration ?? 'none') === i.id ? 'on' : ''}`} onClick={() => set({ illustration: i.id, stickerId: undefined })} title={i.name} data-testid={`illu-${i.id}`}>
                  {i.id === 'none' ? <span className="xs bold">{t('None')}</span> : <svg viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: i.svg('#1D2140', '#FF9A3D') }} />}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Ornament')}</div>
            <div className="chips">
              {ORNAMENTS.map((o) => (
                <button key={o.id} className={`chip ${(c.ornament ?? 'none') === o.id ? 'on' : ''}`} onClick={() => set({ ornament: o.id })}>
                  {o.id === 'none' ? t('None') : <svg viewBox="0 0 120 24" width="48" height="12" dangerouslySetInnerHTML={{ __html: o.svg('currentColor') }} />}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Cover picture')}</div>
            <div className="row" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn btn-soft"
                onClick={async () => {
                  const id = await upload('cover', 1200);
                  if (id) set({ photoAssetId: id });
                }}
                data-testid="upload-cover-photo"
              >
                <ImagePlus size={18} /> {c.photoAssetId ? t('Change') : t('Add picture')}
              </button>
              {c.photoAssetId && (
                <>
                  <Segmented
                    value={c.photoShape ?? 'rect'}
                    onChange={(v) => set({ photoShape: v })}
                    options={[
                      { id: 'rect', label: t('Square') },
                      { id: 'circle', label: t('Circle') },
                      { id: 'arch', label: t('Arch') },
                    ]}
                  />
                  <button className="btn btn-ghost" onClick={() => set({ photoAssetId: undefined })}>
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </div>
          </div>
          <div>
            <div className="label">{t('Sticker')}</div>
            <div className="chips">
              {COVER_STICKERS.map((s) => (
                <button key={s.id} className={`chip ${c.sticker === s.id && !c.stickerId ? 'on' : ''}`} onClick={() => set({ sticker: s.id, stickerId: undefined, illustration: s.id === 'none' ? c.illustration : 'none' })}>
                  {t(s.name)}
                </button>
              ))}
            </div>
            {stickers.length > 0 && (
              <div className="sticker-grid" style={{ marginTop: 10 }}>
                {stickers.slice(0, 12).map((s) => (
                  <StickerThumb key={s.id} sticker={s} selected={c.stickerId === s.id} onClick={() => set({ stickerId: s.id, illustration: 'none' })} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'back' && (
        <div className="stack-4">
          <div className="field">
            <label>{t('Back cover text')}</label>
            <textarea className="textarea" value={c.backText ?? ''} onChange={(e) => set({ backText: e.target.value })} placeholder={t('A short blurb that makes readers curious…')} maxLength={500} data-testid="back-text" />
          </div>
          <div>
            <div className="label">{t('Back cover color')}</div>
            <Swatches colors={[c.color, c.color2, '#1D2140', '#F6E7C8', '#FFFFFF']} value={c.backColor ?? c.color2} onChange={(v) => set({ backColor: v })} />
          </div>
          <div>
            <div className="label">{t('Spine style')}</div>
            <div className="chips">
              {(['plain', 'bands', 'gilded', 'stripe'] as const).map((s) => (
                <button key={s} className={`chip ${(c.spineStyle ?? 'plain') === s ? 'on' : ''}`} onClick={() => set({ spineStyle: s })}>
                  {t({ plain: 'Plain', bands: 'Raised bands', gilded: 'Gilded', stripe: 'Stripe' }[s])}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="label">{t('Spine color')}</div>
            <Swatches colors={[c.color, c.color2, '#1D2140', '#8B2E3C', '#F6E7C8']} value={c.spineColor ?? ''} onChange={(v) => set({ spineColor: v })} />
          </div>
        </div>
      )}
    </div>
  );
}
