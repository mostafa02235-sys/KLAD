import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DndContext, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, Bookmark, CheckCircle2, Circle, Copy, Download, FolderInput, GripVertical, Plus, Trash2, X } from 'lucide-react';
import { useNotebook, useNotebooks, usePages, useChapters } from '../db/hooks';
import { addPage, deletePage, duplicatePage, movePageToNotebook, reorderPages } from '../db/repo';
import { PageView, ScaledPage, pageLayout } from '../components/PageView';
import { CoverArt } from '../components/CoverArt';
import { ExportSheet } from '../components/NotebookActions';
import { Sheet, confirmDialog } from '../components/ui';
import { t } from '../i18n';
import { tap } from '../lib/native';
import { toast } from '../store/app';
import type { Notebook, Page } from '../types';

/** Renders the thumbnail only once it scrolls into view — keeps huge notebooks smooth. */
function LazyThumb({ nb, page, width }: { nb: Notebook; page: Page; width: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const L = pageLayout(nb, page);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} style={{ width, height: (L.h / L.w) * width }} className="thumb-frame">
      {visible && (
        <ScaledPage width={width} pageW={L.w} pageH={L.h}>
          <PageView notebook={nb} page={page} />
        </ScaledPage>
      )}
    </div>
  );
}

function SortableThumb({ nb, page, index, selecting, selected, onTap, chapterTitle }: { nb: Notebook; page: Page; index: number; selecting: boolean; selected: boolean; onTap: () => void; chapterTitle?: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id });
  return (
    <div ref={setNodeRef} className={`thumb ${isDragging ? 'dragging' : ''} ${selected ? 'sel' : ''}`} style={{ transform: CSS.Transform.toString(transform), transition }} data-testid="page-thumb">
      {chapterTitle && <div className="thumb-chapter ellipsis">{chapterTitle}</div>}
      <button className="thumb-btn" onClick={onTap} aria-label={t('Page {n}', { n: index + 1 })}>
        <LazyThumb nb={nb} page={page} width={140} />
        {page.bookmarked && <span className="thumb-bm"><Bookmark size={14} fill="currentColor" /></span>}
        {selecting && <span className="thumb-check">{selected ? <CheckCircle2 size={22} fill="var(--k-coral)" color="#fff" /> : <Circle size={22} color="#fff" />}</span>}
      </button>
      <div className="thumb-foot">
        <span className="bold small">{index + 1}</span>
        <span className="thumb-grip" {...attributes} {...listeners} aria-label={t('Drag to reorder')} data-testid="thumb-grip">
          <GripVertical size={16} />
        </span>
      </div>
    </div>
  );
}

