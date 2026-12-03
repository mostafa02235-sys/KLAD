import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { Editor as TipTap } from '@tiptap/react';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileImage,
  Keyboard,
  LayoutGrid,
  ListTree,
  MoreHorizontal,
  Palette,
  PenLine,
  Plus,
  Search,
  Share2,
  Trash2,
  ZoomIn,
  ZoomOut,
  ImagePlus,
  Smile,
} from 'lucide-react';
import { useChapters, useNotebook, usePages } from '../db/hooks';
import { db } from '../db/db';
import { addPage, blankPage, deletePage, duplicatePage, insertPageObject, markOpened, savePage, searchNotebook, updateNotebook, uid } from '../db/repo';
import { flushSaves, queueSave } from '../db/autosave';
import { SaveBadge } from '../components/SaveBadge';
import { pageLayout, ImageLayer, ChapterHead } from '../components/PageView';
import { StickerPicker } from '../components/StickerPicker';
import type { PickedSticker } from '../stickers/library';
import { PaperLayers, PaperSwatch } from '../components/Paper';
import { CoverArt } from '../components/CoverArt';
import { RichText, type FlowBuffer, type OverflowResult } from '../editor/RichText';
import { TextToolbar } from '../editor/TextToolbar';
import { InkLayer, type ToolState } from '../editor/InkLayer';
import { DrawToolbar } from '../editor/DrawToolbar';
import { Sheet, Segmented, confirmDialog, promptDialog, busy } from '../components/ui';
import { ChaptersSheet } from '../components/ChaptersSheet';
import { ExportSheet } from '../components/NotebookActions';
import { BackgroundPicker } from '../components/Designer';
import { PAPERS } from '../design/papers';
import { importImageFile, pickFile } from '../lib/assets';
import { exportPagePng } from '../lib/export';
import { deliverFile, tap } from '../lib/native';
import { useApp, toast } from '../store/app';
import { t } from '../i18n';
import { makeSnippet } from '../db/repo';
import type { InkItem, Page, PaperSettings, PlacedImage } from '../types';

type Mode = 'type' | 'draw';
interface Snapshot {
  ink: InkItem[];
  images: PlacedImage[];
}

const DEFAULT_TOOL: ToolState = { tool: 'pen', pen: 'ballpoint', color: '#1D2140', size: 3, shape: 'rect', fillShape: false };

