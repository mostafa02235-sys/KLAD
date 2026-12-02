import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Feather, Folder, Heart, NotebookPen, Palette, Search, Settings2, Sparkles, Star } from 'lucide-react';
import { useApp } from '../store/app';
import { useNotebooks, useRecentPages, useStats } from '../db/hooks';
import { Avatar } from '../components/ui';
import { Mascot } from '../components/Brand';
import { NotebookCard, openPath } from '../components/NotebookCard';
import { NotebookActions } from '../components/NotebookActions';
import { CoverArt } from '../components/CoverArt';
import { PageView, ScaledPage, pageLayout } from '../components/PageView';
import { Fab } from '../components/Nav';
import { greeting, timeAgo } from '../lib/format';
import { t } from '../i18n';
import { tap } from '../lib/native';
import type { Notebook } from '../types';

const QUICK = [
  { label: 'Notebook', template: 'lined', icon: NotebookPen, color: 'var(--k-blue)' },
  { label: 'Book', template: 'storybook', icon: BookOpen, color: 'var(--k-coral)' },
  { label: 'Journal', template: 'journal', icon: Feather, color: 'var(--k-pink)' },
  { label: 'Sketch', template: 'sketchbook', icon: Palette, color: 'var(--k-lime-deep)' },
];

export function Home() {
  const nav = useNavigate();
  const profile = useApp((s) => s.profile);
  const recentOpened = useNotebooks({}, 'opened');
  const notebooks = useNotebooks({ kind: 'notebook' }, 'edited');
  const books = useNotebooks({ kind: 'book' }, 'edited');
  const favorites = useNotebooks({ favorites: true }, 'edited');
  const recentPages = useRecentPages(6);
  const stats = useStats();
  const [menu, setMenu] = useState<Notebook | null>(null);
  const last = recentOpened?.[0];

  const categories = [
    { key: 'notebooks', to: '/notebooks', label: 'Notebooks', n: stats?.notebooks ?? 0, color: '#8E7CFF', mood: 'happy' as const, cover: ['#FFFFFF', '#E6E0FF'] as [string, string] },
    { key: 'books', to: '/books', label: 'Books', n: stats?.books ?? 0, color: '#4BC59B', mood: 'wow' as const, cover: ['#FFFFFF', '#D8F5EA'] as [string, string] },
    { key: 'journals', to: '/c/journals', label: 'Journals', n: notebooks?.filter((x) => x.template === 'journal').length ?? 0, color: '#4C8DF0', mood: 'love' as const, cover: ['#FFFFFF', '#DCE8FF'] as [string, string] },
    { key: 'sketch', to: '/c/sketchbooks', label: 'Sketchbooks', n: notebooks?.filter((x) => x.template === 'sketchbook').length ?? 0, color: '#F25E8F', mood: 'wink' as const, cover: ['#FFFFFF', '#FFE0EA'] as [string, string] },
  ];

  return (
    <div className="screen home" data-testid="home">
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

      <button className="search home-search" onClick={() => nav('/search')} data-testid="home-search">
        <Search size={20} />
        <span className="input" style={{ display: 'flex', alignItems: 'center', color: 'var(--muted)' }}>
          {t('Search notes, books, pages…')}
        </span>
      </button>

      {last ? (
        <div className="hero-card" onClick={() => nav(openPath(last))} role="button" tabIndex={0} data-testid="continue-card">
          <div className="hero-text">
            <span className="hero-kicker">{t('Continue writing')}</span>
            <h2 className="ellipsis-2">{last.title}</h2>
            <div className="small" style={{ opacity: 0.85 }}>
              {t('Edited {t}', { t: timeAgo(last.updatedAt) })} · {t('{n} pages', { n: last.pageCount })}
            </div>
            <span className="hero-btn">
              {last.kind === 'book' ? t('Open book') : t('Open')} <ChevronRight size={18} />
            </span>
          </div>
          <div className="hero-cover">
            <CoverArt cover={last.cover} title={last.title} author={last.author} kind={last.kind} width={104} style={{ transform: 'rotate(6deg)' }} />
          </div>
        </div>
      ) : (
        recentOpened && (
          <div className="hero-card hero-empty" onClick={() => nav('/create')} role="button">
            <div className="hero-text">
              <span className="hero-kicker">{t('Start here')}</span>
              <h2>{t('Create your first notebook')}</h2>
              <span className="hero-btn">
                {t('Create')} <ChevronRight size={18} />
              </span>
            </div>
            <div className="hero-cover">
              <Mascot size={130} mood="wow" float />
            </div>
          </div>
        )
      )}

      <div className="quick-row">
        {QUICK.map(({ label, template, icon: Icon, color }) => (
          <button
            key={label}
            className="quick-tile"
            onClick={() => {
              tap();
              nav(`/create?template=${template}`);
            }}
          >
            <span className="quick-ico" style={{ background: color }}>
              <Icon size={22} color="#fff" strokeWidth={2.4} />
            </span>
            <span>{t(label)}</span>
          </button>
        ))}
      </div>

      {recentOpened && recentOpened.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>{t('Recently opened')}</h2>
            <Link className="link" to="/c/recent">
              {t('See all')}
            </Link>
          </div>
          <div className="h-scroll">
            {recentOpened.slice(0, 10).map((n) => (
              <NotebookCard key={n.id} notebook={n} width={128} onMore={setMenu} />
            ))}
          </div>
        </section>
      )}

      {recentPages && recentPages.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>{t('Recently edited')}</h2>
          </div>
          <div className="h-scroll">
            {recentPages.map(({ page, notebook }) => {
              const L = pageLayout(notebook, page);
              return (
                <button key={page.id} className="recent-page" onClick={() => nav(notebook.kind === 'book' ? `/edit/${notebook.id}?page=${page.id}` : `/edit/${notebook.id}?page=${page.id}`)}>
                  <ScaledPage width={120} pageW={L.w} pageH={L.h}>
                    <PageView notebook={notebook} page={page} />
                  </ScaledPage>
                  <div className="recent-page-info">
                    <div className="bold ellipsis small">{notebook.title}</div>
                    <div className="xs muted">
                      {t('Page {n}', { n: page.order + 1 })} · {timeAgo(page.updatedAt)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>{t('Categories')}</h2>
        </div>
        <div className="cat-grid">
          {categories.map((c) => (
            <button key={c.key} className="cat-card" style={{ background: c.color }} onClick={() => nav(c.to)}>
              <span className="cat-face">
                <Mascot size={64} mood={c.mood} shadow={false} cover={c.cover} back="rgba(255,255,255,.5)" ribbon="#FFC93C" />
              </span>
              <span className="cat-label">{t(c.label)}</span>
              <span className="cat-n">{c.n}</span>
            </button>
          ))}
          <button className="cat-card wide" style={{ background: '#FFB938' }} onClick={() => nav('/c/favorites')}>
            <Star size={26} color="#fff" fill="#fff" />
            <span className="cat-label">{t('Favorites')}</span>
            <span className="cat-n">{stats?.favorites ?? 0}</span>
          </button>
          <button className="cat-card wide" style={{ background: '#FF7A59' }} onClick={() => nav('/notebooks?view=folders')}>
            <Folder size={26} color="#fff" fill="rgba(255,255,255,.35)" />
            <span className="cat-label">{t('Folders')}</span>
            <ChevronRight size={20} color="#fff" />
          </button>
        </div>
      </section>

      <ShelfSection title={t('My Notebooks')} to="/notebooks" items={notebooks} onMore={setMenu} empty={t('No notebooks yet')} />
      <ShelfSection title={t('My Books')} to="/books" items={books} onMore={setMenu} empty={t('Write your first book')} emptyTo="/create?template=storybook" />
      {favorites && favorites.length > 0 && <ShelfSection title={t('Favorites')} to="/c/favorites" items={favorites} onMore={setMenu} icon={<Heart size={18} />} />}

      <div className="home-foot">
        <Sparkles size={16} /> {stats ? t('{p} pages · {w} words written', { p: stats.pages, w: stats.words }) : ''}
      </div>

      <Fab />
      <NotebookActions notebook={menu} onClose={() => setMenu(null)} />
    </div>
  );
}

function ShelfSection({ title, to, items, onMore, empty, emptyTo = '/create', icon }: { title: string; to: string; items?: Notebook[]; onMore: (n: Notebook) => void; empty?: string; emptyTo?: string; icon?: React.ReactNode }) {
  if (!items) return null;
  if (items.length === 0 && !empty) return null;
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="row" style={{ gap: 8 }}>
          {icon}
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
