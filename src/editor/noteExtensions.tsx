import { mergeAttributes, Node } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type ReactNodeViewProps } from '@tiptap/react';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Trash2 } from 'lucide-react';
import { buildExtensions } from './extensions';
import { useAssetUrl } from '../lib/assets';
import { t } from '../i18n';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    assetImage: {
      insertAssetImage: (attrs: { assetId: string; width?: number; sticker?: boolean }) => ReturnType;
    };
  }
}

const WIDTHS = [25, 50, 75, 100];

function AssetImageView({ node, selected, updateAttributes, deleteNode, editor }: ReactNodeViewProps) {
  const url = useAssetUrl(node.attrs.assetId as string);
  const sticker = !!node.attrs.sticker;
  return (
    <NodeViewWrapper className={`note-img-wrap ${selected ? 'sel' : ''} ${sticker ? 'is-sticker' : ''}`} data-drag-handle>
      {url ? <img src={url} alt="" draggable={false} style={{ width: `${node.attrs.width}%` }} className="note-img" /> : <div className="note-img-ph" />}
      {selected && editor.isEditable && (
        <div className="note-img-tools" contentEditable={false}>
          {WIDTHS.map((w) => (
            <button key={w} type="button" className={node.attrs.width === w ? 'on' : ''} onMouseDown={(e) => e.preventDefault()} onClick={() => updateAttributes({ width: w })}>
              {w}%
            </button>
          ))}
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={deleteNode} aria-label={t('Delete')}>
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </NodeViewWrapper>
  );
}

/** An image stored in KLAD's local asset store (photos and stickers). */
export const AssetImage = Node.create({
  name: 'assetImage',
  group: 'block',
  atom: true,
  draggable: true,
  selectable: true,
  addAttributes() {
    return {
      assetId: { default: null, parseHTML: (el) => el.getAttribute('data-asset-id') },
      width: { default: 100, parseHTML: (el) => Number(el.getAttribute('data-width')) || 100 },
      sticker: { default: false, parseHTML: (el) => el.getAttribute('data-sticker') === 'true' },
    };
  },
  parseHTML() {
    return [{ tag: 'img[data-asset-id]' }];
  },
  renderHTML({ node, HTMLAttributes }) {
    return [
      'img',
      mergeAttributes(HTMLAttributes, {
        'data-asset-id': node.attrs.assetId,
        'data-width': node.attrs.width,
        'data-sticker': String(node.attrs.sticker),
        class: 'note-img',
        style: `width:${node.attrs.width}%`,
      }),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(AssetImageView);
  },
  addCommands() {
    return {
      insertAssetImage:
        (attrs) =>
        ({ commands }) =>
          commands.insertContent([{ type: this.name, attrs: { width: attrs.sticker ? 25 : 100, sticker: false, ...attrs } }, { type: 'paragraph' }]),
    };
  },
});

export function buildNoteExtensions(placeholder: string) {
  return [...buildExtensions(placeholder), TaskList, TaskItem.configure({ nested: true }), AssetImage];
}
