import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Feather, FilePlus2, Folder, Heart, LayoutGrid, List, NotebookPen, Palette, Plus, Search, Settings2, Sparkles, Sticker as StickerIcon } from 'lucide-react';
import { useApp } from '../store/app';
import { useNotebooks, useNotes, useRecentPages, useStats } from '../db/hooks';
import { Avatar, Segmented } from '../components/ui';
import { Mascot } from '../components/Brand';
import { NotebookCard, openPath } from '../components/NotebookCard';
import { NotebookActions } from '../components/NotebookActions';
import { NoteCard } from '../components/NoteCard';
import { NoteActions } from './Notes';
import { CoverArt } from '../components/CoverArt';
import { PageView, ScaledPage, pageLayout } from '../components/PageView';
import { Fab } from '../components/Nav';
import { newNoteAndOpen, openCreate } from '../components/CreateSheet';
import { greeting, timeAgo } from '../lib/format';
import { noteTitle, notePreview } from '../db/notes';
import { t } from '../i18n';
import { tap } from '../lib/native';
import type { Note, Notebook } from '../types';

export function Home() {
  const nav = useNavigate();
  const profile = useApp((s) => s.profile);
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const recentOpened = useNotebooks({}, 'opened');
  const notebooks = useNotebooks({ kind: 'notebook' }, 'edited');
  const books = useNotebooks({ kind: 'book' }, 'edited');
  const favorites = useNotebooks({ favorites: true }, 'edited');
  const notes = useNotes({}, 'edited');
  const favNotes = useNotes({ favorites: true }, 'edited');
  const recentPages = useRecentPages(8);
  const stats = useStats();
  const [menu, setMenu] = useState<Notebook | null>(null);
  const [noteMenu, setNoteMenu] = useState<Note | null>(null);
  const last = recentOpened?.[0];

  /** notes and notebook pages, newest first */
  const activity = useMemo(() => {
    const items: { key: string; ts: number; kind: 'note' | 'page'; note?: Note; page?: NonNullable<typeof recentPages>[number] }[] = [];
    notes?.slice(0, 8).forEach((n) => items.push({ key: `n${n.id}`, ts: n.updatedAt, kind: 'note', note: n }));
    recentPages?.forEach((p) => items.push({ key: `p${p.page.id}`, ts: p.page.updatedAt, kind: 'page', page: p }));
    return items.sort((a, b) => b.ts - a.ts).slice(0, 10);
  }, [notes, recentPages]);

  return (
    <div className="screen home" data-testid="home">
      {/* 1 · greeting & profile */}
      <header className="home-head">
        <Link to="/profile" aria-label={t('Profile')}>
          <Avatar color={profile.avatarColor} mood={profile.avatarMood} size={48} name={profile.name} />
        </Link>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="home-hello ellipsis">
            {greeting()}
            {profile.name ? `, ${profile.name}` : ''}!
          </div>
          <div className="small muted">{t('What are we writing today?')}</div>
        </div>
        <Link to="/settings" className="icon-btn" aria-label={t('Settings')}>
          <Settings2 size={20} />
        </Link>
      </header>

      {/* 2 · search */}
      <button className="search home-search" onClick={() => nav('/search')} data-testid="home-search">
        <Search size={20} />
        <span className="input" style={{ display: 'flex', alignItems: 'center', color: 'var(--muted)' }}>
          {t('Search notes, books, pages…')}
        </span>
      </button>

      {/* 3 · quick create */}
      <section className="quick-create">
        <button
          className="qc-main"
          onClick={() => {
            tap('medium');
            openCreate();
          }}
          data-testid="quick-create"
        >
          <span className="qc-text">
            <span className="hero-kicker">{t('Quick create')}</span>
            <span className="qc-title">{t('What will you make today?')}</span>
            <span className="hero-btn">
              <Plus size={16} strokeWidth={3} /> {t('Create new')}
            </span>
          </span>
          <Mascot size={108} mood="wow" float />
        </button>
        <div className="qc-row">
          <button className="qc-chip" onClick={() => newNoteAndOpen(nav)} data-testid="qc-note">
            <span className="qc-ico" style={{ background: 'var(--k-lime)' }}>
              <FilePlus2 size={19} color="#1D2140" />
            </span>
            {t('Note')}
          </button>
          <button className="qc-chip" onClick={() => nav('/create?template=lined')} data-testid="qc-notebook">
            <span className="qc-ico" style={{ background: 'var(--k-blue)' }}>
              <NotebookPen size={19} color="#fff" />
            </span>
            {t('Notebook')}
          </button>
          <button className="qc-chip" onClick={() => nav('/create-book')} data-testid="qc-book">
            <span className="qc-ico" style={{ background: 'var(--k-coral)' }}>
              <BookOpen size={19} color="#fff" />
            </span>
            {t('Book')}
          </button>
          <button className="qc-chip" onClick={() => nav('/studio')} data-testid="qc-studio">
            <span className="qc-ico" style={{ background: 'var(--k-lavender)' }}>
              <StickerIcon size={19} color="#fff" />
            </span>
            {t('Stickers')}
          </button>
        </div>
        <div className="chips scroll" style={{ marginTop: 12 }}>
          <button className="chip" onClick={() => nav('/c/journals')}>
            <Feather size={14} /> {t('Journals')}
          </button>
          <button className="chip" onClick={() => nav('/c/sketchbooks')}>
            <Palette size={14} /> {t('Sketchbooks')}
          </button>
          <button className="chip" onClick={() => nav('/notebooks')}>
            <Folder size={14} /> {t('Folders')}
          </button>
          <button className="chip" onClick={() => nav('/c/favorites')}>
            <Heart size={14} /> {t('Favorites')}
          </button>
        </div>
      </section>

      {/* 4 · normal notes */}
      <section className="section home-notes" data-testid="home-notes">
        <div className="section-head">
          <h2 className="row" style={{ gap: 8 }}>
            <span className="sec-dot" style={{ background: 'var(--k-lime)' }} />
            {t('Normal Notes')}
          </h2>
          <div className="row" style={{ gap: 8 }}>
            <Segmented
              value={settings.libraryView}
              onChange={(v) => setSettings({ libraryView: v })}
              options={[
                { id: 'grid', label: <LayoutGrid size={15} aria-label={t('Grid view')} /> },
                { id: 'list', label: <List size={15} aria-label={t('List view')} /> },
              ]}
            />
            <Link className="link" to="/notes" data-testid="notes-see-all">
              {t('See all')}
            </Link>
          </div>
        </div>
        <div className={settings.libraryView === 'grid' ? 'note-grid' : 'note-list'}>
          <button className={`note-card new-note ${settings.libraryView}`} onClick={() => newNoteAndOpen(nav)} data-testid="home-new-note">
            <span className="new-note-plus">
              <Plus size={22} strokeWidth={3} />
            </span>
            <span className="bold">{t('New note')}</span>
          </button>
          {notes?.slice(0, settings.libraryView === 'grid' ? 5 : 4).map((n) => (
            <NoteCard key={n.id} note={n} view={settings.libraryView} onMore={setNoteMenu} />
          ))}
        </div>
      </section>

      {/* 5 · notebooks, 6 · books */}
      <ShelfSection title={t('My Notebooks')} dot="var(--k-blue)" to="/notebooks" items={notebooks} onMore={setMenu} empty={t('No notebooks yet')} emptyTo="/create?template=lined" />
      <ShelfSection title={t('My Books')} dot="var(--k-coral)" to="/books" items={books} onMore={setMenu} empty={t('Write your first book')} emptyTo="/create-book" />

      {/* 7 · recent activity */}
      {(last || activity.length > 0) && (
        <section className="section">
          <div className="section-head">
            <h2>{t('Recent activity')}</h2>
            <Link className="link" to="/c/recent">
              {t('See all')}
            </Link>
          </div>
          {last && (
            <div className="continue-row" onClick={() => nav(openPath(last))} role="button" tabIndex={0} data-testid="continue-card">
              <CoverArt cover={last.cover} title={last.title} author={last.author} kind={last.kind} width={54} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="xs bold" style={{ color: 'var(--k-coral)', letterSpacing: '.08em', textTransform: 'uppercase' }}>
                  {t('Continue writing')}
                </div>
                <div className="bold ellipsis">{last.title}</div>
                <div className="xs muted">
                  {t('Edited {t}', { t: timeAgo(last.updatedAt) })} · {t('{n} pages', { n: last.pageCount })}
                </div>
              </div>
              <ChevronRight size={20} className="muted" />
            </div>
          )}
          <div className="h-scroll" style={{ marginTop: 12 }}>
            {activity.map((a) =>
              a.kind === 'note' && a.note ? (
                <button key={a.key} className="activity-card note" onClick={() => nav(`/note/${a.note!.id}`)} style={{ ['--note-accent' as string]: a.note.color }}>
                  <span className="activity-doc">
                    <span className="bold small ellipsis-2">{noteTitle(a.note) || t('Untitled note')}</span>
                    <span className="xs muted ellipsis-3">{notePreview(a.note, 80)}</span>
                  </span>
                  <span className="activity-info">
                    <span className="xs bold">{t('Note')}</span>
                    <span className="xs muted">{timeAgo(a.ts)}</span>
                  </span>
                </button>
              ) : a.page ? (
                <RecentPage key={a.key} item={a.page} onOpen={() => nav(`/edit/${a.page!.notebook.id}?page=${a.page!.page.id}`)} />
              ) : null,
            )}
          </div>
        </section>
      )}

      {/* 8 · favorites */}
      {((favorites && favorites.length > 0) || (favNotes && favNotes.length > 0)) && (
        <section className="section">
          <div className="section-head">
            <h2 className="row" style={{ gap: 8 }}>
              <Heart size={18} color="var(--k-coral)" fill="var(--k-coral)" /> {t('Favorites')}
            </h2>
            <Link className="link" to="/c/favorites">
              {t('See all')}
            </Link>
          </div>
          <div className="h-scroll">
            {favNotes?.map((n) => (
              <div key={n.id} style={{ width: 170 }}>
                <NoteCard note={n} onMore={setNoteMenu} />
              </div>
            ))}
            {favorites?.map((n) => (
              <NotebookCard key={n.id} notebook={n} width={118} onMore={setMenu} />
            ))}
          </div>
        </section>
      )}

      <div className="home-foot">
        <Sparkles size={16} /> {stats ? t('{p} pages · {w} words written', { p: stats.pages, w: stats.words }) : ''}
      </div>

      <Fab label={t('Create new')} />
      <NotebookActions notebook={menu} onClose={() => setMenu(null)} />
      <NoteActions note={noteMenu} onClose={() => setNoteMenu(null)} />
    </div>
  );
}

