import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { CoverArt } from '../components/CoverArt';
import { PageView, ScaledPage, pageLayout } from '../components/PageView';
import { PaperSwatch } from '../components/Paper';
import { Designer, PageCountStepper, Section, type Draft } from '../components/Designer';
import { BOOK_THEME_MAP, TEMPLATES, TEMPLATE_MAP, makeCover } from '../design/library';
import { createNotebook, updateNotebook, blankPage } from '../db/repo';
import { useNotebook } from '../db/hooks';
import { useApp, toast } from '../store/app';
import { t } from '../i18n';
import { success, tap } from '../lib/native';
import { todayHeading } from '../lib/format';
import type { BookThemeId, Notebook, PaperType, TemplateId } from '../types';

function draftFromTemplate(id: TemplateId, defaults: { paper: PaperType; font: string; size: Notebook['pageSize'] }, overrideTheme?: BookThemeId): Draft {
  const tpl = TEMPLATE_MAP[id] ?? TEMPLATE_MAP.blank;
  const theme = tpl.kind === 'book' ? (overrideTheme ?? tpl.theme) : undefined;
  const th = theme ? BOOK_THEME_MAP[theme] : undefined;
  // Generic notebooks follow the user's default paper/font; themed templates keep their own look.
  const useDefaults = id === 'blank';
  return {
    kind: tpl.kind,
    title: '',
    author: '',
    description: '',
    cover: th ? makeCover(0, th.cover) : makeCover(tpl.coverIndex, { sticker: tpl.sticker, pattern: tpl.pattern }),
    paper: { type: th?.paper ?? (useDefaults ? defaults.paper : tpl.paper), background: { kind: 'none' } },
    // notebooks follow the device-friendly default size; books and sketchbooks keep their format
    pageSize: tpl.kind === 'notebook' && id !== 'sketchbook' ? defaults.size : tpl.pageSize,
    font: th?.font ?? (useDefaults ? defaults.font : tpl.font),
    theme,
  };
}

function Preview({ draft }: { draft: Draft }) {
  const nb = { ...draft, kind: draft.kind } as Notebook;
  const L = pageLayout(nb);
  const sample = useMemo(() => {
    const p = blankPage('preview', 0);
    p.html = draft.kind === 'book' ? `<h2>${t('Chapter One')}</h2><p>${t('Once upon a time, in a notebook far away, a story began to unfold on the very first page.')}</p>` : `<h2>${todayHeading()}</h2><p>${t('Ideas, lists and little sketches live here.')}</p>`;
    return p;
  }, [draft.kind]);
  return (
    <div className="create-preview">
      <div className="create-preview-cover">
        <CoverArt cover={draft.cover} title={draft.title || (draft.kind === 'book' ? t('Untitled Book') : t('Untitled Notebook'))} author={draft.author} kind={draft.kind} width={132} />
      </div>
      <div className="create-preview-page">
        <ScaledPage width={118} pageW={L.w} pageH={L.h}>
          <PageView notebook={nb} page={sample} />
        </ScaledPage>
      </div>
    </div>
  );
}

/** Books have their own guided wizard; notebooks use the designer below. */
export function Create() {
  const [params] = useSearchParams();
  const tpl = params.get('template') as TemplateId | null;
  if (tpl && TEMPLATE_MAP[tpl]?.kind === 'book') return <Navigate to="/create-book" replace />;
  return <CreateNotebook />;
}

