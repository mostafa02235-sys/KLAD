import { memo, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, MoreHorizontal, NotebookPen, Star } from 'lucide-react';
import { CoverArt } from './CoverArt';
import { timeAgo } from '../lib/format';
import { tap } from '../lib/native';
import { t } from '../i18n';
import { TEMPLATE_MAP } from '../design/library';
import type { Notebook } from '../types';

export function useElementWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export function openPath(n: Notebook): string {
  return n.kind === 'book' ? `/book/${n.id}` : `/edit/${n.id}`;
}

export function typeLabel(n: Notebook): string {
  return t(TEMPLATE_MAP[n.template]?.name ?? (n.kind === 'book' ? 'Book' : 'Notebook'));
}

interface CardProps {
  notebook: Notebook;
  onMore?: (n: Notebook) => void;
  width?: number;
  view?: 'grid' | 'list';
}

export const NotebookCard = memo(function NotebookCard({ notebook: n, onMore, width, view = 'grid' }: CardProps) {
  const nav = useNavigate();
  const [ref, measured] = useElementWidth<HTMLDivElement>();
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const long = useRef(false);
  const open = () => {
    if (long.current) return;
    tap();
    if (n.trashedAt) onMore?.(n);
    else nav(openPath(n));
  };
  const pressStart = () => {
    long.current = false;
    pressTimer.current = setTimeout(() => {
      long.current = true;
      tap('medium');
      onMore?.(n);
    }, 520);
  };
  const pressEnd = () => pressTimer.current && clearTimeout(pressTimer.current);
  const meta = (
    <div className="nb-meta">
      <span>{timeAgo(n.updatedAt)}</span>
      <span className="dot">•</span>
      <span>{t('{n} pages', { n: n.pageCount })}</span>
    </div>
  );
  const handlers = {
    onClick: open,
    onPointerDown: pressStart,
    onPointerUp: pressEnd,
    onPointerLeave: pressEnd,
    onPointerCancel: pressEnd,
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      onMore?.(n);
    },
  };

  if (view === 'list') {
    return (
      <div className="nb-row" data-testid="notebook-card" data-title={n.title}>
        <button className="nb-row-main" {...handlers}>
          <CoverArt cover={n.cover} title="" kind={n.kind} width={52} />
          <div className="grow">
            <div className="t ellipsis">{n.title}</div>
            <div className="row" style={{ gap: 6 }}>
              <span className={`badge ${n.kind === 'book' ? 'b-book' : 'b-nb'}`}>
                {n.kind === 'book' ? <BookOpen size={12} /> : <NotebookPen size={12} />} {typeLabel(n)}
              </span>
            </div>
            {meta}
          </div>
        </button>
        {n.favorite && <Star size={18} className="fav-star" fill="currentColor" />}
        {onMore && (
          <button className="icon-btn sm flat" onClick={() => onMore(n)} aria-label={t('More options')}>
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>
    );
  }

  const w = width ?? measured;
  return (
    <div className="nb-card" ref={ref} style={width ? { width } : undefined} data-testid="notebook-card" data-title={n.title}>
      <button className="nb-cover-btn" {...handlers} aria-label={n.title}>
        {w > 0 && <CoverArt cover={n.cover} title={n.title} author={n.author} kind={n.kind} width={w} />}
        {n.favorite && (
          <span className="nb-fav">
            <Star size={14} fill="currentColor" />
          </span>
        )}
        <span className={`nb-kind ${n.kind === 'book' ? 'b-book' : 'b-nb'}`}>{n.kind === 'book' ? <BookOpen size={13} /> : <NotebookPen size={13} />}</span>
      </button>
      <div className="nb-info">
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="nb-title ellipsis">{n.title}</div>
          {meta}
        </div>
        {onMore && (
          <button className="icon-btn sm flat" onClick={() => onMore(n)} aria-label={t('More options')} data-testid="card-more">
            <MoreHorizontal size={18} />
          </button>
        )}
      </div>
    </div>
  );
});
