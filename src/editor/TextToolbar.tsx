import { useState } from 'react';
import { useEditorState, type Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Type,
  Underline,
  Undo2,
  UnfoldVertical,
} from 'lucide-react';
import { FONTS, HIGHLIGHTS, SWATCHES } from '../design/library';
import { t } from '../i18n';
import { tap } from '../lib/native';

type Panel = null | 'style' | 'color' | 'highlight' | 'font' | 'size' | 'spacing' | 'align';

const SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '40px', '48px'];
const SPACINGS: { v: string | null; label: string }[] = [
  { v: null, label: 'Page lines' },
  { v: '1.2', label: '1.0' },
  { v: '1.5', label: '1.5' },
  { v: '2', label: '2.0' },
  { v: '2.5', label: '2.5' },
];

export function TB({ on, label, onClick, children, disabled }: { on?: boolean; label: string; onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      className={`tb ${on ? 'on' : ''}`}
      aria-label={label}
      title={label}
      aria-pressed={on}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        tap();
        onClick();
      }}
    >
      {children}
    </button>
  );
}

export function TextToolbar({ editor, extras }: { editor: Editor; extras?: React.ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      h3: e.isActive('heading', { level: 3 }),
      align: (['left', 'center', 'right', 'justify'] as const).find((a) => e.isActive({ textAlign: a })) ?? 'left',
      color: (e.getAttributes('textStyle').color as string) ?? '',
      font: (e.getAttributes('textStyle').fontFamily as string) ?? '',
      size: (e.getAttributes('textStyle').fontSize as string) ?? '',
      highlight: (e.getAttributes('highlight').color as string) ?? '',
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const c = () => editor.chain().focus();
  const toggle = (p: Panel) => setPanel(panel === p ? null : p);
  const AlignIcon = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify }[s.align];
  const styleLabel = s.h1 ? t('Title') : s.h2 ? t('Heading') : s.h3 ? t('Subheading') : t('Body');

  return (
    <div className="text-toolbar" data-testid="text-toolbar">
      {panel && (
        <div className="tb-panel">
          {panel === 'style' && (
            <div className="chips">
              <button className={`chip ${!s.h1 && !s.h2 && !s.h3 ? 'on' : ''}`} onClick={() => c().setParagraph().run()}>
                {t('Body')}
              </button>
              <button className={`chip ${s.h1 ? 'on' : ''}`} onClick={() => c().toggleHeading({ level: 1 }).run()} style={{ fontSize: 18 }}>
                {t('Title')}
              </button>
              <button className={`chip ${s.h2 ? 'on' : ''}`} onClick={() => c().toggleHeading({ level: 2 }).run()} style={{ fontSize: 16 }}>
                {t('Heading')}
              </button>
              <button className={`chip ${s.h3 ? 'on' : ''}`} onClick={() => c().toggleHeading({ level: 3 }).run()}>
                {t('Subheading')}
              </button>
            </div>
          )}
          {panel === 'color' && (
            <div className="swatches">
              {SWATCHES.map((col) => (
                <button key={col} className={`swatch ${s.color === col ? 'on' : ''}`} style={{ background: col }} onMouseDown={(e) => e.preventDefault()} onClick={() => c().setColor(col).run()} aria-label={col} />
              ))}
              <label className="swatch custom" aria-label={t('Custom color')}>
                <input type="color" onChange={(e) => c().setColor(e.target.value).run()} />
              </label>
              <button className="chip" onClick={() => c().unsetColor().run()}>
                {t('Default')}
              </button>
            </div>
          )}
          {panel === 'highlight' && (
            <div className="swatches">
              {HIGHLIGHTS.map((col) => (
                <button key={col} className={`swatch ${s.highlight === col ? 'on' : ''}`} style={{ background: col }} onMouseDown={(e) => e.preventDefault()} onClick={() => c().setHighlight({ color: col }).run()} aria-label={col} />
              ))}
              <button className="chip" onClick={() => c().unsetHighlight().run()}>
                {t('None')}
              </button>
            </div>
          )}
          {panel === 'font' && (
            <div className="chips">
              <button className={`chip ${!s.font ? 'on' : ''}`} onClick={() => c().unsetFontFamily().run()}>
                {t('Notebook font')}
              </button>
              {FONTS.map((f) => (
                <button key={f.id} className={`chip ${s.font === f.css ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => c().setFontFamily(f.css).run()}>
                  {f.name}
                </button>
              ))}
            </div>
          )}
          {panel === 'size' && (
            <div className="chips">
              <button className={`chip ${!s.size ? 'on' : ''}`} onClick={() => c().unsetFontSize().run()}>
                {t('Default')}
              </button>
              {SIZES.map((z) => (
                <button key={z} className={`chip ${s.size === z ? 'on' : ''}`} onClick={() => c().setFontSize(z).run()}>
                  {parseInt(z)}
                </button>
              ))}
            </div>
          )}
          {panel === 'spacing' && (
            <div className="chips">
              {SPACINGS.map((sp) => (
                <button key={sp.label} className="chip" onClick={() => c().setBlockLineHeight(sp.v).run()}>
                  {t(sp.label)}
                </button>
              ))}
            </div>
          )}
          {panel === 'align' && (
            <div className="chips">
              {(['left', 'center', 'right', 'justify'] as const).map((a) => {
                const I = { left: AlignLeft, center: AlignCenter, right: AlignRight, justify: AlignJustify }[a];
                return (
                  <button key={a} className={`chip ${s.align === a ? 'on' : ''}`} onClick={() => c().setTextAlign(a).run()} aria-label={a}>
                    <I size={18} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
      <div className="tb-row">
        <TB label={t('Undo')} onClick={() => c().undo().run()} disabled={!s.canUndo}>
          <Undo2 size={19} />
        </TB>
        <TB label={t('Redo')} onClick={() => c().redo().run()} disabled={!s.canRedo}>
          <Redo2 size={19} />
        </TB>
        <span className="tb-sep" />
        <button type="button" className={`tb tb-text ${panel === 'style' ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => toggle('style')} data-testid="tb-style">
          {styleLabel}
        </button>
        <TB label={t('Bold')} on={s.bold} onClick={() => c().toggleBold().run()}>
          <Bold size={19} />
        </TB>
        <TB label={t('Italic')} on={s.italic} onClick={() => c().toggleItalic().run()}>
          <Italic size={19} />
        </TB>
        <TB label={t('Underline')} on={s.underline} onClick={() => c().toggleUnderline().run()}>
          <Underline size={19} />
        </TB>
        <TB label={t('Strikethrough')} on={s.strike} onClick={() => c().toggleStrike().run()}>
          <Strikethrough size={19} />
        </TB>
        <span className="tb-sep" />
        <TB label={t('Text color')} on={panel === 'color'} onClick={() => toggle('color')}>
          <span className="tb-color">
            <Baseline size={19} />
            <i style={{ background: s.color || 'currentColor' }} />
          </span>
        </TB>
        <TB label={t('Highlight')} on={panel === 'highlight'} onClick={() => toggle('highlight')}>
          <span className="tb-color">
            <Highlighter size={19} />
            <i style={{ background: s.highlight || '#FFF08A' }} />
          </span>
        </TB>
        <TB label={t('Font')} on={panel === 'font'} onClick={() => toggle('font')}>
          <Type size={19} />
        </TB>
        <button type="button" className={`tb tb-text ${panel === 'size' ? 'on' : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={() => toggle('size')} aria-label={t('Font size')}>
          {s.size ? parseInt(s.size) : 'Aa'}
        </button>
        <span className="tb-sep" />
        <TB label={t('Alignment')} on={panel === 'align'} onClick={() => toggle('align')}>
          <AlignIcon size={19} />
        </TB>
        <TB label={t('Bullet list')} on={s.bullet} onClick={() => c().toggleBulletList().run()}>
          <List size={19} />
        </TB>
        <TB label={t('Numbered list')} on={s.ordered} onClick={() => c().toggleOrderedList().run()}>
          <ListOrdered size={19} />
        </TB>
        <TB label={t('Decrease indent')} onClick={() => (editor.isActive('listItem') ? c().liftListItem('listItem').run() : c().outdent().run())}>
          <IndentDecrease size={19} />
        </TB>
        <TB label={t('Increase indent')} onClick={() => (editor.isActive('listItem') ? c().sinkListItem('listItem').run() : c().indent().run())}>
          <IndentIncrease size={19} />
        </TB>
        <TB label={t('Line spacing')} on={panel === 'spacing'} onClick={() => toggle('spacing')}>
          <UnfoldVertical size={19} />
        </TB>
        <span className="tb-sep" />
        <TB label={t('Quote')} on={s.quote} onClick={() => c().toggleBlockquote().run()}>
          <Quote size={19} />
        </TB>
        <TB label={t('Divider')} onClick={() => c().setHorizontalRule().run()}>
          <Minus size={19} />
        </TB>
        <TB label={t('Clear formatting')} onClick={() => c().unsetAllMarks().clearNodes().run()}>
          <RemoveFormatting size={19} />
        </TB>
        {extras && <span className="tb-sep" />}
        {extras}
      </div>
    </div>
  );
}