export function PagesOverview() {
  const { id } = useParams();
  const nav = useNavigate();
  const nb = useNotebook(id);
  const pages = usePages(id);
  const chapters = useChapters(id) ?? [];
  const others = useNotebooks({}, 'title')?.filter((n) => n.id !== id) ?? [];
  const [order, setOrder] = useState<Page[]>([]);
  const [selecting, setSelecting] = useState(false);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [onlyBm, setOnlyBm] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }));

  useEffect(() => {
    if (pages) setOrder(pages);
  }, [pages]);

  if (!nb || !pages) return <div className="screen no-nav" />;
  const shown = onlyBm ? order.filter((p) => p.bookmarked) : order;
  const firstOfChapter = new Map<string, string>();
  order.forEach((p) => p.chapterId && !firstOfChapter.has(p.chapterId) && firstOfChapter.set(p.chapterId, p.id));
  const chapterTitle = (p: Page) => (p.chapterId && firstOfChapter.get(p.chapterId) === p.id ? chapters.find((c) => c.id === p.chapterId)?.title : undefined);

  const onDragEnd = async (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = order.findIndex((p) => p.id === e.active.id);
    const to = order.findIndex((p) => p.id === e.over!.id);
    const next = arrayMove(order, from, to);
    setOrder(next);
    tap('medium');
    await reorderPages(nb.id, next.map((p) => p.id));
  };
  const toggle = (pid: string) => {
    const s = new Set(sel);
    if (s.has(pid)) s.delete(pid);
    else s.add(pid);
    setSel(s);
  };
  const selected = order.filter((p) => sel.has(p.id));
  const done = () => {
    setSel(new Set());
    setSelecting(false);
  };

  return (
    <div className="screen no-nav pages-overview" data-testid="pages-overview">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="title row" style={{ gap: 12 }}>
          <CoverArt cover={nb.cover} title="" kind={nb.kind} width={34} />
          <div style={{ minWidth: 0 }}>
            <h1 className="ellipsis" style={{ fontSize: 22 }}>
              {nb.title}
            </h1>
            <div className="xs muted">{t('{n} pages', { n: pages.length })}</div>
          </div>
        </div>
        <button className={`btn sm ${selecting ? 'btn-primary' : 'btn-soft'}`} onClick={() => (selecting ? done() : setSelecting(true))} data-testid="select-pages">
          {selecting ? t('Done') : t('Select')}
        </button>
      </div>
      <div className="chips" style={{ marginBottom: 16 }}>
        <button className={`chip ${!onlyBm ? 'on' : ''}`} onClick={() => setOnlyBm(false)}>
          {t('All pages')}
        </button>
        <button className={`chip ${onlyBm ? 'on' : ''}`} onClick={() => setOnlyBm(true)}>
          <Bookmark size={14} /> {t('Bookmarked')}
        </button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={shown.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div className="thumb-grid">
            {shown.map((p) => (
              <SortableThumb
                key={p.id}
                nb={nb}
                page={p}
                index={order.indexOf(p)}
                selecting={selecting}
                selected={sel.has(p.id)}
                chapterTitle={chapterTitle(p)}
                onTap={() => (selecting ? toggle(p.id) : nav(`/edit/${nb.id}?page=${p.id}`, { replace: true }))}
              />
            ))}
            {!selecting && !onlyBm && (
              <button
                className="thumb add-thumb"
                onClick={async () => {
                  const p = await addPage(nb.id);
                  toast(t('Page added'), 'success');
                  void p;
                }}
                data-testid="add-page-thumb"
              >
                <Plus size={28} />
                <span className="bold small">{t('Add page')}</span>
              </button>
            )}
          </div>
        </SortableContext>
      </DndContext>
      {!onlyBm && <p className="xs muted center" style={{ marginTop: 16 }}>{t('Drag the handle to reorder pages.')}</p>}

      {selecting && (
        <div className="selection-bar">
          <span className="bold">{t('{n} selected', { n: sel.size })}</span>
          <div className="spacer" />
          <button
            className="icon-btn"
            disabled={!sel.size}
            aria-label={t('Duplicate')}
            onClick={async () => {
              for (const p of selected) await duplicatePage(p.id);
              toast(t('Duplicated'), 'success');
              done();
            }}
          >
            <Copy size={18} />
          </button>
          <button className="icon-btn" disabled={!sel.size} aria-label={t('Move to another notebook')} onClick={() => setMoveOpen(true)}>
            <FolderInput size={18} />
          </button>
          <button className="icon-btn" disabled={!sel.size} aria-label={t('Export selected')} onClick={() => setExportOpen(true)}>
            <Download size={18} />
          </button>
          <button
            className="icon-btn"
            disabled={!sel.size}
            aria-label={t('Delete')}
            data-testid="delete-selected"
            onClick={async () => {
              if (!(await confirmDialog(t('Delete {n} pages?', { n: sel.size }), undefined, { danger: true, confirm: t('Delete') }))) return;
              for (const p of selected) await deletePage(p.id);
              toast(t('Pages deleted'));
              done();
            }}
          >
            <Trash2 size={18} />
          </button>
          <button className="icon-btn flat" onClick={done} aria-label={t('Cancel')}>
            <X size={18} />
          </button>
        </div>
      )}

      <Sheet open={moveOpen} onClose={() => setMoveOpen(false)} title={t('Move pages to…')}>
        {others.length === 0 && <p className="muted">{t('Create another notebook first.')}</p>}
        <div className="menu-list">
          {others.map((o) => (
            <button
              key={o.id}
              className="menu-item"
              onClick={async () => {
                for (const p of selected) await movePageToNotebook(p.id, o.id);
                toast(t('Moved {n} pages to {name}', { n: selected.length, name: o.title }), 'success');
                setMoveOpen(false);
                done();
              }}
            >
              <CoverArt cover={o.cover} title="" kind={o.kind} width={28} /> <span className="ellipsis">{o.title}</span>
            </button>
          ))}
        </div>
      </Sheet>
      {exportOpen && (
        <ExportSheet
          notebook={nb}
          pageIds={selected.map((p) => p.id)}
          onClose={() => {
            setExportOpen(false);
            done();
          }}
        />
      )}
    </div>
  );
}
