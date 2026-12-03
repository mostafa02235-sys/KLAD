import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Search as SearchIcon } from 'lucide-react';
import { searchAll, type SearchHit } from '../db/repo';
import { searchNotes } from '../db/notes';
import { NoteCard } from '../components/NoteCard';
import type { Note } from '../types';
import { CoverArt } from '../components/CoverArt';
import { EmptyState } from '../components/ui';
import { openPath } from '../components/NotebookCard';
import { useAllTags } from '../db/hooks';
import { t } from '../i18n';

function highlight(text: string, q: string) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0 || !q) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function Search() {
  const nav = useNavigate();
  const tags = useAllTags();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [noteHits, setNoteHits] = useState<Note[]>([]);
  useEffect(() => {
    if (!q.trim()) {
      setHits(null);
      setNoteHits([]);
      return;
    }
    const tm = setTimeout(() => {
      void searchAll(q).then(setHits);
      void searchNotes(q).then(setNoteHits);
    }, 180);
    return () => clearTimeout(tm);
  }, [q]);
  const books = hits?.filter((h) => !h.page) ?? [];
  const pages = hits?.filter((h) => h.page) ?? [];
  return (
    <div className="screen no-nav" data-testid="search">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="search" style={{ flex: 1 }}>
          <SearchIcon size={20} />
          <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Search notes, books, pages…')} data-testid="search-input" />
        </div>
      </div>
      {!q && tags.length > 0 && (
        <>
          <div className="label" style={{ marginBottom: 8 }}>
            {t('Tags')}
          </div>
          <div className="chips">
            {tags.map((tg) => (
              <button key={tg} className="chip" onClick={() => nav(`/c/tag-${tg}`)}>
                #{tg}
              </button>
            ))}
          </div>
        </>
      )}
      {noteHits.length > 0 && (
        <section className="section" style={{ marginTop: 12 }}>
          <div className="section-head">
            <h2>{t('Normal Notes')}</h2>
          </div>
          <div className="note-list" data-testid="search-notes">
            {noteHits.map((n) => (
              <NoteCard key={n.id} note={n} view="list" />
            ))}
          </div>
        </section>
      )}
      {hits && hits.length === 0 && noteHits.length === 0 && <EmptyState title={t('No results')} text={t('Try a different word.')} mood="sleepy" />}
      {books.length > 0 && (
        <section className="section" style={{ marginTop: 12 }}>
          <div className="section-head">
            <h2>{t('Notebooks & books')}</h2>
          </div>
          <div className="list">
            {books.map(({ notebook: n }) => (
              <button key={n.id} className="list-row" onClick={() => nav(openPath(n))}>
                <CoverArt cover={n.cover} title="" kind={n.kind} width={34} />
                <span className="grow">
                  <span className="t">{highlight(n.title, q)}</span>
                  <span className="s" style={{ display: 'block' }}>
                    {n.kind === 'book' ? t('Book') : t('Notebook')} · {t('{n} pages', { n: n.pageCount })}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      {pages.length > 0 && (
        <section className="section" style={{ marginTop: 20 }}>
          <div className="section-head">
            <h2>{t('In pages')}</h2>
          </div>
          <div className="list" data-testid="search-results">
            {pages.map(({ notebook: n, page, snippet }) => (
              <button key={page!.id} className="list-row" onClick={() => nav(`/edit/${n.id}?page=${page!.id}`)}>
                <span className="ico" style={{ background: 'var(--k-lime-soft)' }}>
                  <FileText size={18} />
                </span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="t ellipsis" style={{ display: 'block' }}>
                    {n.title} · {t('Page {n}', { n: page!.order + 1 })}
                  </span>
                  <span className="small text-2">{highlight(snippet ?? '', q)}</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