export function EditorScreen() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const nb = useNotebook(id);
  const pages = usePages(id);
  const chapters = useChapters(id) ?? [];

  const [pageId, setPageId] = useState<string | null>(params.get('page'));
  const [page, setPage] = useState<Page | null>(null);
  const [ink, setInk] = useState<InkItem[]>([]);
  const [images, setImages] = useState<PlacedImage[]>([]);
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'draw' ? 'draw' : 'type');
  const [tool, setToolState] = useState<ToolState>(DEFAULT_TOOL);
  const [editor, setEditor] = useState<TipTap | null>(null);
  const [zoom, setZoom] = useState(1);
  const [deskW, setDeskW] = useState(360);
  const [undo, setUndo] = useState<Snapshot[]>([]);
  const [redo, setRedo] = useState<Snapshot[]>([]);
  const [sheet, setSheet] = useState<null | 'menu' | 'paper' | 'chapters' | 'find' | 'export' | 'stickers'>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const [selectImage, setSelectImage] = useState<string | null>(null);
  const [opening, setOpening] = useState(true);
  const [slide, setSlide] = useState<'next' | 'prev' | ''>('');
  const [rev, setRev] = useState(0);
  const pendingSnap = useRef<Snapshot | null>(null);
  /** pages composed in memory (text flow) that should be shown without a DB round-trip */
  const pageCache = useRef(new Map<string, Page>());
  /** newest known html per page — newer than the live query while saves are pending */
  const latestHtml = useRef(new Map<string, string>());
  const flow = useRef<FlowBuffer>({ active: false, text: '' });
  const desk = useRef<HTMLDivElement>(null);
  const swipe = useRef<{ x: number; y: number; t: number } | null>(null);

  // pick the starting page once the notebook loads
  useEffect(() => {
    if (!nb || !pages || pageId) return;
    const start = pages.find((p) => p.id === nb.lastPageId) ?? pages[0];
    if (start) setPageId(start.id);
  }, [nb, pages, pageId]);

  useEffect(() => {
    if (id) void markOpened(id);
    const tm = setTimeout(() => setOpening(false), 900);
    return () => clearTimeout(tm);
  }, [id]);

  const applyPage = useCallback((p: Page) => {
    setPage(p);
    setInk(p.ink);
    setImages(p.images);
    setUndo([]);
    setRedo([]);
    void updateNotebook(p.notebookId, { lastPageId: p.id }, false);
  }, []);

  // load the active page: from the in-memory flow cache, or fresh from the DB after flushing edits
  useEffect(() => {
    if (!pageId) return;
    const cached = pageCache.current.get(pageId);
    if (cached) {
      pageCache.current.delete(pageId);
      applyPage(cached);
      return;
    }
    let alive = true;
    void (async () => {
      await flushSaves();
      const p = await db.pages.get(pageId);
      if (!alive) return;
      if (!p) {
        setPageId(null);
        return;
      }
      applyPage(p);
    })();
    return () => {
      alive = false;
    };
  }, [pageId, applyPage]);

  // flush on leave
  useEffect(() => () => void flushSaves(), []);

  useLayoutEffect(() => {
    const el = desk.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setDeskW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [nb?.id]);

  const index = pages && page ? pages.findIndex((p) => p.id === page.id) : -1;
  const isChapterStart = !!(nb?.kind === 'book' && page?.chapterId && pages?.find((p) => p.chapterId === page.chapterId)?.id === page.id);
  const L = nb ? pageLayout(nb, page, { chapterStart: isChapterStart }) : null;
  const fit = L ? Math.min((deskW - 24) / L.w, 1.6) : 1;
  const scale = fit * zoom;

  const go = useCallback(
    (i: number) => {
      if (!pages || i < 0 || i >= pages.length) return;
      tap();
      setSlide(i > index ? 'next' : 'prev');
      setCaret(null);
      setPageId(pages[i].id);
      setParams((p) => {
        p.set('page', pages[i].id);
        return p;
      }, { replace: true });
      desk.current?.scrollTo({ top: 0 });
    },
    [pages, index, setParams],
  );

  /* ---------- ink history ---------- */
  const onInkBegin = () => {
    pendingSnap.current = { ink, images };
  };
  const onInkChange = (nextInk: InkItem[], nextImages: PlacedImage[]) => {
    if (pendingSnap.current) {
      const snap = pendingSnap.current;
      setUndo((u) => [...u.slice(-80), snap]);
      setRedo([]);
      pendingSnap.current = null;
    }
    setInk(nextInk);
    setImages(nextImages);
    if (page) queueSave(page.id, { ink: nextInk, images: nextImages });
  };
  const doUndo = () => {
    const prev = undo[undo.length - 1];
    if (!prev || !page) return;
    setRedo((r) => [...r, { ink, images }]);
    setUndo((u) => u.slice(0, -1));
    setInk(prev.ink);
    setImages(prev.images);
    queueSave(page.id, prev);
  };
  const doRedo = () => {
    const nxt = redo[redo.length - 1];
    if (!nxt || !page) return;
    setUndo((u) => [...u, { ink, images }]);
    setRedo((r) => r.slice(0, -1));
    setInk(nxt.ink);
    setImages(nxt.images);
    queueSave(page.id, nxt);
  };

  /* ---------- text ---------- */
  const onHtml = useCallback(
    (html: string) => {
      if (!page) return;
      latestHtml.current.set(page.id, html);
      queueSave(page.id, { html });
    },
    [page],
  );

  /**
   * Text no longer fits: carry the overflowing blocks to the next page (or a new one).
   * Runs synchronously so fast typing keeps its order; persistence goes through the WAL-backed autosave.
   */
  const onOverflow = (r: OverflowResult) => {
    if (!page || !pages || !nb) return;
    const i = pages.findIndex((p) => p.id === page.id);
    const next = pages[i + 1];
    let target: Page;
    if (next && (next.chapterId ?? null) === (page.chapterId ?? null)) {
      const base = latestHtml.current.get(next.id) ?? next.html ?? '';
      target = { ...next, html: r.html + base };
      queueSave(target.id, { html: target.html });
    } else {
      target = blankPage(nb.id, page.order + 1, { chapterId: page.chapterId ?? null, html: r.html });
      void insertPageObject(target).catch((e) => toast((e as Error).message, 'error'));
    }
    latestHtml.current.set(target.id, target.html);
    if (r.caret != null) {
      flow.current = { active: true, text: '' };
      // safety net: never leave typing captured if the next page fails to mount
      setTimeout(() => {
        if (flow.current.active) flow.current = { active: false, text: '' };
      }, 1500);
      pageCache.current.set(target.id, target);
      setCaret(r.caret);
      setSlide('next');
      setPageId(target.id);
    } else {
      toast(t('Text continued on the next page'));
    }
  };

  /* ---------- images ---------- */
  const insertImage = async () => {
    if (!page || !L) return;
    const f = await pickFile('image/*');
    if (!f) return;
    try {
      busy.start(t('Adding image…'));
      const { id: assetId, w, h } = await importImageFile(f, 'image');
      const maxW = L.w * 0.6;
      const k = Math.min(1, maxW / w, (L.h * 0.5) / h);
      const im: PlacedImage = { id: uid(), type: 'image', assetId, w: w * k, h: h * k, x: (L.w - w * k) / 2, y: Math.max(40, (L.h - h * k) / 3) };
      onInkBegin();
      onInkChange(ink, [...images, im]);
      setMode('draw');
      setToolState((s) => ({ ...s, tool: 'select' }));
      setSelectImage(im.id);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      busy.stop();
    }
  };

  /** Drop a sticker in the middle of the visible page, ready to move/resize/rotate. */
  const placeSticker = (st: PickedSticker) => {
    if (!page || !L) return;
    const w = Math.min(L.w * 0.32, 220);
    const h = (w * st.h) / Math.max(1, st.w);
    const im: PlacedImage = { id: uid(), type: 'image', kind: 'sticker', assetId: st.assetId, w, h, x: (L.w - w) / 2, y: Math.max(30, (L.h - h) / 2 - L.h * 0.1), rotation: 0 };
    onInkBegin();
    onInkChange(ink, [...images, im]);
    setMode('draw');
    setToolState((s) => ({ ...s, tool: 'select' }));
    setSelectImage(im.id);
    setSheet(null);
  };

  /* ---------- page actions ---------- */
  const newPage = async () => {
    if (!nb || !page) return;
    await flushSaves();
    const p = await addPage(nb.id, page.order);
    setSlide('next');
    setPageId(p.id);
    toast(t('Page added'), 'success');
  };
  const removePage = async () => {
    if (!page || !pages) return;
    if (!(await confirmDialog(t('Delete this page?'), t('Its text and drawings will be removed.'), { danger: true, confirm: t('Delete') }))) return;
    await flushSaves();
    const neighbour = pages[index + 1] ?? pages[index - 1];
    await deletePage(page.id);
    if (neighbour) setPageId(neighbour.id);
    else {
      // the only page was cleared instead of deleted — reload it
      const p = await db.pages.get(page.id);
      if (p) {
        setPage(p);
        setInk(p.ink);
        setImages(p.images);
        setRev((r) => r + 1);
      }
    }
    setSheet(null);
    toast(t('Page deleted'));
  };
  const dupPage = async () => {
    if (!page) return;
    await flushSaves();
    const p = await duplicatePage(page.id);
    if (p) setPageId(p.id);
    setSheet(null);
    toast(t('Page duplicated'), 'success');
  };
  const toggleBookmark = async () => {
    if (!page) return;
    const v = !page.bookmarked;
    setPage({ ...page, bookmarked: v });
    await savePage(page.id, { bookmarked: v });
    toast(v ? t('Page bookmarked') : t('Bookmark removed'));
  };
  const exportPage = async (share: boolean) => {
    if (!page || !nb) return;
    await flushSaves();
    busy.start(t('Rendering page…'));
    try {
      const blob = await exportPagePng(nb.id, page.id, settings.exportQuality, settings.exportIncludeBackground);
      await deliverFile(blob, `${nb.title} - page ${index + 1}.png`, { share, title: nb.title });
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      busy.stop();
      setSheet(null);
    }
  };

  /* ---------- swipe between pages (typing mode) ---------- */
  const onTouchStart = (e: React.TouchEvent) => {
    if (mode !== 'type' || e.touches.length !== 1) return;
    swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || mode !== 'type') return;
    const dx = e.changedTouches[0].clientX - s.x;
    const dy = e.changedTouches[0].clientY - s.y;
    if (Date.now() - s.t < 450 && Math.abs(dx) > 90 && Math.abs(dy) < 50 && window.getSelection()?.isCollapsed !== false) {
      const rtl = document.documentElement.dir === 'rtl';
      go(index + ((dx < 0) !== rtl ? 1 : -1));
    }
  };

  const currentChapter = useMemo(() => chapters.find((c) => c.id === page?.chapterId), [chapters, page?.chapterId]);

  if (nb === undefined || !pages) return <div className="editor" />;
  if (nb === null || (nb && nb.trashedAt)) {
    return (
      <div className="screen no-nav">
        <p>{t('This notebook no longer exists.')}</p>
        <button className="btn btn-primary" onClick={() => nav('/')}>
          {t('Go home')}
        </button>
      </div>
    );
  }

  return (
    <div className={`editor mode-${mode}`} data-testid="editor">
      <header className="editor-top">
        <button
          className="icon-btn"
          onClick={async () => {
            await flushSaves();
            nav(-1);
          }}
          aria-label={t('Back')}
          data-testid="editor-back"
        >
          <ArrowLeft size={20} />
        </button>
        <button
          className="editor-title"
          onClick={async () => {
            const name = await promptDialog(t('Rename'), nb.title);
            if (name?.trim()) await updateNotebook(nb.id, { title: name.trim() });
          }}
        >
          <span className="ellipsis bold">{nb.title}</span>
          <span className="xs muted ellipsis">{currentChapter ? currentChapter.title : nb.kind === 'book' ? t('Book') : t('Notebook')}</span>
        </button>
        <SaveBadge />
        {nb.kind === 'book' && (
          <>
            <button className="icon-btn" onClick={() => setSheet('chapters')} aria-label={t('Chapters')} data-testid="chapters-btn">
              <ListTree size={19} />
            </button>
            <button
              className="icon-btn"
              onClick={async () => {
                await flushSaves();
                nav(`/book/${nb.id}?page=${Math.max(0, index)}`);
              }}
              aria-label={t('Read book')}
              data-testid="read-btn"
            >
              <BookOpen size={19} />
            </button>
          </>
        )}
        <button className="icon-btn" onClick={() => setSheet('menu')} aria-label={t('More')} data-testid="editor-menu">
          <MoreHorizontal size={20} />
        </button>
      </header>

      <div className="editor-desk" ref={desk} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {page && L && (
          <div className={`page-stage slide-${slide}`} key={page.id} style={{ width: L.w * scale, height: L.h * scale }}>
            <div className={`page editing ${L.themeClass} ${L.dark ? 'is-dark' : ''}`} style={{ width: L.w, height: L.h, transform: `scale(${scale})` }}>
              <PaperLayers paper={L.paper} w={L.w} h={L.h} />
              <ImageLayer images={images} layer="under" />
              <RichText
                key={`${page.id}:${rev}`}
                flow={flow}
                html={page.html}
                editable={mode === 'type'}
                placeholder={index === 0 ? t('Start writing…') : ''}
                textBox={L.textBox}
                textVars={L.textVars}
                className={isChapterStart ? 'chapter-start' : ''}
                autoFlow={settings.autoFlow}
                initialCaret={caret}
                onChange={onHtml}
                onReady={setEditor}
                onOverflow={onOverflow}
                onFull={() => toast(t('This page is full — the last paragraph is too long to move. Add a new page to continue.'))}
              />
              <ImageLayer images={images} layer="over" />
              <InkLayer
                w={L.w}
                h={L.h}
                active={mode === 'draw'}
                items={ink}
                images={images}
                tool={tool}
                penOnly={settings.penOnly}
                selectImageId={selectImage}
                onBegin={onInkBegin}
                onChange={onInkChange}
                onPan={(dx, dy) => desk.current?.scrollBy(dx, dy)}
                onPinch={(f) => setZoom((z) => Math.min(3, Math.max(0.5, z * f)))}
              />
              {page.bookmarked && <div className="page-ribbon" aria-label={t('Bookmarked')} />}
              {nb.kind === 'book' && <div className="page-number">{index + 1}</div>}
              {isChapterStart && <ChapterHead nb={nb} L={L} title={currentChapter?.title} number={chapters.findIndex((c) => c.id === page.chapterId) + 1} />}
            </div>
          </div>
        )}
      </div>

      <div className="editor-bottom">
        {mode === 'type' && editor && <TextToolbar editor={editor} />}
        {mode === 'draw' && (
          <DrawToolbar
            tool={tool}
            setTool={(p) => setToolState((s) => ({ ...s, ...p }))}
            canUndo={undo.length > 0}
            canRedo={redo.length > 0}
            onUndo={doUndo}
            onRedo={doRedo}
            onImage={insertImage}
            onSticker={() => setSheet('stickers')}
            penOnly={settings.penOnly}
            setPenOnly={(v) => setSettings({ penOnly: v })}
          />
        )}
        <div className="editor-nav">
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m);
              setSelectImage(null);
              if (m === 'draw') editor?.commands.blur();
            }}
            options={[
              { id: 'type', label: <><Keyboard size={17} /> <span className="hide-xs">{t('Type')}</span></> },
              { id: 'draw', label: <><PenLine size={17} /> <span className="hide-xs">{t('Draw')}</span></> },
            ]}
          />
          <div className="spacer" />
          <button className="icon-btn sm" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} aria-label={t('Zoom out')}>
            <ZoomOut size={17} />
          </button>
          <button className="icon-btn sm" onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} aria-label={t('Zoom in')}>
            <ZoomIn size={17} />
          </button>
          <button className="icon-btn sm" onClick={() => go(index - 1)} disabled={index <= 0} aria-label={t('Previous page')} data-testid="prev-page">
            <ChevronLeft size={19} />
          </button>
          <button className="page-indicator" onClick={() => nav(`/pages/${nb.id}`)} data-testid="page-indicator">
            {index + 1} / {pages.length}
          </button>
          <button className="icon-btn sm" onClick={() => (index >= pages.length - 1 ? newPage() : go(index + 1))} aria-label={index >= pages.length - 1 ? t('Add page') : t('Next page')} data-testid="next-page">
            {index >= pages.length - 1 ? <Plus size={19} /> : <ChevronRight size={19} />}
          </button>
        </div>
      </div>

      {opening && (
        <div className="open-anim" aria-hidden>
          <div className="open-anim-cover">
            <CoverArt cover={nb.cover} title={nb.title} author={nb.author} kind={nb.kind} width={180} />
          </div>
        </div>
      )}

      <Sheet open={sheet === 'menu'} onClose={() => setSheet(null)} title={t('Page {n}', { n: index + 1 })} testId="page-menu">
        <div className="menu-list">
          <button className="menu-item" onClick={() => void newPage().then(() => setSheet(null))} data-testid="menu-add-page">
            <Plus size={20} /> {t('Add page after this')}
          </button>
          <button className="menu-item" onClick={dupPage}>
            <Copy size={20} /> {t('Duplicate page')}
          </button>
          <button className="menu-item" onClick={toggleBookmark}>
            <Bookmark size={20} fill={page?.bookmarked ? 'currentColor' : 'none'} /> {page?.bookmarked ? t('Remove bookmark') : t('Bookmark page')}
          </button>
          <button className="menu-item" onClick={() => setSheet('paper')} data-testid="menu-page-design">
            <Palette size={20} /> {t('Paper & background')}
          </button>
          <button className="menu-item" onClick={() => void insertImage().then(() => setSheet(null))}>
            <ImagePlus size={20} /> {t('Insert image')}
          </button>
          <button className="menu-item" onClick={() => setSheet('stickers')} data-testid="menu-stickers">
            <Smile size={20} /> {t('Add sticker')}
          </button>
          <button className="menu-item" onClick={() => setSheet('find')}>
            <Search size={20} /> {t('Find in notebook')}
          </button>
          <button
            className="menu-item"
            onClick={async () => {
              await flushSaves();
              nav(`/pages/${nb.id}`);
            }}
          >
            <LayoutGrid size={20} /> {t('All pages')}
          </button>
          <button className="menu-item" onClick={() => exportPage(false)}>
            <FileImage size={20} /> {t('Save page as image')}
          </button>
          <button className="menu-item" onClick={() => exportPage(true)}>
            <Share2 size={20} /> {t('Share page')}
          </button>
          <button
            className="menu-item"
            onClick={async () => {
              await flushSaves();
              setSheet('export');
            }}
            data-testid="menu-export"
          >
            <Download size={20} /> {nb.kind === 'book' ? t('Export book as PDF') : t('Export notebook as PDF')}
          </button>
          <button className="menu-item" onClick={() => nav(nb.kind === 'book' ? `/design-book/${nb.id}` : `/customize/${nb.id}`)} data-testid="menu-customize">
            <Palette size={20} /> {nb.kind === 'book' ? t('Book design') : t('Customize notebook')}
          </button>
          <button className="menu-item danger" onClick={removePage}>
            <Trash2 size={20} /> {t('Delete page')}
          </button>
        </div>
      </Sheet>

      {page && sheet === 'paper' && (
        <PageDesignSheet
          page={page}
          notebookPaper={nb.paper}
          onClose={() => setSheet(null)}
          onApply={async (paper, scope) => {
            if (scope === 'page') {
              await savePage(page.id, { paper });
              setPage({ ...page, paper });
            } else {
              await updateNotebook(nb.id, { paper });
              await savePage(page.id, { paper: null });
              setPage({ ...page, paper: null });
            }
            toast(t('Design applied'), 'success');
            setSheet(null);
          }}
        />
      )}

      {sheet === 'find' && (
        <FindSheet
          notebookId={nb.id}
          onClose={() => setSheet(null)}
          onJump={(pid) => {
            setSheet(null);
            setPageId(pid);
          }}
        />
      )}

      <ChaptersSheet
        open={sheet === 'chapters'}
        onClose={() => setSheet(null)}
        notebookId={nb.id}
        chapters={chapters}
        pages={pages}
        currentPage={page ?? undefined}
        onJump={(_, pid) => pid && setPageId(pid)}
      />
      <StickerPicker open={sheet === 'stickers'} onClose={() => setSheet(null)} onPick={placeSticker} />
      {sheet === 'export' && <ExportSheet notebook={nb} onClose={() => setSheet(null)} />}
    </div>
  );
}

