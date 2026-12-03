import { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pin, Star } from 'lucide-react';
import { notePreview, noteTitle } from '../db/notes';
import { timeAgo } from '../lib/format';
import { tap } from '../lib/native';
import { t } from '../i18n';
import type { Note } from '../types';

/** Modern document-style card — deliberately unlike the paper notebook covers. */
export const NoteCard = memo(function NoteCard({ note: n, view = 'grid', onMore }: { note: Note; view?: 'grid' | 'list'; onMore?: (n: Note) => void }) {
  const nav = useNavigate();
  const title = noteTitle(n) || t('Untitled note');
  const preview = notePreview(n);
  const open = () => {
    tap();
    if (n.trashedAt) onMore?.(n);
    else nav(`/note/${n.id}`);
  };
  return (
    <button
      className={`note-card ${view}`}
      style={{ ['--note-accent' as string]: n.color }}
      onClick={open}
      onContextMenu={(e) => {
        e.preventDefault();
        onMore?.(n);
      }}
      data-testid="note-card"
      data-title={title}
    >
      <span className="note-card-dot" />
      <span className="note-card-body">
        <span className="note-card-title">{title}</span>
        {preview && <span className="note-card-preview">{preview}</span>}
        <span className="note-card-foot">
          <span>{timeAgo(n.updatedAt)}</span>
          {n.tags.slice(0, 2).map((tg) => (
            <span key={tg} className="note-card-tag">
              #{tg}
            </span>
          ))}
          <span className="spacer" />
          {n.pinned && <Pin size={13} className="muted" />}
          {n.favorite && <Star size={14} className="fav-star" fill="currentColor" aria-label={t('Favorite')} />}
        </span>
      </span>
    </button>
  );
});
