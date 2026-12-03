import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowDownUp, ArrowLeft, ChevronRight, Folder as FolderIcon, FolderPlus, LayoutGrid, List, MoreVertical, Pencil, Search, Trash2, FolderInput } from 'lucide-react';
import { useApp } from '../store/app';
import { useAllTags, useFolders, useNotebooks, useNotes, type LibraryFilter } from '../db/hooks';
import { NoteCard } from '../components/NoteCard';
import { NoteActions } from './Notes';
import type { Note } from '../types';
import { NotebookCard } from '../components/NotebookCard';
import { FolderTree, NotebookActions } from '../components/NotebookActions';
import { EmptyState, Segmented, Sheet, Swatches, confirmDialog, promptDialog } from '../components/ui';
import { Fab } from '../components/Nav';
import { createFolder, deleteFolder, emptyTrash, moveFolder, renameFolder } from '../db/repo';
import { BOOK_THEMES, TEMPLATES } from '../design/library';
import { t } from '../i18n';
import { toast } from '../store/app';
import type { Folder, ID, Notebook, Settings } from '../types';

const FOLDER_COLORS = ['#FF9A3D', '#FF6B4A', '#4C7DF0', '#7FB10B', '#A99BFF', '#FF8FB1', '#1FA585', '#8C8FA6'];