function PageDesignSheet({ page, notebookPaper, onClose, onApply }: { page: Page; notebookPaper: PaperSettings; onClose: () => void; onApply: (p: PaperSettings, scope: 'page' | 'all') => void }) {
  const [paper, setPaper] = useState<PaperSettings>(page.paper ?? notebookPaper);
  const [scope, setScope] = useState<'page' | 'all'>('page');
  return (
    <Sheet open onClose={onClose} title={t('Paper & background')} testId="page-design">
      <Segmented
        value={scope}
        onChange={setScope}
        options={[
          { id: 'page', label: t('This page') },
          { id: 'all', label: t('Whole notebook') },
        ]}
      />
      <div className="label" style={{ margin: '18px 0 10px' }}>
        {t('Paper')}
      </div>
      <div className="h-scroll paper-scroll">
        {PAPERS.map((p) => (
          <PaperSwatch key={p.id} paper={{ type: p.id, background: paper.background }} label={t(p.name)} selected={paper.type === p.id} onClick={() => setPaper({ ...paper, type: p.id })} />
        ))}
      </div>
      <div className="label" style={{ margin: '12px 0 10px' }}>
        {t('Background')}
      </div>
      <BackgroundPicker value={paper.background} paperType={paper.type} onChange={(b) => setPaper({ ...paper, background: b })} />
      <button className="btn btn-primary block" style={{ marginTop: 20 }} onClick={() => onApply(paper, scope)} data-testid="apply-design">
        {scope === 'page' ? t('Apply to this page') : t('Apply to all pages')}
      </button>
    </Sheet>
  );
}

function FindSheet({ notebookId, onClose, onJump }: { notebookId: string; onClose: () => void; onJump: (pageId: string) => void }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Page[]>([]);
  useEffect(() => {
    const tm = setTimeout(() => void searchNotebook(notebookId, q).then(setRes), 200);
    return () => clearTimeout(tm);
  }, [q, notebookId]);
  return (
    <Sheet open onClose={onClose} title={t('Find in notebook')}>
      <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search this notebook…')} />
      <div className="list" style={{ marginTop: 14 }}>
        {res.map((p) => (
          <button key={p.id} className="list-row" onClick={() => onJump(p.id)}>
            <span className="ico" style={{ background: 'var(--k-blue-soft)' }}>
              {p.order + 1}
            </span>
            <span className="grow">
              <span className="small">{makeSnippet(p.text, q)}</span>
            </span>
          </button>
        ))}
        {q && res.length === 0 && <div className="list-row muted">{t('No matches')}</div>}
      </div>
    </Sheet>
  );
}
