import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, ChevronRight, Plus, Sparkles } from 'lucide-react';
import { BookFront, Book3D } from '../components/BookCover';
import { CoverDesigner } from '../components/CoverDesigner';
import { PageView, ScaledPage } from '../components/PageView';
import { Segmented } from '../components/ui';
import { BLANK_COVER, BOOK_CATEGORIES, CATEGORY_MAP, type CoverTemplate } from '../design/bookDesign';
import { BOOK_THEMES, BOOK_THEME_MAP } from '../design/library';
import { PAGE_SIZES } from '../design/papers';
import { blankPage, createNotebook, updateNotebook } from '../db/repo';
import { db } from '../db/db';
import { success, tap } from '../lib/native';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { BookCategory, BookThemeId, CoverDesign, Notebook, PageSizeId } from '../types';

type Step = 'category' | 'template' | 'cover' | 'details' | 'interior' | 'review';
const STEPS: { id: Step; label: string }[] = [
  { id: 'category', label: 'Category' },
  { id: 'template', label: 'Template' },
  { id: 'cover', label: 'Cover' },
  { id: 'details', label: 'Details' },
  { id: 'interior', label: 'Pages' },
  { id: 'review', label: 'Create' },
];

interface Draft {
  category: BookCategory;
  templateId: string | null;
  cover: CoverDesign;
  title: string;
  author: string;
  description: string;
  theme: BookThemeId;
  pageSize: PageSizeId;
}

function coverFrom(tpl: CoverTemplate['cover'], keep?: Partial<CoverDesign>): CoverDesign {
  return { ...(tpl as CoverDesign), subtitle: keep?.subtitle, backText: keep?.backText, photoAssetId: keep?.photoAssetId };
}

const SAMPLE_HTML =
  '<p>It was the kind of morning that smelled of rain and possibility. Mira opened the old notebook and found, pressed between two pages, a map she had never seen before.</p><p>“Every story begins with a question,” her grandmother used to say.</p>';

/** A sample interior page rendered with the chosen theme. */
function InteriorPreview({ theme, pageSize, title, width = 140 }: { theme: BookThemeId; pageSize: PageSizeId; title: string; width?: number }) {
  const th = BOOK_THEME_MAP[theme];
  const nb = useMemo(
    () => ({ id: 'preview', kind: 'book', theme, font: th.font, paper: { type: th.paper, background: { kind: 'none' } }, pageSize, title: title || 'Untitled' }) as unknown as Notebook,
    [theme, th, pageSize, title],
  );
  const page = useMemo(() => ({ ...blankPage('preview', 0), html: SAMPLE_HTML }), []);
  const size = PAGE_SIZES[pageSize];
  return (
    <ScaledPage width={width} pageW={size.w} pageH={size.h}>
      <PageView notebook={nb} page={page} pageNumber={1} runningHead={t('The Beginning')} chapterStart chapterNumber={1} />
    </ScaledPage>
  );
}

