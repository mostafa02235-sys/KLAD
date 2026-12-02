import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import { getHTMLFromFragment } from '@tiptap/core';
import { Fragment, type Node as PMNode } from '@tiptap/pm/model';
import { buildExtensions } from './extensions';
import type { CSSProperties } from 'react';

export interface OverflowResult {
  /** HTML that no longer fits and should continue on the next page */
  html: string;
  /** caret offset inside the carried content, when the caret was in it */
  caret: number | null;
}

/** Shared between the outgoing and incoming page editors while text flows to the next page. */
export interface FlowBuffer {
  active: boolean;
  text: string;
}

interface Props {
  flow?: React.MutableRefObject<FlowBuffer>;
  html: string;
  editable: boolean;
  placeholder: string;
  textBox: CSSProperties;
  textVars: CSSProperties;
  className?: string;
  autoFlow: boolean;
  initialCaret?: number | null;
  onChange: (html: string) => void;
  onReady?: (editor: Editor) => void;
  onOverflow?: (r: OverflowResult) => void;
  onFull?: () => void;
}

/** Moves trailing blocks out of the page until the text fits. */
function takeOverflow(editor: Editor): OverflowResult | null {
  const dom = editor.view.dom as HTMLElement;
  if (dom.scrollHeight <= dom.clientHeight + 1) return null;
  const moved: PMNode[] = [];
  const selFrom = editor.state.selection.from;
  let guard = 0;
  while (dom.scrollHeight > dom.clientHeight + 1 && editor.state.doc.childCount > 1 && guard++ < 200) {
    const doc = editor.state.doc;
    const last = doc.lastChild!;
    const start = doc.content.size - last.nodeSize;
    moved.unshift(last);
    editor.view.dispatch(editor.state.tr.delete(start, doc.content.size).setMeta('addToHistory', false).setMeta('klad-flow', true));
  }
  if (!moved.length) return null;
  // everything from `cut` to the old end was moved; the caret keeps its offset in that range
  const cut = editor.state.doc.content.size;
  const caret = selFrom >= cut ? selFrom - cut : null;
  return { html: getHTMLFromFragment(Fragment.from(moved), editor.schema), caret };
}

export function RichText({ flow, html, editable, placeholder, textBox, textVars, className = '', autoFlow, initialCaret, onChange, onReady, onOverflow, onFull }: Props) {
  const cb = useRef({ onChange, onOverflow, onFull, autoFlow });
  cb.current = { onChange, onOverflow, onFull, autoFlow };
  const fullWarned = useRef(false);

  const editor = useEditor({
    extensions: buildExtensions(placeholder),
    content: html || '',
    editable,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: { class: `page-text ${className}`, spellcheck: 'true', dir: 'auto', 'data-testid': 'rich-text' },
      // While the caret is moving to the next page, keep whatever is typed and replay it there.
      handleTextInput: (_view, _from, _to, text) => {
        if (!flow?.current.active) return false;
        flow.current.text += text;
        return true;
      },
      handleKeyDown: (_view, event) => {
        if (!flow?.current.active) return false;
        if (event.key === 'Enter') flow.current.text += '\n';
        else if (event.key === 'Backspace') flow.current.text = flow.current.text.slice(0, -1);
        else return false;
        return true;
      },
    },
    onUpdate: ({ editor: ed, transaction }) => {
      if (transaction.getMeta('klad-flow')) return;
      if (cb.current.autoFlow) {
        const over = takeOverflow(ed);
        if (over) {
          cb.current.onChange(ed.getHTML());
          cb.current.onOverflow?.(over);
          return;
        }
        const dom = ed.view.dom as HTMLElement;
        if (dom.scrollHeight > dom.clientHeight + 1 && !fullWarned.current) {
          fullWarned.current = true;
          cb.current.onFull?.();
        }
      }
      cb.current.onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (!editor) return;
    onReady?.(editor);
    if (initialCaret != null) {
      const pos = Math.min(editor.state.doc.content.size, Math.max(1, initialCaret));
      editor.chain().focus().setTextSelection(pos).run();
      if (flow?.current.active) {
        const buffered = flow.current.text;
        flow.current = { active: false, text: '' };
        buffered.split('\n').forEach((seg, i) => {
          if (i > 0) editor.commands.splitBlock();
          if (seg) editor.view.dispatch(editor.state.tr.insertText(seg));
        });
      }
      // the incoming content may itself overflow — keep flowing
      requestAnimationFrame(() => {
        if (!cb.current.autoFlow) return;
        const over = takeOverflow(editor);
        if (over) {
          cb.current.onChange(editor.getHTML());
          cb.current.onOverflow?.(over);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  return (
    <div className="page-text-host" style={{ ...textBox, ...textVars }}>
      <EditorContent editor={editor} style={{ height: '100%' }} />
    </div>
  );
}
