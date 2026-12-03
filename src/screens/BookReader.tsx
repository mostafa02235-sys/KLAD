import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Hash, ListTree, Palette, PenLine, X } from 'lucide-react';
import { useChapters, useNotebook, usePages } from '../db/hooks';
import { markOpened } from '../db/repo';
import { PageView, pageLayout } from '../components/PageView';
import { PaperLayers } from '../components/Paper';
import { CoverArt } from '../components/CoverArt';
import { BookBack, Book3D } from '../components/BookCover';
import { ChaptersSheet } from '../components/ChaptersSheet';
import { promptDialog } from '../components/ui';
import { fontCss } from '../design/library';
import { t } from '../i18n';
import { tap } from '../lib/native';
import type { Chapter, Notebook, Page } from '../types';

type Flip = { dir: 'next' | 'prev'; angle: number; animate: boolean; target?: number } | null;

function useViewport() {
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

function heads(pages: Page[], chapters: Chapter[]) {
  const titles = new Map(chapters.map((c) => [c.id, c.title]));
  const numbers = new Map(chapters.map((c, i) => [c.id, i + 1]));
  const seen = new Set<string>();
  return pages.map((p) => {
    const start = !!p.chapterId && !seen.has(p.chapterId);
    if (p.chapterId) seen.add(p.chapterId);
    return { head: p.chapterId ? titles.get(p.chapterId) : undefined, start, number: p.chapterId ? numbers.get(p.chapterId) : undefined };
  });
}

export function BookReader() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const nb = useNotebook(id);
  const pages = usePages(id);
  const chapters = useChapters(id) ?? [];
  const vp = useViewport();
  const startPage = params.get('page');
  const [phase, setPhase] = useState<'closed' | 'opening' | 'open'>(startPage ? 'open' : 'closed');
  const [face, setFace] = useState<'front' | 'back' | '3d'>('front');
  const [cur, setCur] = useState(startPage ? Number(startPage) || 0 : 0);
  const [flip, setFlip] = useState<Flip>(null);
  const [chromeOn, setChromeOn] = useState(true);
  const [chaptersOpen, setChaptersOpen] = useState(false);
  const drag = useRef<{ x: number; y: number; t: number; dir?: 'next' | 'prev' } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) void markOpened(id);
  }, [id]);

  const n = pages?.length ?? 0;
  const L = nb ? pageLayout(nb) : null;
  const availW = vp.w - 24;
  const availH = vp.h - 150;
  const single = L ? Math.min(availW / L.w, availH / L.h) : 1;
  const dbl = L ? Math.min(availW / (2 * L.w), availH / L.h) : 1;
  const spread = !!L && vp.w >= 640 && dbl >= single * 0.75;
  const k = spread ? dbl : single;
  const pw = L ? L.w * k : 0;
  const ph = L ? L.h * k : 0;
  const s = spread ? Math.ceil(cur / 2) : cur; // spread index or page index
  const maxPos = spread ? Math.ceil(n / 2) : n - 1;

  const info = pages ? heads(pages, chapters) : [];

  const renderPage = (idx: number, key?: string) => {
    if (!nb || !L || !pages) return null;
    const inner: CSSProperties = { transform: `scale(${k})`, transformOrigin: '0 0' };
    if (idx < 0 || idx >= n) {
      return (
        <div className="reader-page blank" key={key} style={{ width: pw, height: ph }}>
          <div style={{ ...inner, width: L.w, height: L.h, position: 'relative' }}>
            <PaperLayers paper={{ type: nb.paper.type === 'dark' ? 'dark' : 'cream', background: { kind: 'none' } }} w={L.w} h={L.h} />
            {idx >= n && n > 0 && <div className="the-end" style={{ fontFamily: fontCss(nb.cover.font) }}>{t('The End')}</div>}
          </div>
        </div>
      );
    }
    return (
      <div className="reader-page" key={key} style={{ width: pw, height: ph }}>
        <div style={inner}>
          <PageView notebook={nb} page={pages[idx]} pageNumber={idx + 1} runningHead={info[idx]?.head} chapterStart={info[idx]?.start} chapterNumber={info[idx]?.number} side={spread ? (idx % 2 === 0 ? 'right' : 'left') : 'right'} />
        </div>
      </div>
    );
  };

  /* ---------- navigation ---------- */
  const canNext = s < maxPos;
  const canPrev = s > 0;
  const commit = useCallback(
    (dir: 'next' | 'prev') => {
      setCur((c) => {
        if (spread) {
          const sp = Math.ceil(c / 2) + (dir === 'next' ? 1 : -1);
          return Math.max(0, sp * 2);
        }
        return Math.max(0, Math.min(n - 1, c + (dir === 'next' ? 1 : -1)));
      });
      setFlip(null);
    },
    [spread, n],
  );

  const animateTo = (dir: 'next' | 'prev', fromAngle: number) => {
    setFlip({ dir, angle: fromAngle, animate: false });
    requestAnimationFrame(() => requestAnimationFrame(() => setFlip({ dir, angle: dir === 'next' ? -180 : 0, animate: true })));
  };

  const next = () => {
    if (flip || !canNext) return;
    tap();
    animateTo('next', 0);
  };
  const prev = () => {
    if (flip || !canPrev) return;
    tap();
    animateTo('prev', -180);
  };

  const jump = (pageIdx: number) => {
    setFlip(null);
    setCur(Math.max(0, Math.min(n - 1, pageIdx)));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== 'open') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') next();
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ---------- drag to flip ---------- */
  const leafW = pw;
  const onDown = (e: React.PointerEvent) => {
    if (flip?.animate) return;
    drag.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.dir) {
      if (Math.abs(dx) < 10) return;
      const dir = dx < 0 ? 'next' : 'prev';
      if ((dir === 'next' && !canNext) || (dir === 'prev' && !canPrev)) return;
      d.dir = dir;
    }
    const p = Math.min(1, Math.max(0, Math.abs(dx) / (leafW * 1.5)));
    setFlip({ dir: d.dir, angle: d.dir === 'next' ? -180 * p : -180 * (1 - p), animate: false });
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.dir) {
      // a tap: edges turn pages, middle toggles the controls
      const r = stage.current!.getBoundingClientRect();
      const fx = (e.clientX - r.left) / r.width;
      if (fx > 0.62) next();
      else if (fx < 0.38) prev();
      else setChromeOn((v) => !v);
      return;
    }
    const p = Math.abs(dx) / (leafW * 1.5);
    const fast = Math.abs(dx) / Math.max(1, Date.now() - d.t) > 0.5;
    const complete = p > 0.3 || fast;
    tap();
    if (complete) setFlip({ dir: d.dir, angle: d.dir === 'next' ? -180 : 0, animate: true });
    else setFlip({ dir: d.dir, angle: d.dir === 'next' ? 0 : -180, animate: true, target: -1 });
  };
  const onLeafEnd = () => {
    if (!flip) return;
    if (flip.target === -1) setFlip(null);
    else commit(flip.dir);
  };

  if (!nb || !pages || !L) return <div className="reader" />;

  /* ---------- closed cover ---------- */
  if (phase !== 'open') {
    const coverW = Math.min(vp.w * 0.62, 300, (vp.h - 300) / 1.42);
    const open = () => {
      if (phase !== 'closed') return;
      tap('medium');
      setFace('front');
      setPhase('opening');
      setTimeout(() => setPhase('open'), 950);
    };
    return (
      <div className="reader reader-closed" data-testid="reader-cover">
        <div className="reader-top">
          <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
            <ArrowLeft size={20} />
          </button>
          <div className="spacer" />
          <button className="icon-btn" onClick={() => nav(`/design-book/${nb.id}`)} aria-label={t('Book design')} data-testid="reader-design">
            <Palette size={19} />
          </button>
          <button className="icon-btn" onClick={() => nav(`/edit/${nb.id}`)} aria-label={t('Write & edit')}>
            <PenLine size={19} />
          </button>
        </div>
        <div className="reader-cover-wrap">
          {face === 'front' || phase === 'opening' ? (
            <button className={`reader-cover ${phase === 'opening' ? 'opening' : ''}`} onClick={open} aria-label={t('Open book')} style={{ width: coverW }}>
              <div className="reader-cover-inside" style={{ width: coverW, height: coverW * 1.42 }} />
              <div className="reader-cover-front">
                <CoverArt cover={nb.cover} title={nb.title} author={nb.author} kind="book" width={coverW} />
              </div>
            </button>
          ) : face === 'back' ? (
            <BookBack cover={nb.cover} book={nb} width={coverW} />
          ) : (
            <Book3D cover={nb.cover} book={nb} width={coverW * 0.85} />
          )}
        </div>
        <div className="reader-face-toggle">
          <div className="segmented">
            {(['front', 'back', '3d'] as const).map((f) => (
              <button key={f} className={face === f ? 'on' : ''} onClick={() => setFace(f)} data-testid={`face-${f}`}>
                {t({ front: 'Front', back: 'Back', '3d': '3D' }[f])}
              </button>
            ))}
          </div>
        </div>
        <div className={`reader-info ${phase === 'opening' ? 'fade' : ''}`}>
          <h1 style={{ fontFamily: fontCss(nb.cover.font) }}>{nb.title}</h1>
          {nb.author && <div className="text-2 bold">{t('by {a}', { a: nb.author })}</div>}
          {nb.description && <p className="text-2 small" style={{ marginTop: 8 }}>{nb.description}</p>}
          <div className="small muted" style={{ marginTop: 6 }}>
            {t('{n} pages', { n })} · {t('{c} chapters', { c: chapters.length })}
          </div>
          <button
            className="btn btn-coral"
            style={{ marginTop: 16 }}
            onClick={open}
            data-testid="open-book"
          >
            <BookOpen size={20} /> {t('Open book')}
          </button>
        </div>
      </div>
    );
  }

  /* ---------- open book ---------- */
  // which page indices are visible in each slot
  let left = -99;
  let right: number;
  let front = -99;
  let back = -99;
  if (spread) {
    const L0 = 2 * s - 1;
    const R0 = 2 * s;
    left = L0;
    right = R0;
    if (flip?.dir === 'next') {
      front = R0;
      back = R0 + 1;
      right = R0 + 2;
    } else if (flip?.dir === 'prev') {
      front = R0 - 2;
      back = R0 - 1;
      left = R0 - 3;
    }
  } else {
    right = s;
    if (flip?.dir === 'next') {
      front = s;
      right = s + 1;
    } else if (flip?.dir === 'prev') {
      front = s - 1;
    }
  }
  const angle = flip?.angle ?? 0;
  const shade = Math.sin((Math.abs(angle) * Math.PI) / 180);
  const pageLabel = spread ? [2 * s - 1, 2 * s].filter((i) => i >= 0 && i < n).map((i) => i + 1).join('–') : String(s + 1);
  const currentHead = info[Math.min(n - 1, Math.max(0, spread ? 2 * s : s))]?.head;

  return (
    <div className={`reader reader-open ${chromeOn ? '' : 'chrome-off'}`} data-testid="reader">
      <div className="reader-top">
        <button className="icon-btn" onClick={() => setPhase('closed')} aria-label={t('Close book')} data-testid="close-book">
          <X size={20} />
        </button>
        <div className="reader-title">
          <div className="bold ellipsis">{nb.title}</div>
          <div className="xs ellipsis" style={{ opacity: 0.7 }}>
            {currentHead ?? nb.author}
          </div>
        </div>
        <button className="icon-btn" onClick={() => setChaptersOpen(true)} aria-label={t('Chapters')} data-testid="reader-chapters">
          <ListTree size={19} />
        </button>
        <button className="icon-btn" onClick={() => nav(`/edit/${nb.id}?page=${pages[Math.min(n - 1, Math.max(0, spread ? 2 * s - 1 : s))]?.id ?? ''}`)} aria-label={t('Write & edit')} data-testid="reader-edit">
          <PenLine size={19} />
        </button>
      </div>

      <div className="reader-stage" ref={stage} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className={`book ${spread ? 'spread' : 'single'}`} style={{ width: spread ? pw * 2 : pw, height: ph }} data-testid="book" data-page={s}>
          {spread && <div className="book-left">{renderPage(left, `l${left}`)}</div>}
          <div className="book-right">{renderPage(right, `r${right}`)}</div>
          {spread && <div className="book-gutter" />}
          {flip && (
            <>
              <div className="flip-shadow" style={{ opacity: shade * 0.35, left: spread ? pw : 0, width: pw }} />
              <div className="leaf" style={{ ['--p' as string]: Math.abs(angle) / 180, left: spread ? pw : 0, width: pw, height: ph, transform: `rotateY(${angle}deg)`, transition: flip.animate ? 'transform .55s cubic-bezier(.3,.7,.3,1)' : 'none' }} onTransitionEnd={onLeafEnd}>
                <div className="leaf-face front">
                  {renderPage(front, `f${front}`)}
                  <div className="leaf-shade" style={{ opacity: shade * 0.45 }} />
                </div>
                <div className="leaf-face back">
                  {spread ? renderPage(back, `b${back}`) : <div className="leaf-reverse" style={{ width: pw, height: ph }} />}
                  <div className="leaf-shade rev" style={{ opacity: shade * 0.35 }} />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="reader-bottom">
        <button className="icon-btn" onClick={prev} disabled={!canPrev} aria-label={t('Previous page')} data-testid="reader-prev">
          <ChevronLeft size={22} />
        </button>
        <input
          type="range"
          className="reader-slider"
          min={0}
          max={Math.max(0, n - 1)}
          value={Math.min(n - 1, spread ? Math.max(0, 2 * s - 1) : s)}
          onChange={(e) => jump(Number(e.target.value))}
          aria-label={t('Jump to page')}
        />
        <button
          className="page-indicator"
          onClick={async () => {
            const v = await promptDialog(t('Go to page'), '', { placeholder: `1–${n}`, confirm: t('Go') });
            const num = Number(v);
            if (v && num >= 1 && num <= n) jump(num - 1);
          }}
          data-testid="reader-page-label"
        >
          <Hash size={13} /> {pageLabel} / {n}
        </button>
        <button
          className="icon-btn"
          onClick={() => {
            if (canNext) next();
            else {
              setFace('back');
              setPhase('closed');
            }
          }}
          aria-label={canNext ? t('Next page') : t('Close book')}
          data-testid="reader-next"
        >
          <ChevronRight size={22} />
        </button>
      </div>

      <ChaptersSheet open={chaptersOpen} onClose={() => setChaptersOpen(false)} notebookId={nb.id} chapters={chapters} pages={pages} onJump={(i) => jump(i)} editable={false} />
    </div>
  );
}

export type { Notebook };
