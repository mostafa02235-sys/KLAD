import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, ArchiveRestore, BookOpen, Copy, Download, Folder as FolderIcon, FolderInput, LayoutGrid, Palette, PenLine, Plus, Printer, RotateCcw, Star, Tag, Trash2, X } from 'lucide-react';
import { Sheet, Switch, Segmented, confirmDialog, promptDialog, busy } from './ui';
import { CoverArt } from './CoverArt';
import { useFolders, useAllTags } from '../db/hooks';
import { createFolder, deleteNotebookForever, duplicateNotebook, moveNotebook, restoreNotebook, trashNotebook, updateNotebook } from '../db/repo';
import { exportPdf, printNotebook } from '../lib/export';
import { canPrint, deliverFile, success, tap } from '../lib/native';
import { toast, useApp } from '../store/app';
import { t } from '../i18n';
import type { Folder, ID, Notebook } from '../types';

export function NotebookActions({ notebook: n, onClose }: { notebook: Notebook | null; onClose: () => void }) {
  const nav = useNavigate();
  const [sub, setSub] = useState<null | 'move' | 'tags' | 'export'>(null);
  if (!n) return null;
  const close = () => {
    setSub(null);
    onClose();
  };
  const go = (path: string) => {
    close();
    nav(path);
  };
  const act = async (fn: () => Promise<unknown>, msg?: string) => {
    tap();
    await fn();
    if (msg) toast(msg, 'success');
    close();
  };

  if (sub === 'move') return <MoveSheet notebook={n} onClose={close} />;
  if (sub === 'tags') return <TagsSheet notebook={n} onClose={close} />;
  if (sub === 'export') return <ExportSheet notebook={n} onClose={close} />;

  const trashed = n.trashedAt != null;
  return (
    <Sheet open onClose={close} testId="notebook-actions">
      <div className="row" style={{ gap: 16, marginBottom: 16 }}>
        <CoverArt cover={n.cover} title={n.title} author={n.author} kind={n.kind} width={64} />
        <div className="grow" style={{ minWidth: 0 }}>
          <h3 className="ellipsis" style={{ fontSize: 20 }}>
            {n.title}
          </h3>
          <div className="small muted">{t('{n} pages', { n: n.pageCount })}</div>
        </div>
      </div>
      <div className="menu-list">
        {trashed ? (
          <>
            <button className="menu-item" onClick={() => act(() => restoreNotebook(n.id), t('Restored'))}>
              <RotateCcw size={20} /> {t('Restore')}
            </button>
            <button
              className="menu-item danger"
              onClick={async () => {
                if (await confirmDialog(t('Delete forever?'), t('This cannot be undone.'), { danger: true, confirm: t('Delete') })) await act(() => deleteNotebookForever(n.id), t('Deleted'));
              }}
            >
              <Trash2 size={20} /> {t('Delete forever')}
            </button>
          </>
        ) : (
          <>
            {n.kind === 'book' ? (
              <>
                <button className="menu-item" onClick={() => go(`/book/${n.id}`)}>
                  <BookOpen size={20} /> {t('Read book')}
                </button>
                <button className="menu-item" onClick={() => go(`/edit/${n.id}`)}>
                  <PenLine size={20} /> {t('Write & edit')}
                </button>
              </>
            ) : (
              <button className="menu-item" onClick={() => go(`/edit/${n.id}`)}>
                <PenLine size={20} /> {t('Open')}
              </button>
            )}
            <button className="menu-item" onClick={() => go(n.kind === 'book' ? `/design-book/${n.id}` : `/customize/${n.id}`)} data-testid="customize-item">
              <Palette size={20} /> {n.kind === 'book' ? t('Book design (cover & pages)') : t('Customize cover & paper')}
            </button>
            <button className="menu-item" onClick={() => go(`/pages/${n.id}`)}>
              <LayoutGrid size={20} /> {t('Pages overview')}
            </button>
            <button className="menu-item" onClick={() => act(() => updateNotebook(n.id, { favorite: !n.favorite }, false), n.favorite ? t('Removed from favorites') : t('Added to favorites'))}>
              <Star size={20} fill={n.favorite ? 'currentColor' : 'none'} /> {n.favorite ? t('Remove from favorites') : t('Add to favorites')}
            </button>
            <button className="menu-item" onClick={() => setSub('move')}>
              <FolderInput size={20} /> {t('Move to folder')}
            </button>
            <button className="menu-item" onClick={() => setSub('tags')}>
              <Tag size={20} /> {t('Tags')}
            </button>
            <button className="menu-item" onClick={() => setSub('export')}>
              <Download size={20} /> {t('Export & share')}
            </button>
            <button className="menu-item" onClick={() => act(() => duplicateNotebook(n.id), t('Duplicated'))}>
              <Copy size={20} /> {t('Duplicate')}
            </button>
            <button className="menu-item" onClick={() => act(() => updateNotebook(n.id, { archived: !n.archived }, false), n.archived ? t('Unarchived') : t('Archived'))}>
              {n.archived ? <ArchiveRestore size={20} /> : <Archive size={20} />} {n.archived ? t('Unarchive') : t('Archive')}
            </button>
            <button
              className="menu-item danger"
              data-testid="move-to-trash"
              onClick={() =>
                act(async () => {
                  await trashNotebook(n.id);
                  toast(t('Moved to trash'), 'info', { label: t('Undo'), run: () => void restoreNotebook(n.id) });
                })
              }
            >
              <Trash2 size={20} /> {t('Move to trash')}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

/* ---------------- Folder picker ---------------- */
export function FolderTree({ folders, selected, onSelect, exclude }: { folders: Folder[]; selected: ID | null; onSelect: (id: ID | null) => void; exclude?: ID }) {
  const children = (pid: ID | null) => folders.filter((f) => f.parentId === pid && f.id !== exclude);
  const render = (pid: ID | null, depth: number): React.ReactNode =>
    children(pid).map((f) => (
      <div key={f.id}>
        <button className={`menu-item ${selected === f.id ? 'sel' : ''}`} style={{ paddingInlineStart: 16 + depth * 22 }} onClick={() => onSelect(f.id)}>
          <FolderIcon size={20} color={f.color} fill={f.color} fillOpacity={0.3} /> <span className="grow ellipsis">{f.name}</span>
        </button>
        {render(f.id, depth + 1)}
      </div>
    ));
  return (
    <div className="menu-list folder-tree">
      <button className={`menu-item ${selected === null ? 'sel' : ''}`} onClick={() => onSelect(null)}>
        <LayoutGrid size={20} /> {t('Library (no folder)')}
      </button>
      {render(null, 0)}
    </div>
  );
}

function MoveSheet({ notebook: n, onClose }: { notebook: Notebook; onClose: () => void }) {
  const folders = useFolders() ?? [];
  const [sel, setSel] = useState<ID | null>(n.folderId);
  return (
    <Sheet open onClose={onClose} title={t('Move to folder')}>
      <FolderTree folders={folders} selected={sel} onSelect={setSel} />
      <div className="row" style={{ marginTop: 16 }}>
        <button
          className="btn btn-soft"
          onClick={async () => {
            const name = await promptDialog(t('New folder'), '', { placeholder: t('Folder name') });
            if (name) setSel((await createFolder(name, sel)).id);
          }}
        >
          <Plus size={18} /> {t('New folder')}
        </button>
        <button
          className="btn btn-primary grow"
          style={{ flex: 1 }}
          onClick={async () => {
            await moveNotebook(n.id, sel);
            toast(t('Moved'), 'success');
            onClose();
          }}
        >
          {t('Move here')}
        </button>
      </div>
    </Sheet>
  );
}

function TagsSheet({ notebook: n, onClose }: { notebook: Notebook; onClose: () => void }) {
  const all = useAllTags();
  const [tags, setTags] = useState<string[]>(n.tags);
  const [input, setInput] = useState('');
  const add = (tg: string) => {
    const v = tg.trim().toLowerCase().replace(/^#/, '');
    if (v && !tags.includes(v)) setTags([...tags, v]);
    setInput('');
  };
  return (
    <Sheet open onClose={onClose} title={t('Tags')}>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          add(input);
        }}
      >
        <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('Add a tag…')} />
        <button className="btn btn-primary" type="submit">
          {t('Add')}
        </button>
      </form>
      <div className="chips" style={{ marginTop: 16 }}>
        {tags.map((tg) => (
          <button key={tg} className="chip on" onClick={() => setTags(tags.filter((x) => x !== tg))}>
            #{tg} <X size={14} />
          </button>
        ))}
      </div>
      {all.filter((x) => !tags.includes(x)).length > 0 && (
        <>
          <div className="label" style={{ margin: '20px 0 8px' }}>
            {t('Suggestions')}
          </div>
          <div className="chips">
            {all
              .filter((x) => !tags.includes(x))
              .map((tg) => (
                <button key={tg} className="chip" onClick={() => add(tg)}>
                  #{tg}
                </button>
              ))}
          </div>
        </>
      )}
      <button
        className="btn btn-primary block"
        style={{ marginTop: 24 }}
        onClick={async () => {
          await updateNotebook(n.id, { tags }, false);
          onClose();
        }}
      >
        {t('Save tags')}
      </button>
    </Sheet>
  );
}

export function ExportSheet({ notebook: n, onClose, pageIds }: { notebook: Notebook; onClose: () => void; pageIds?: ID[] }) {
  const settings = useApp((s) => s.settings);
  const [quality, setQuality] = useState<1 | 2 | 3>(settings.exportQuality);
  const [bg, setBg] = useState(settings.exportIncludeBackground);
  const [cover, setCover] = useState(n.kind === 'book');
  const opts = (onProgress: (p: number) => void) => ({ quality, includeBackground: bg, includeCover: cover && !pageIds, pageIds, onProgress });
  const run = async (mode: 'share' | 'print') => {
    busy.start(mode === 'print' ? t('Preparing pages…') : t('Creating PDF…'));
    try {
      if (mode === 'print') {
        await printNotebook(n.id, opts(busy.progress));
      } else {
        const blob = await exportPdf(n.id, opts(busy.progress));
        const res = await deliverFile(blob, `${n.title}.pdf`, { share: true, title: n.title });
        success();
        toast(res === 'downloaded' ? t('PDF downloaded') : res === 'saved' ? t('PDF saved') : t('PDF ready'), 'success');
      }
      onClose();
    } catch (e) {
      console.error(e);
      toast(t('Export failed: {e}', { e: (e as Error).message }), 'error');
    } finally {
      busy.stop();
    }
  };
  return (
    <Sheet open onClose={onClose} title={t('Export & share')} testId="export-sheet">
      <div className="stack-4">
        <div className="settings-line">
          <div className="grow">
            <div className="bold">{t('Quality')}</div>
            <div className="xs muted">{t('Higher quality makes larger files')}</div>
          </div>
          <Segmented
            value={String(quality) as '1' | '2' | '3'}
            onChange={(v) => setQuality(Number(v) as 1 | 2 | 3)}
            options={[
              { id: '1', label: t('Draft') },
              { id: '2', label: t('Good') },
              { id: '3', label: t('Best') },
            ]}
          />
        </div>
        <div className="settings-line">
          <div className="grow bold">{t('Include backgrounds')}</div>
          <Switch on={bg} onChange={setBg} />
        </div>
        {n.kind === 'book' && !pageIds && (
          <div className="settings-line">
            <div className="grow bold">{t('Include cover')}</div>
            <Switch on={cover} onChange={setCover} />
          </div>
        )}
        <button className="btn btn-coral block" onClick={() => run('share')} data-testid="export-pdf">
          <Download size={20} /> {pageIds ? t('Export selected pages as PDF') : t('Export PDF')}
        </button>
        {canPrint() && (
          <button className="btn btn-outline block" onClick={() => run('print')}>
            <Printer size={20} /> {t('Print')}
          </button>
        )}
      </div>
    </Sheet>
  );
}
