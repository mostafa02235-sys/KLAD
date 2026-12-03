import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Copy, FilePlus2, LayoutGrid, List, Pin, RotateCcw, Search, Star, Trash2 } from 'lucide-react';
import { useApp, toast } from '../store/app';
import { useNoteTags, useNotes, type NoteFilter } from '../db/hooks';
import { NoteCard } from '../components/NoteCard';
import { EmptyState, Segmented, Sheet, confirmDialog } from '../components/ui';
import { newNoteAndOpen } from '../components/CreateSheet';
import { deleteNoteForever, duplicateNote, noteTitle, restoreNote, trashNote, updateNoteMeta } from '../db/notes';
import { t } from '../i18n';
import type { Note } from '../types';

export function NoteActions({ note, onClose }: { note: Note | null; onClose: () => void }) {
  if (!note) return null;
  const trashed = note.trashedAt != null;
  const run = async (fn: () => Promise<unknown>, msg?: string) => {
    await fn();
    if (msg) toast(msg, 'success');
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={noteTitle(note) || t('Untitled note')} testId="note-actions">
      <div className="menu-list">
        {trashed ? (
          <>
            <button className="menu-item" onClick={() => run(() => restoreNote(note.id), t('Restored'))}>
              <RotateCcw size={20} /> {t('Restore')}
            </button>
            <button
              className="menu-item danger"
              onClick={async () => {
                if (await confirmDialog(t('Delete forever?'), t('This cannot be undone.'), { danger: true, confirm: t('Delete') })) await run(() => deleteNoteForever(note.id), t('Deleted'));
              }}
            >
              <Trash2 size={20} /> {t('Delete forever')}
            </button>
          </>
        ) : (
          <>
            <button className="menu-item" onClick={() => run(() => updateNoteMeta(note.id, { favorite: !note.favorite }))}>
              <Star size={20} fill={note.favorite ? 'currentColor' : 'none'} /> {note.favorite ? t('Remove from favorites') : t('Add to favorites')}
            </button>
            <button className="menu-item" onClick={() => run(() => updateNoteMeta(note.id, { pinned: !note.pinned }))}>
              <Pin size={20} /> {note.pinned ? t('Unpin') : t('Pin to top')}
            </button>
            <button className="menu-item" onClick={() => run(() => duplicateNote(note.id), t('Duplicated'))}>
              <Copy size={20} /> {t('Duplicate')}
            </button>
            <button className="menu-item danger" onClick={() => run(() => trashNote(note.id), t('Moved to trash'))}>
              <Trash2 size={20} /> {t('Move to trash')}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function NotesLibrary() {
  const nav = useNavigate();
  const { settings, setSettings } = useApp();
  const tags = useNoteTags();
  const [chip, setChip] = useState('all');
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState<Note | null>(null);
  const filter: NoteFilter = useMemo(() => (chip === 'favorites' ? { favorites: true } : chip === 'trash' ? { trashed: true } : chip.startsWith('tag:') ? { tag: chip.slice(4) } : {}), [chip]);
  const all = useNotes(filter, settings.librarySort);
  const notes = q.trim() ? all?.filter((n) => (n.title + ' ' + n.text).toLowerCase().includes(q.trim().toLowerCase())) : all;
  return (
    <div className="screen notes-lib" data-testid="notes-library">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="title">{t('Normal Notes')}</h1>
        <Segmented
          value={settings.libraryView}
          onChange={(v) => setSettings({ libraryView: v })}
          options={[
            { id: 'grid', label: <LayoutGrid size={16} aria-label={t('Grid view')} /> },
            { id: 'list', label: <List size={16} aria-label={t('List view')} /> },
          ]}
        />
      </div>
      <div className="search" style={{ marginBottom: 12 }}>
        <Search size={20} />
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search notes…')} data-testid="notes-search" />
      </div>
      <div className="chips scroll" style={{ marginBottom: 16 }}>
        <button className={`chip ${chip === 'all' ? 'on' : ''}`} onClick={() => setChip('all')}>
          {t('All')}
        </button>
        <button className={`chip ${chip === 'favorites' ? 'on' : ''}`} onClick={() => setChip('favorites')} data-testid="notes-chip-favorites">
          <Star size={14} /> {t('Favorites')}
        </button>
        {tags.map((tg) => (
          <button key={tg} className={`chip ${chip === `tag:${tg}` ? 'on' : ''}`} onClick={() => setChip(`tag:${tg}`)} data-testid={`notes-tag-${tg}`}>
            #{tg}
          </button>
        ))}
        <button className={`chip ${chip === 'trash' ? 'on' : ''}`} onClick={() => setChip('trash')}>
          <Trash2 size={14} /> {t('Trash')}
        </button>
      </div>
      {notes && notes.length === 0 ? (
        <EmptyState
          title={chip === 'all' && !q ? t('No notes yet') : t('No matches')}
          text={chip === 'all' && !q ? t('Quick thoughts, lists and checklists live here.') : undefined}
          mood={chip === 'all' ? 'wow' : 'sleepy'}
          action={
            chip === 'all' && (
              <button className="btn btn-coral" onClick={() => newNoteAndOpen(nav)}>
                <FilePlus2 size={18} /> {t('New note')}
              </button>
            )
          }
        />
      ) : (
        <div className={settings.libraryView === 'grid' ? 'note-grid' : 'note-list'}>
          {notes?.map((n) => (
            <NoteCard key={n.id} note={n} view={settings.libraryView} onMore={setMenu} />
          ))}
        </div>
      )}
      {chip !== 'trash' && (
        <button className="fab" onClick={() => newNoteAndOpen(nav)} data-testid="fab-new-note">
          <FilePlus2 size={22} /> {t('New note')}
        </button>
      )}
      <NoteActions note={menu} onClose={() => setMenu(null)} />
    </div>
  );
}
