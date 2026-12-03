import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { ArrowLeft, CheckSquare, Copy, ImagePlus, MoreHorizontal, Palette, Pin, Smile, Star, Tag, Trash2, X } from 'lucide-react';
import { useNote } from '../db/hooks';
import { db } from '../db/db';
import { flushSaves, queueNoteSave } from '../db/autosave';
import { NOTE_COLORS, duplicateNote, restoreNote, trashNote, updateNoteMeta } from '../db/notes';
import { buildNoteExtensions } from '../editor/noteExtensions';
import { TextToolbar, TB } from '../editor/TextToolbar';
import { SaveBadge } from '../components/SaveBadge';
import { Sheet, Swatches, busy } from '../components/ui';
import { StickerPicker } from '../components/StickerPicker';
import { importImageFile, pickFile } from '../lib/assets';
import { timeAgo } from '../lib/format';
import { tap } from '../lib/native';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { Note } from '../types';

function NoteBody({ note, onEditor }: { note: Note; onEditor: (e: Editor) => void }) {
  const editor = useEditor({
    extensions: buildNoteExtensions(t('Start writing…')),
    content: note.html || '',
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: { attributes: { class: 'note-content', spellcheck: 'true', dir: 'auto', 'data-testid': 'note-body' } },
    onUpdate: ({ editor: ed }) => queueNoteSave(note.id, { html: ed.getHTML() }),
  });
  useEffect(() => {
    if (editor) onEditor(editor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);
  return <EditorContent editor={editor} />;
}

function Words({ editor }: { editor: Editor }) {
  const words = useEditorState({ editor, selector: ({ editor: e }) => (e.getText().match(/\S+/g) ?? []).length });
  return <span>{t('{n} words', { n: words })}</span>;
}

export function NoteEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const live = useNote(id);
  // the editor is seeded once from the DB; later live updates only refresh meta (title/tags/flags)
  const [initial, setInitial] = useState<Note | null>(null);
  const [title, setTitle] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [sheet, setSheet] = useState<null | 'menu' | 'tags' | 'stickers'>(null);
  const [tagInput, setTagInput] = useState('');
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!id) return;
    void db.notes.get(id).then((n) => {
      if (!n) return;
      setInitial(n);
      setTitle(n.title);
    });
  }, [id]);
  useEffect(() => () => void flushSaves(), []);
  useEffect(() => {
    const el = titleRef.current;
    if (el) {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [title, initial]);

  if (live === null || (initial === null && live === undefined)) {
    return <div className="note-screen" />;
  }
  if (!initial) return <div className="note-screen" />;
  const note = live ?? initial;

  const insertImage = async () => {
    const f = await pickFile('image/*');
    if (!f) return;
    busy.start(t('Adding image…'));
    try {
      const { id: assetId } = await importImageFile(f, 'note', 1800);
      editor?.chain().focus().insertAssetImage({ assetId }).run();
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      busy.stop();
    }
  };

  const addTag = (raw: string) => {
    const v = raw.trim().toLowerCase().replace(/^#/, '');
    if (v && !note.tags.includes(v)) queueNoteSave(note.id, { tags: [...note.tags, v] });
    setTagInput('');
  };

  return (
    <div className="note-screen" data-testid="note-editor" style={{ ['--note-accent' as string]: note.color }}>
      <header className="note-top">
        <button
          className="icon-btn"
          aria-label={t('Back')}
          onClick={async () => {
            await flushSaves();
            nav(-1);
          }}
          data-testid="note-back"
        >
          <ArrowLeft size={20} />
        </button>
        <div className="spacer" />
        <SaveBadge />
        <button
          className={`icon-btn ${note.favorite ? 'fav-on' : ''}`}
          aria-label={note.favorite ? t('Remove from favorites') : t('Add to favorites')}
          aria-pressed={note.favorite}
          onClick={() => {
            tap();
            void updateNoteMeta(note.id, { favorite: !note.favorite });
          }}
          data-testid="note-fav"
        >
          <Star size={19} fill={note.favorite ? 'currentColor' : 'none'} />
        </button>
        <button className="icon-btn" aria-label={t('More')} onClick={() => setSheet('menu')} data-testid="note-menu">
          <MoreHorizontal size={20} />
        </button>
      </header>

      <div className="note-scroll">
        <article className="note-doc">
          <div className="note-accent-bar" />
          <textarea
            ref={titleRef}
            className="note-title"
            value={title}
            rows={1}
            placeholder={t('Title')}
            onChange={(e) => {
              setTitle(e.target.value);
              queueNoteSave(note.id, { title: e.target.value });
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                editor?.commands.focus('start');
              }
            }}
            data-testid="note-title"
          />
          <div className="note-meta">
            <span>{t('Edited {t}', { t: timeAgo(note.updatedAt) })}</span>
            {editor && (
              <>
                <span>·</span>
                <Words editor={editor} />
              </>
            )}
            {note.tags.map((tg) => (
              <button key={tg} className="tag" onClick={() => setSheet('tags')}>
                #{tg}
              </button>
            ))}
          </div>
          <NoteBody note={initial} onEditor={setEditor} />
        </article>
      </div>

      {editor && (
        <div className="note-bottom">
          <TextToolbar
            editor={editor}
            extras={
              <>
                <TB label={t('Checklist')} onClick={() => editor.chain().focus().toggleTaskList().run()}>
                  <CheckSquare size={19} />
                </TB>
                <TB label={t('Insert image')} onClick={insertImage}>
                  <ImagePlus size={19} />
                </TB>
                <TB label={t('Stickers')} onClick={() => setSheet('stickers')}>
                  <Smile size={19} />
                </TB>
              </>
            }
          />
        </div>
      )}

      <Sheet open={sheet === 'menu'} onClose={() => setSheet(null)} title={t('Note')}>
        <div className="label" style={{ marginBottom: 8 }}>
          <Palette size={14} style={{ verticalAlign: -2 }} /> {t('Accent color')}
        </div>
        <Swatches colors={NOTE_COLORS} value={note.color} onChange={(c) => void updateNoteMeta(note.id, { color: c })} allowCustom={false} />
        <div className="menu-list" style={{ marginTop: 16 }}>
          <button className="menu-item" onClick={() => setSheet('tags')}>
            <Tag size={20} /> {t('Tags')}
          </button>
          <button
            className="menu-item"
            onClick={() => {
              void updateNoteMeta(note.id, { pinned: !note.pinned });
              setSheet(null);
            }}
          >
            <Pin size={20} /> {note.pinned ? t('Unpin') : t('Pin to top')}
          </button>
          <button
            className="menu-item"
            onClick={async () => {
              await flushSaves();
              const c = await duplicateNote(note.id);
              setSheet(null);
              if (c) nav(`/note/${c.id}`, { replace: true });
            }}
          >
            <Copy size={20} /> {t('Duplicate')}
          </button>
          <button
            className="menu-item danger"
            data-testid="note-delete"
            onClick={async () => {
              await flushSaves();
              await trashNote(note.id);
              toast(t('Moved to trash'), 'info', { label: t('Undo'), run: () => void restoreNote(note.id) });
              nav(-1);
            }}
          >
            <Trash2 size={20} /> {t('Move to trash')}
          </button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'tags'} onClose={() => setSheet(null)} title={t('Tags')}>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            addTag(tagInput);
          }}
        >
          <input className="input" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder={t('Add a tag…')} data-testid="note-tag-input" />
          <button className="btn btn-primary" type="submit">
            {t('Add')}
          </button>
        </form>
        <div className="chips" style={{ marginTop: 14 }}>
          {note.tags.map((tg) => (
            <button key={tg} className="chip on" onClick={() => queueNoteSave(note.id, { tags: note.tags.filter((x) => x !== tg) })}>
              #{tg} <X size={14} />
            </button>
          ))}
        </div>
      </Sheet>

      <StickerPicker
        open={sheet === 'stickers'}
        onClose={() => setSheet(null)}
        onPick={(s) => {
          editor?.chain().focus().insertAssetImage({ assetId: s.assetId, sticker: true, width: 25 }).run();
          setSheet(null);
        }}
      />
    </div>
  );
}