function CreateNotebook() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const settings = useApp((s) => s.settings);
  const defaults = { paper: settings.defaultPaper, font: settings.defaultFont, size: settings.defaultPageSize };
  const initialTpl = (params.get('template') as TemplateId) || 'blank';
  const [template, setTemplate] = useState<TemplateId>(TEMPLATE_MAP[initialTpl] ? initialTpl : 'blank');
  const [draft, setDraft] = useState<Draft>(() => {
    const d = draftFromTemplate(template, defaults, (params.get('theme') as BookThemeId) || undefined);
    const paper = params.get('paper') as PaperType | null;
    const bg = params.get('bg');
    if (paper) d.paper = { ...d.paper, type: paper };
    if (bg) d.paper = { ...d.paper, background: { kind: 'preset', value: bg } };
    return d;
  });
  const [pages, setPages] = useState(TEMPLATE_MAP[template].pages);
  const [saving, setSaving] = useState(false);
  const prompt = params.get('prompt');

  const pick = (id: TemplateId) => {
    tap();
    if (TEMPLATE_MAP[id].kind === 'book') {
      nav('/create-book');
      return;
    }
    setTemplate(id);
    setDraft((d) => ({ ...draftFromTemplate(id, defaults), title: d.title, author: d.author, description: d.description }));
    setPages(TEMPLATE_MAP[id].pages);
  };

  const create = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const firstPageHtml = prompt ? `<h2>${prompt.replace(/</g, '&lt;')}</h2><p></p>` : template === 'journal' ? `<h2>${todayHeading()}</h2><p></p>` : undefined;
      const nb = await createNotebook({ ...draft, template, folderId: params.get('folder') || null, initialPages: pages, firstPageHtml });
      success();
      toast(draft.kind === 'book' ? t('Book created') : t('Notebook created'), 'success');
      nav(`/edit/${nb.id}${TEMPLATE_MAP[template].startInDraw ? '?mode=draw' : ''}`, { replace: true });
    } catch (e) {
      toast((e as Error).message, 'error');
      setSaving(false);
    }
  };

  return (
    <div className="screen no-nav create" data-testid="create">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="title">{draft.kind === 'book' ? t('New book') : t('New notebook')}</h1>
      </div>
      {prompt && (
        <div className="prompt-banner">
          <Sparkles size={18} /> {prompt}
        </div>
      )}
      <Preview draft={draft} />

      <Section title={t('Template')}>
        <div className="h-scroll template-scroll">
          {TEMPLATES.map((tp) => (
            <button key={tp.id} className={`template-card ${template === tp.id ? 'on' : ''}`} onClick={() => pick(tp.id)} data-testid={`tpl-${tp.id}`}>
              <div className="template-art">
                <PaperSwatch paper={{ type: tp.kind === 'book' ? BOOK_THEME_MAP[tp.theme!].paper : tp.paper, background: { kind: 'none' } }} />
                <div className="template-mini-cover">
                  <CoverArt cover={tp.kind === 'book' ? makeCover(0, BOOK_THEME_MAP[tp.theme!].cover) : makeCover(tp.coverIndex, { sticker: tp.sticker, pattern: tp.pattern })} title="" kind={tp.kind} width={46} />
                </div>
                {template === tp.id && (
                  <span className="template-check">
                    <Check size={14} strokeWidth={3} />
                  </span>
                )}
              </div>
              <div className="bold small">{t(tp.name)}</div>
              <div className="xs muted">{t(tp.blurb)}</div>
            </button>
          ))}
        </div>
      </Section>

      <Designer draft={draft} set={(p) => setDraft((d) => ({ ...d, ...p }))} isNew />

      <Section title={t('Starting pages')}>
        <PageCountStepper value={pages} onChange={setPages} />
      </Section>

      <div className="sticky-cta">
        <button className="btn btn-coral block" onClick={create} disabled={saving} data-testid="create-submit">
          <Sparkles size={20} /> {draft.kind === 'book' ? t('Create book') : t('Create notebook')}
        </button>
      </div>
    </div>
  );
}

export function Customize() {
  const { id } = useParams();
  const nav = useNavigate();
  const nb = useNotebook(id);
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    if (nb && !draft) setDraft({ kind: nb.kind, title: nb.title, author: nb.author ?? '', description: nb.description ?? '', cover: nb.cover, paper: nb.paper, pageSize: nb.pageSize, font: nb.font, theme: nb.theme });
  }, [nb, draft]);
  if (nb && nb.kind === 'book') return <Navigate to={`/design-book/${nb.id}`} replace />;
  if (nb === undefined || !draft) return <div className="screen no-nav" />;
  const save = async () => {
    await updateNotebook(nb.id, { ...draft, title: draft.title.trim() || nb.title });
    success();
    toast(t('Saved'), 'success');
    nav(-1);
  };
  return (
    <div className="screen no-nav create" data-testid="customize">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="title">{t('Customize')}</h1>
      </div>
      <Preview draft={draft} />
      <Designer draft={draft} set={(p) => setDraft((d) => ({ ...d!, ...p }))} isNew={false} />
      <p className="xs muted" style={{ marginTop: 12 }}>
        {t('Paper and background apply to every page that has no page-specific design.')}
      </p>
      <div className="sticky-cta">
        <button className="btn btn-primary block" onClick={save} data-testid="customize-save">
          <Check size={20} /> {t('Save changes')}
        </button>
      </div>
    </div>
  );
}