function SortMenu({ value, onChange }: { value: Settings['librarySort']; onChange: (v: Settings['librarySort']) => void }) {
  const [open, setOpen] = useState(false);
  const opts: { id: Settings['librarySort']; label: string }[] = [
    { id: 'edited', label: 'Last edited' },
    { id: 'opened', label: 'Last opened' },
    { id: 'created', label: 'Date created' },
    { id: 'title', label: 'Title (A–Z)' },
  ];
  return (
    <>
      <button className="icon-btn" onClick={() => setOpen(true)} aria-label={t('Sort')} data-testid="sort-btn">
        <ArrowDownUp size={19} />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('Sort by')}>
        <div className="menu-list">
          {opts.map((o) => (
            <button
              key={o.id}
              className={`menu-item ${value === o.id ? 'sel' : ''}`}
              onClick={() => {
                onChange(o.id);
                setOpen(false);
              }}
            >
              {t(o.label)}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}

export function Library({ kind }: { kind: 'notebook' | 'book' }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const folderId = params.get('folder');
  const { settings, setSettings } = useApp();
  const folders = useFolders() ?? [];
  const tags = useAllTags();
  const [chip, setChip] = useState<string>('all');
  const [menu, setMenu] = useState<Notebook | null>(null);
  const [folderMenu, setFolderMenu] = useState<Folder | null>(null);

  const filter: LibraryFilter = useMemo(() => {
    const f: LibraryFilter = { kind, folderId: chip === 'all' ? (folderId ?? null) : 'any' };
    if (chip === 'favorites') f.favorites = true;
    else if (chip === 'archived') f.archived = true;
    else if (chip.startsWith('tpl:')) f.template = chip.slice(4);
    else if (chip.startsWith('tag:')) f.tag = chip.slice(4);
    else if (chip.startsWith('theme:')) f.folderId = 'any';
    return f;
  }, [kind, folderId, chip]);
  let items = useNotebooks(filter, settings.librarySort);
  if (chip.startsWith('theme:') && items) items = items.filter((n) => n.theme === chip.slice(6));

  const current = folders.find((f) => f.id === folderId);
  const crumbs: Folder[] = [];
  for (let c = current; c; c = folders.find((f) => f.id === c!.parentId)) crumbs.unshift(c);
  const subfolders = chip === 'all' ? folders.filter((f) => f.parentId === (folderId ?? null)) : [];

  const openFolder = (id: ID | null) => {
    setChip('all');
    setParams(id ? { folder: id } : {});
  };
  const newFolder = async () => {
    const name = await promptDialog(t('New folder'), '', { placeholder: t('Folder name'), confirm: t('Create') });
    if (name?.trim()) {
      await createFolder(name, folderId, FOLDER_COLORS[folders.length % FOLDER_COLORS.length]);
      toast(t('Folder created'), 'success');
    }
  };

  const chips: { id: string; label: string }[] = [
    { id: 'all', label: t('All') },
    { id: 'favorites', label: t('Favorites') },
    ...(kind === 'notebook'
      ? TEMPLATES.filter((x) => x.kind === 'notebook').map((x) => ({ id: `tpl:${x.id}`, label: t(x.name.replace(' Notebook', '')) }))
      : BOOK_THEMES.map((x) => ({ id: `theme:${x.id}`, label: t(x.name) }))),
    ...tags.map((tg) => ({ id: `tag:${tg}`, label: `#${tg}` })),
    { id: 'archived', label: t('Archived') },
  ];

  return (
    <div className={`screen library ${kind === 'book' ? 'shelf-mode' : ''}`} data-testid={`library-${kind}`}>
      <div className="topbar">
        {current ? (
          <button className="icon-btn" onClick={() => openFolder(current.parentId)} aria-label={t('Back')}>
            <ArrowLeft size={20} />
          </button>
        ) : null}
        <div className="title">
          <h1 className="ellipsis">{current ? current.name : kind === 'book' ? t('My Books') : t('My Notebooks')}</h1>
          {crumbs.length > 0 && (
            <div className="crumbs">
              <button onClick={() => openFolder(null)}>{t('Library')}</button>
              {crumbs.map((c) => (
                <span key={c.id}>
                  <ChevronRight size={12} />
                  <button onClick={() => openFolder(c.id)}>{c.name}</button>
                </span>
              ))}
            </div>
          )}
        </div>
        <button className="icon-btn" onClick={() => nav('/search')} aria-label={t('Search')}>
          <Search size={19} />
        </button>
        <SortMenu value={settings.librarySort} onChange={(v) => setSettings({ librarySort: v })} />
      </div>

      <div className="row" style={{ marginBottom: 14 }}>
        <div className="chips scroll" style={{ flex: 1, margin: 0, padding: '2px 0 6px' }}>
          {chips.map((c) => (
            <button key={c.id} className={`chip ${chip === c.id ? 'on' : ''}`} onClick={() => setChip(c.id)} data-testid={`chip-${c.id}`}>
              {c.label}
            </button>
          ))}
        </div>
        <Segmented
          value={settings.libraryView}
          onChange={(v) => setSettings({ libraryView: v })}
          options={[
            { id: 'grid', label: <LayoutGrid size={16} aria-label={t('Grid view')} /> },
            { id: 'list', label: <List size={16} aria-label={t('List view')} /> },
          ]}
        />
      </div>

      {chip === 'all' && (
        <div className="folder-row">
          {subfolders.map((f) => (
            <div key={f.id} className="folder-card" style={{ ['--fc' as string]: f.color }}>
              <button className="folder-main" onClick={() => openFolder(f.id)} data-testid="folder-card">
                <FolderIcon size={26} color={f.color} fill={f.color} fillOpacity={0.35} />
                <span className="ellipsis bold">{f.name}</span>
              </button>
              <button className="icon-btn sm flat" onClick={() => setFolderMenu(f)} aria-label={t('Folder options')}>
                <MoreVertical size={16} />
              </button>
            </div>
          ))}
          <button className="folder-card add" onClick={newFolder} data-testid="new-folder">
            <FolderPlus size={22} />
            <span className="bold">{current ? t('Subfolder') : t('New folder')}</span>
          </button>
        </div>
      )}

      {items && items.length === 0 ? (
        <EmptyState
          title={chip === 'all' ? (kind === 'book' ? t('Your shelf is empty') : t('Nothing here yet')) : t('No matches')}
          text={chip === 'all' ? (kind === 'book' ? t('Create a book with a beautiful cover and start your first chapter.') : t('Tap New to create a notebook from a template.')) : t('Try another filter.')}
          mood={chip === 'all' ? 'wow' : 'sleepy'}
          action={
            chip === 'all' && (
              <button className="btn btn-coral" onClick={() => nav(kind === 'book' ? '/create-book' : `/create?template=lined${folderId ? `&folder=${folderId}` : ''}`)}>
                {kind === 'book' ? t('Create a book') : t('Create a notebook')}
              </button>
            )
          }
        />
      ) : settings.libraryView === 'grid' ? (
        <div className={`grid-cards ${kind === 'book' ? 'bookshelf' : ''}`}>
          {items?.map((n) => (
            <NotebookCard key={n.id} notebook={n} onMore={setMenu} />
          ))}
        </div>
      ) : (
        <div className="list">
          {items?.map((n) => (
            <NotebookCard key={n.id} notebook={n} onMore={setMenu} view="list" />
          ))}
        </div>
      )}

      {kind === 'book' ? <Fab to="/create-book" label={t('New book')} /> : <Fab folder={folderId} label={t('Create new')} />}
      <NotebookActions notebook={menu} onClose={() => setMenu(null)} />
      <FolderMenu folder={folderMenu} folders={folders} onClose={() => setFolderMenu(null)} />
    </div>
  );
}

function FolderMenu({ folder, folders, onClose }: { folder: Folder | null; folders: Folder[]; onClose: () => void }) {
  const [moving, setMoving] = useState(false);
  const [target, setTarget] = useState<ID | null>(null);
  if (!folder) return null;
  if (moving)
    return (
      <Sheet
        open
        onClose={() => {
          setMoving(false);
          onClose();
        }}
        title={t('Move folder')}
      >
        <FolderTree folders={folders} selected={target} onSelect={setTarget} exclude={folder.id} />
        <button
          className="btn btn-primary block"
          style={{ marginTop: 16 }}
          onClick={async () => {
            const ok = await moveFolder(folder.id, target);
            toast(ok ? t('Moved') : t("A folder can't go inside itself"), ok ? 'success' : 'error');
            setMoving(false);
            onClose();
          }}
        >
          {t('Move here')}
        </button>
      </Sheet>
    );
  return (
    <Sheet open onClose={onClose} title={folder.name}>
      <div className="label" style={{ marginBottom: 10 }}>
        {t('Color')}
      </div>
      <Swatches colors={FOLDER_COLORS} value={folder.color} onChange={(c) => void renameFolder(folder.id, folder.name, c)} allowCustom={false} />
      <div className="menu-list" style={{ marginTop: 16 }}>
        <button
          className="menu-item"
          onClick={async () => {
            const name = await promptDialog(t('Rename folder'), folder.name);
            if (name?.trim()) await renameFolder(folder.id, name.trim());
            onClose();
          }}
        >
          <Pencil size={20} /> {t('Rename')}
        </button>
        <button
          className="menu-item"
          onClick={() => {
            setTarget(folder.parentId);
            setMoving(true);
          }}
        >
          <FolderInput size={20} /> {t('Move')}
        </button>
        <button
          className="menu-item danger"
          onClick={async () => {
            if (await confirmDialog(t('Delete folder?'), t('Notebooks inside are kept and moved up one level.'), { danger: true, confirm: t('Delete') })) {
              await deleteFolder(folder.id);
              toast(t('Folder deleted'));
            }
            onClose();
          }}
        >
          <Trash2 size={20} /> {t('Delete folder')}
        </button>
      </div>
    </Sheet>
  );
}

const COLLECTIONS: Record<string, { title: string; filter: LibraryFilter; sort?: Settings['librarySort'] }> = {
  favorites: { title: 'Favorites', filter: { favorites: true } },
  recent: { title: 'Recently opened', filter: {}, sort: 'opened' },
  archived: { title: 'Archived', filter: { archived: true } },
  trash: { title: 'Trash', filter: { trashed: true } },
  journals: { title: 'Journals', filter: { template: 'journal' } },
  sketchbooks: { title: 'Sketchbooks', filter: { template: 'sketchbook' } },
};

export function Collection() {
  const { key = 'favorites' } = useParams();
  const nav = useNavigate();
  const settings = useApp((s) => s.settings);
  const col = COLLECTIONS[key] ?? (key.startsWith('tag-') ? { title: `#${key.slice(4)}`, filter: { tag: key.slice(4) } } : COLLECTIONS.favorites);
  const items = useNotebooks(col.filter, col.sort ?? settings.librarySort);
  const [menu, setMenu] = useState<Notebook | null>(null);
  const [noteMenu, setNoteMenu] = useState<Note | null>(null);
  const withNotes = key === 'favorites' || key === 'trash';
  const notes = useNotes(key === 'trash' ? { trashed: true } : { favorites: true });
  const shownNotes = withNotes ? (notes ?? []) : [];
  return (
    <div className="screen" data-testid={`collection-${key}`}>
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="title">{t(col.title)}</h1>
        {key === 'trash' && items && items.length > 0 && (
          <button
            className="btn sm btn-danger"
            onClick={async () => {
              if (await confirmDialog(t('Empty trash?'), t('Everything in the trash will be permanently deleted.'), { danger: true, confirm: t('Empty') })) {
                const n = await emptyTrash();
                toast(t('{n} items deleted', { n }));
              }
            }}
          >
            {t('Empty')}
          </button>
        )}
      </div>
      {key === 'trash' && <p className="small muted" style={{ marginBottom: 16 }}>{t('Items in the trash are deleted after 30 days.')}</p>}
      {shownNotes.length > 0 && (
        <div className="note-grid" style={{ marginBottom: 22 }}>
          {shownNotes.map((n) => (
            <NoteCard key={n.id} note={n} onMore={setNoteMenu} />
          ))}
        </div>
      )}
      {items && items.length === 0 ? (
        shownNotes.length === 0 && <EmptyState title={t('Nothing here')} mood="sleepy" />
      ) : settings.libraryView === 'grid' ? (
        <div className="grid-cards">
          {items?.map((n) => (
            <NotebookCard key={n.id} notebook={n} onMore={setMenu} />
          ))}
        </div>
      ) : (
        <div className="list">
          {items?.map((n) => (
            <NotebookCard key={n.id} notebook={n} onMore={setMenu} view="list" />
          ))}
        </div>
      )}
      <NotebookActions notebook={menu} onClose={() => setMenu(null)} />
      <NoteActions note={noteMenu} onClose={() => setNoteMenu(null)} />
    </div>
  );
}