function RecentPage({ item, onOpen }: { item: { page: import('../types').Page; notebook: Notebook }; onOpen: () => void }) {
  const L = pageLayout(item.notebook, item.page);
  return (
    <button className="recent-page" onClick={onOpen}>
      <ScaledPage width={120} pageW={L.w} pageH={L.h}>
        <PageView notebook={item.notebook} page={item.page} />
      </ScaledPage>
      <div className="recent-page-info">
        <div className="bold ellipsis small">{item.notebook.title}</div>
        <div className="xs muted">
          {t('Page {n}', { n: item.page.order + 1 })} · {timeAgo(item.page.updatedAt)}
        </div>
      </div>
    </button>
  );
}

function ShelfSection({ title, to, items, onMore, empty, emptyTo, dot }: { title: string; to: string; items?: Notebook[]; onMore: (n: Notebook) => void; empty: string; emptyTo: string; dot: string }) {
  if (!items) return null;
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="row" style={{ gap: 8 }}>
          <span className="sec-dot" style={{ background: dot }} />
          {title}
        </h2>
        {items.length > 0 && (
          <Link className="link" to={to}>
            {t('See all')}
          </Link>
        )}
      </div>
      {items.length === 0 ? (
        <Link to={emptyTo} className="shelf-empty">
          <Mascot size={56} mood="wow" shadow={false} />
          <span className="bold">{empty}</span>
          <ChevronRight size={18} />
        </Link>
      ) : (
        <div className="h-scroll">
          {items.slice(0, 12).map((n) => (
            <NotebookCard key={n.id} notebook={n} width={128} onMore={onMore} />
          ))}
        </div>
      )}
    </section>
  );
}