export function BookWizard() {
  const { id } = useParams();
  const editing = !!id;
  const nav = useNavigate();
  const [step, setStep] = useState<Step>(editing ? 'cover' : 'category');
  const [draft, setDraft] = useState<Draft | null>(
    editing
      ? null
      : {
          category: 'classic',
          templateId: CATEGORY_MAP.classic.templates[0].id,
          cover: coverFrom(CATEGORY_MAP.classic.templates[0].cover),
          title: '',
          author: '',
          description: '',
          theme: 'classic',
          pageSize: 'a5',
        },
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    void db.notebooks.get(id).then((nb) => {
      if (!nb) return nav('/books', { replace: true });
      setDraft({
        category: nb.category ?? 'classic',
        templateId: null,
        cover: nb.cover,
        title: nb.title,
        author: nb.author ?? '',
        description: nb.description ?? '',
        theme: nb.theme ?? 'classic',
        pageSize: nb.pageSize,
      });
    });
  }, [id, nav]);

  if (!draft) return <div className="screen no-nav" />;
  const set = (p: Partial<Draft>) => setDraft((d) => ({ ...d!, ...p }));
  const setCover = (p: Partial<CoverDesign>) => setDraft((d) => ({ ...d!, cover: { ...d!.cover, ...p } }));
  const cat = CATEGORY_MAP[draft.category];
  const book = { title: draft.title || (draft.templateId ? (cat.templates.find((x) => x.id === draft.templateId)?.sampleTitle ?? '') : ''), author: draft.author || t('Author name'), description: draft.description };
  const idx = STEPS.findIndex((s) => s.id === step);
  const go = (s: Step) => {
    tap();
    setStep(s);
    document.querySelector('.screen')?.scrollTo({ top: 0 });
  };
  const next = () => idx < STEPS.length - 1 && go(STEPS[idx + 1].id);
  const back = () => (idx === 0 || (editing && step === 'cover') ? nav(-1) : go(STEPS[idx - 1].id));

  const finish = async () => {
    if (saving) return;
    if (!draft.title.trim()) {
      toast(t('Give your book a title first'), 'error');
      go('details');
      return;
    }
    setSaving(true);
    const th = BOOK_THEME_MAP[draft.theme];
    try {
      if (editing && id) {
        const nb = await db.notebooks.get(id);
        const themeChanged = nb?.theme !== draft.theme;
        await updateNotebook(id, {
          title: draft.title.trim(),
          author: draft.author.trim(),
          description: draft.description.trim(),
          cover: draft.cover,
          category: draft.category,
          theme: draft.theme,
          pageSize: draft.pageSize,
          ...(themeChanged ? { font: th.font, paper: { type: th.paper, background: { kind: 'none' as const } } } : {}),
        });
        success();
        toast(t('Book design saved'), 'success');
        nav(-1);
      } else {
        const nb = await createNotebook({
          kind: 'book',
          template: draft.templateId ? 'storybook' : 'custombook',
          title: draft.title.trim(),
          author: draft.author.trim(),
          description: draft.description.trim(),
          cover: draft.cover,
          category: draft.category,
          theme: draft.theme,
          font: th.font,
          paper: { type: th.paper, background: { kind: 'none' } },
          pageSize: draft.pageSize,
          initialPages: 6,
        });
        success();
        toast(t('Book created'), 'success');
        nav(`/edit/${nb.id}`, { replace: true });
      }
    } catch (e) {
      toast((e as Error).message, 'error');
      setSaving(false);
    }
  };

  return (
    <div className="screen no-nav book-wizard" data-testid="book-wizard">
      <div className="topbar">
        <button className="icon-btn" onClick={back} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="title">
          <div className="xs bold" style={{ color: 'var(--k-coral)', letterSpacing: '.12em' }}>
            {t('STEP {n} OF {m}', { n: idx + 1, m: STEPS.length })}
          </div>
          <h1 style={{ fontSize: 23 }}>{editing ? t('Book design') : t('Create a book')}</h1>
        </div>
      </div>
      <div className="step-chips">
        {STEPS.map((s, i) => (
          <button key={s.id} className={`${s.id === step ? 'on' : ''} ${i < idx ? 'done' : ''}`} onClick={() => go(s.id)} data-testid={`step-${s.id}`}>
            {i < idx && <Check size={12} style={{ verticalAlign: -1 }} />} {t(s.label)}
          </button>
        ))}
      </div>

      {step === 'category' && (
        <>
          <h2 className="wizard-h">{t('What kind of book?')}</h2>
          <div className="cat-pick-grid">
            {BOOK_CATEGORIES.map((c) => (
              <button
                key={c.id}
                className={`cat-pick ${draft.category === c.id ? 'on' : ''}`}
                style={{ background: `linear-gradient(150deg, ${c.swatch[0]}, ${c.swatch[1]})`, color: c.templates[0].cover.textColor }}
                onClick={() => {
                  set({ category: c.id, templateId: c.templates[0].id, cover: coverFrom(c.templates[0].cover, draft.cover), theme: c.theme });
                  go('template');
                }}
                data-testid={`cat-${c.id}`}
              >
                <span className="cat-mini">
                  <BookFront cover={coverFrom(c.templates[0].cover)} book={{ title: c.templates[0].sampleTitle }} width={52} />
                </span>
                <span className="cat-pick-name">{t(c.name)}</span>
                <span className="cat-pick-blurb">{t(c.blurb)}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 'template' && (
        <>
          <h2 className="wizard-h">{t('Choose a cover template')}</h2>
          <div className="tpl-pick-grid">
            {cat.templates.map((tp) => (
              <button key={tp.id} className={`tpl-pick ${draft.templateId === tp.id ? 'on' : ''}`} onClick={() => set({ templateId: tp.id, cover: coverFrom(tp.cover, draft.cover) })} data-testid={`tpl-${tp.id}`}>
                <BookFront cover={coverFrom(tp.cover, draft.cover)} book={{ title: draft.title || tp.sampleTitle, author: draft.author }} width={100} />
                <span className="bold small">{t(tp.name)}</span>
              </button>
            ))}
            <button className={`tpl-pick ${draft.templateId === null ? 'on' : ''}`} onClick={() => set({ templateId: null, cover: coverFrom(BLANK_COVER, draft.cover) })} data-testid="tpl-blank">
              <span className="tpl-blank">
                <Plus size={26} />
              </span>
              <span className="bold small">{t('Start from scratch')}</span>
            </button>
          </div>
          <div className="section-head" style={{ marginTop: 24 }}>
            <h3>{t('More templates')}</h3>
          </div>
          <div className="h-scroll">
            {BOOK_CATEGORIES.filter((c) => c.id !== draft.category).flatMap((c) =>
              c.templates.map((tp) => (
                <button key={tp.id} className="tpl-pick" style={{ width: 120 }} onClick={() => set({ category: c.id, templateId: tp.id, cover: coverFrom(tp.cover, draft.cover), theme: c.theme })}>
                  <BookFront cover={coverFrom(tp.cover)} book={{ title: tp.sampleTitle }} width={84} />
                  <span className="xs bold">{t(tp.name)}</span>
                </button>
              )),
            )}
          </div>
        </>
      )}

      {step === 'cover' && (
        <>
          <div className="wizard-preview">
            <Book3D cover={draft.cover} book={book} width={150} initial={0} />
          </div>
          <div className="field" style={{ marginBottom: 14 }}>
            <label>{t('Subtitle')}</label>
            <input className="input" value={draft.cover.subtitle ?? ''} onChange={(e) => setCover({ subtitle: e.target.value })} placeholder={t('Optional tagline under the title')} maxLength={60} data-testid="subtitle-input" />
          </div>
          <CoverDesigner cover={draft.cover} set={setCover} book={book} />
        </>
      )}

      {step === 'details' && (
        <>
          <h2 className="wizard-h">{t('Title & author')}</h2>
          <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
            <BookFront cover={draft.cover} book={book} width={104} />
            <div className="col" style={{ flex: 1 }}>
              <input className="input" value={draft.title} onChange={(e) => set({ title: e.target.value })} placeholder={t('Book title')} maxLength={80} data-testid="title-input" />
              <input className="input" value={draft.author} onChange={(e) => set({ author: e.target.value })} placeholder={t('Author name')} maxLength={60} data-testid="author-input" />
            </div>
          </div>
          <div className="field" style={{ marginTop: 14 }}>
            <label>{t('Description')}</label>
            <textarea className="textarea" value={draft.description} onChange={(e) => set({ description: e.target.value })} placeholder={t('What is your book about?')} maxLength={400} />
          </div>
        </>
      )}

      {step === 'interior' && (
        <>
          <h2 className="wizard-h">{t('Interior page design')}</h2>
          <p className="small muted" style={{ marginTop: -8, marginBottom: 14 }}>
            {t('Typography, paper, chapter openings, headers and page numbers.')}
          </p>
          <div className="interior-grid">
            {BOOK_THEMES.map((th) => (
              <button key={th.id} className={`interior-card ${draft.theme === th.id ? 'on' : ''}`} onClick={() => set({ theme: th.id })} data-testid={`interior-${th.id}`}>
                <InteriorPreview theme={th.id} pageSize={draft.pageSize} title={draft.title} width={128} />
                <span className="bold small">{t(th.name)}</span>
                <span className="xs muted">{t(th.blurb)}</span>
              </button>
            ))}
          </div>
          <div className="settings-line" style={{ marginTop: 18 }}>
            <span className="bold grow">{t('Page size')}</span>
            <Segmented
              value={draft.pageSize}
              onChange={(v) => set({ pageSize: v })}
              options={(['a5', 'letter', 'a4', 'phone'] as PageSizeId[]).map((s) => ({ id: s, label: t(PAGE_SIZES[s].name) }))}
            />
          </div>
        </>
      )}

      {step === 'review' && (
        <>
          <div className="wizard-preview">
            <Book3D cover={draft.cover} book={book} width={160} />
          </div>
          <div className="card review-card">
            <h2 style={{ fontSize: 22 }}>{draft.title || t('Untitled Book')}</h2>
            {draft.cover.subtitle && <div className="text-2">{draft.cover.subtitle}</div>}
            <div className="small muted">
              {draft.author ? t('by {a}', { a: draft.author }) : t('No author yet')} · {t(cat.name)} · {t(BOOK_THEME_MAP[draft.theme].name)} · {PAGE_SIZES[draft.pageSize].name}
            </div>
            <div className="row" style={{ marginTop: 10, alignItems: 'flex-end' }}>
              <InteriorPreview theme={draft.theme} pageSize={draft.pageSize} title={draft.title} width={110} />
              <p className="small text-2" style={{ flex: 1 }}>
                {editing ? t('Saving keeps all your pages and chapters.') : t('Your book starts with 6 pages and Chapter 1. You can add pages and chapters at any time.')}
              </p>
            </div>
          </div>
        </>
      )}

      <div className="wizard-nav">
        {step === 'review' ? (
          <button className="btn btn-coral" onClick={finish} disabled={saving} data-testid="wizard-finish">
            <Sparkles size={20} /> {editing ? t('Save design') : t('Create book')}
          </button>
        ) : (
          <>
            {editing && (
              <button className="btn btn-soft" onClick={finish} disabled={saving} data-testid="wizard-save">
                {t('Save')}
              </button>
            )}
            {step !== 'category' && (
              <button className="btn btn-primary" onClick={next} data-testid="wizard-next">
                {t('Next')} <ChevronRight size={18} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
