import { BookMarked, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { Sheet, confirmDialog, promptDialog } from './ui';
import { addChapter, deleteChapter, renameChapter, setPageChapter } from '../db/repo';
import { t } from '../i18n';
import { toast } from '../store/app';
import type { Chapter, ID, Page } from '../types';

export function chapterStarts(pages: Page[], chapters: Chapter[]): Map<ID, number> {
  const m = new Map<ID, number>();
  pages.forEach((p, i) => {
    if (p.chapterId && !m.has(p.chapterId)) m.set(p.chapterId, i);
  });
  chapters.forEach((c) => {
    if (!m.has(c.id)) m.set(c.id, -1);
  });
  return m;
}

export function ChaptersSheet({
  open,
  onClose,
  notebookId,
  chapters,
  pages,
  currentPage,
  onJump,
  editable = true,
}: {
  open: boolean;
  onClose: () => void;
  notebookId: ID;
  chapters: Chapter[];
  pages: Page[];
  currentPage?: Page;
  onJump: (pageIndex: number, pageId?: ID) => void;
  editable?: boolean;
}) {
  const starts = chapterStarts(pages, chapters);
  const counts = new Map<ID, number>();
  pages.forEach((p) => p.chapterId && counts.set(p.chapterId, (counts.get(p.chapterId) ?? 0) + 1));
  return (
    <Sheet open={open} onClose={onClose} title={t('Chapters')} testId="chapters-sheet">
      <div className="chapter-list">
        {chapters.length === 0 && <p className="muted small">{t('No chapters yet.')}</p>}
        {chapters.map((c, i) => {
          const start = starts.get(c.id) ?? -1;
          const isCurrent = currentPage?.chapterId === c.id;
          return (
            <div key={c.id} className={`chapter-row ${isCurrent ? 'on' : ''}`}>
              <button
                className="chapter-main"
                onClick={() => {
                  if (start >= 0) {
                    onJump(start, pages[start]?.id);
                    onClose();
                  } else toast(t('This chapter has no pages yet'));
                }}
              >
                <span className="chapter-num">{i + 1}</span>
                <span className="grow" style={{ minWidth: 0 }}>
                  <span className="bold ellipsis" style={{ display: 'block' }}>
                    {c.title}
                  </span>
                  <span className="xs muted">{start >= 0 ? t('Starts on page {n} · {c} pages', { n: start + 1, c: counts.get(c.id) ?? 0 }) : t('Empty chapter')}</span>
                </span>
              </button>
              {editable && (
                <>
                  <button
                    className="icon-btn sm flat"
                    aria-label={t('Rename chapter')}
                    onClick={async () => {
                      const name = await promptDialog(t('Rename chapter'), c.title);
                      if (name) await renameChapter(c.id, name);
                    }}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-btn sm flat"
                    aria-label={t('Delete chapter')}
                    onClick={async () => {
                      if (await confirmDialog(t('Delete chapter?'), t('Its pages are kept and join the neighbouring chapter.'), { danger: true, confirm: t('Delete') })) await deleteChapter(c.id);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>
      {editable && (
        <div className="col" style={{ marginTop: 16 }}>
          {currentPage && chapters.length > 0 && (
            <div>
              <div className="label" style={{ marginBottom: 8 }}>
                <BookMarked size={14} style={{ verticalAlign: -2 }} /> {t('This page belongs to')}
              </div>
              <div className="chips">
                {chapters.map((c) => (
                  <button key={c.id} className={`chip ${currentPage.chapterId === c.id ? 'on' : ''}`} onClick={() => setPageChapter(currentPage.id, c.id)}>
                    {currentPage.chapterId === c.id && <Check size={14} />} {c.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            className="btn btn-coral block"
            data-testid="add-chapter"
            onClick={async () => {
              const name = await promptDialog(t('New chapter'), t('Chapter {n}', { n: chapters.length + 1 }), { confirm: t('Add') });
              if (name == null) return;
              const { page } = await addChapter(notebookId, name);
              toast(t('Chapter added'), 'success');
              onJump(page.order, page.id);
              onClose();
            }}
          >
            <Plus size={20} /> {t('Add chapter')}
          </button>
        </div>
      )}
    </Sheet>
  );
}
