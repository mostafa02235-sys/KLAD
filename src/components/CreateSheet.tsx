import { create } from 'zustand';
import { useNavigate } from 'react-router-dom';
import { BookOpen, ChevronRight, Sticker as StickerIcon } from 'lucide-react';
import { Sheet } from './ui';
import { CoverArt } from './CoverArt';
import { PaperSwatch } from './Paper';
import { createNote } from '../db/notes';
import { makeCover } from '../design/library';
import { t } from '../i18n';
import { tap } from '../lib/native';

const useCreate = create<{ open: boolean; folder?: string | null }>(() => ({ open: false }));
export const openCreate = (folder?: string | null) => useCreate.setState({ open: true, folder });
export const closeCreate = () => useCreate.setState({ open: false });

export async function newNoteAndOpen(nav: (p: string) => void) {
  const n = await createNote();
  nav(`/note/${n.id}`);
}

/** "Create New" — the two distinct experiences, side by side. */
export function CreateSheet() {
  const { open, folder } = useCreate();
  const nav = useNavigate();
  const go = (p: string) => {
    tap('medium');
    closeCreate();
    nav(p);
  };
  return (
    <Sheet open={open} onClose={closeCreate} title={t('Create new')} testId="create-sheet">
      <div className="create-choices">
        <button
          className="create-choice choice-note"
          onClick={async () => {
            tap('medium');
            closeCreate();
            await newNoteAndOpen(nav);
          }}
          data-testid="create-note"
        >
          <span className="choice-art">
            <span className="doc-sheet">
              <i className="doc-h" />
              <i />
              <i />
              <i className="short" />
              <span className="doc-check">
                <b />
                <i />
              </span>
              <span className="doc-check">
                <b className="done" />
                <i />
              </span>
            </span>
          </span>
          <span className="choice-text">
            <span className="choice-title">{t('Normal Note')}</span>
            <span className="choice-sub">{t('A clean, modern document for quick notes, lists and checklists.')}</span>
          </span>
        </button>
        <button className="create-choice choice-notebook" onClick={() => go(`/create?template=lined${folder ? `&folder=${folder}` : ''}`)} data-testid="create-notebook">
          <span className="choice-art">
            <span className="nb-stack">
              <PaperSwatch paper={{ type: 'grid', background: { kind: 'none' } }} />
              <span className="nb-stack-cover">
                <CoverArt cover={makeCover(1, { sticker: 'mascot', pattern: 'dots' })} title="" kind="notebook" width={74} />
              </span>
            </span>
          </span>
          <span className="choice-text">
            <span className="choice-title">{t('Notebook')}</span>
            <span className="choice-sub">{t('A creative paper notebook: papers, backgrounds, drawing, pages and stickers.')}</span>
          </span>
        </button>
      </div>
      <div className="list" style={{ marginTop: 16 }}>
        <button className="list-row" onClick={() => go('/create-book')} data-testid="create-book">
          <span className="ico" style={{ background: 'var(--k-coral-soft)', color: 'var(--k-coral)' }}>
            <BookOpen size={19} />
          </span>
          <span className="grow">
            <span className="t">{t('Book')}</span>
            <span className="s" style={{ display: 'block' }}>
              {t('Design a cover and write chapters')}
            </span>
          </span>
          <ChevronRight size={18} className="muted" />
        </button>
        <button className="list-row" onClick={() => go('/studio/new')} data-testid="create-sticker">
          <span className="ico" style={{ background: 'var(--k-lavender-soft)', color: 'var(--k-lavender)' }}>
            <StickerIcon size={19} />
          </span>
          <span className="grow">
            <span className="t">{t('Sticker')}</span>
            <span className="s" style={{ display: 'block' }}>
              {t('Make your own in KLAD Studio')}
            </span>
          </span>
          <ChevronRight size={18} className="muted" />
        </button>
      </div>
    </Sheet>
  );
}
