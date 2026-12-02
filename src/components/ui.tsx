import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { X } from 'lucide-react';
import { useApp } from '../store/app';
import { t } from '../i18n';
import { Mascot } from './Brand';
import { tap } from '../lib/native';

/* ---------------- Sheet ---------------- */
export function Sheet({ open, onClose, title, children, actions, testId }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; actions?: ReactNode; testId?: string }) {
  useBackClose(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="overlay" onClick={onClose} data-testid={testId}>
      <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        {(title || actions) && (
          <div className="sheet-head">
            <h3>{title}</h3>
            {actions}
            <button className="icon-btn sm flat" onClick={onClose} aria-label={t('Close')}>
              <X size={20} />
            </button>
          </div>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/* Android back button closes the top-most modal first */
type Closer = () => void;
const closers: Closer[] = [];
export function useBackClose(open: boolean, onClose: Closer) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    if (!open) return;
    const fn = () => ref.current();
    closers.push(fn);
    return () => {
      const i = closers.lastIndexOf(fn);
      if (i >= 0) closers.splice(i, 1);
    };
  }, [open]);
}
export function closeTopModal(): boolean {
  const fn = closers[closers.length - 1];
  if (!fn) return false;
  fn();
  return true;
}

/* ---------------- Promise-based dialogs ---------------- */
interface DialogReq {
  kind: 'confirm' | 'prompt';
  title: string;
  message?: string;
  confirm?: string;
  danger?: boolean;
  value?: string;
  placeholder?: string;
  resolve: (v: string | boolean | null) => void;
}
const useDialogs = create<{ req: DialogReq | null }>(() => ({ req: null }));

export function confirmDialog(title: string, message?: string, opts: { confirm?: string; danger?: boolean } = {}): Promise<boolean> {
  return new Promise((resolve) => useDialogs.setState({ req: { kind: 'confirm', title, message, ...opts, resolve: (v) => resolve(!!v) } }));
}
export function promptDialog(title: string, value = '', opts: { placeholder?: string; confirm?: string; message?: string } = {}): Promise<string | null> {
  return new Promise((resolve) => useDialogs.setState({ req: { kind: 'prompt', title, value, ...opts, resolve: (v) => resolve(typeof v === 'string' ? v : null) } }));
}

export function DialogHost() {
  const req = useDialogs((s) => s.req);
  const [val, setVal] = useState('');
  useEffect(() => setVal(req?.value ?? ''), [req]);
  const close = (v: string | boolean | null) => {
    req?.resolve(v);
    useDialogs.setState({ req: null });
  };
  useBackClose(!!req, () => close(null));
  if (!req) return null;
  return (
    <div className="overlay center" onClick={() => close(null)}>
      <form
        className="dialog"
        role="alertdialog"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          tap();
          close(req.kind === 'prompt' ? val : true);
        }}
      >
        <h3>{req.title}</h3>
        {req.message && <p className="text-2">{req.message}</p>}
        {req.kind === 'prompt' && <input className="input" autoFocus value={val} placeholder={req.placeholder} onChange={(e) => setVal(e.target.value)} style={{ marginTop: 12 }} data-testid="prompt-input" />}
        <div className="actions">
          <button type="button" className="btn btn-soft" onClick={() => close(null)}>
            {t('Cancel')}
          </button>
          <button type="submit" className={`btn ${req.danger ? 'btn-danger' : 'btn-primary'}`} data-testid="dialog-confirm">
            {req.confirm ?? (req.kind === 'prompt' ? t('Save') : t('OK'))}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- Toasts ---------------- */
export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  const dismiss = useApp((s) => s.dismissToast);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className={`toast ${x.tone}`} role="status">
          <span>{x.text}</span>
          {x.action && (
            <button
              onClick={() => {
                x.action!.run();
                dismiss(x.id);
              }}
            >
              {x.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Busy overlay ---------------- */
const useBusy = create<{ text: string | null; progress: number | null }>(() => ({ text: null, progress: null }));
export const busy = {
  start: (text: string) => useBusy.setState({ text, progress: null }),
  progress: (p: number) => useBusy.setState({ progress: p }),
  stop: () => useBusy.setState({ text: null, progress: null }),
};
export function BusyHost() {
  const { text, progress } = useBusy();
  if (!text) return null;
  return (
    <div className="busy-overlay">
      <div className="busy-card">
        <Mascot size={84} mood="wow" float />
        <div className="bold">{text}</div>
        {progress != null ? (
          <div className="progress" style={{ width: '100%' }}>
            <div style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : (
          <div className="spinner" />
        )}
      </div>
    </div>
  );
}

/* ---------------- Small controls ---------------- */
export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`switch ${on ? 'on' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        tap();
        onChange(!on);
      }}
    />
  );
}

export function Swatches({ colors, value, onChange, allowCustom = true }: { colors: string[]; value?: string; onChange: (c: string) => void; allowCustom?: boolean }) {
  return (
    <div className="swatches">
      {colors.map((c) => (
        <button key={c} type="button" className={`swatch ${value?.toLowerCase() === c.toLowerCase() ? 'on' : ''}`} style={{ background: c }} onClick={() => onChange(c)} aria-label={c} />
      ))}
      {allowCustom && (
        <label className="swatch custom" aria-label={t('Custom color')}>
          <input type="color" value={value && /^#[0-9a-f]{6}$/i.test(value) ? value : '#ff6b4a'} onChange={(e) => onChange(e.target.value)} />
        </label>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          className={value === o.id ? 'on' : ''}
          onClick={() => {
            tap();
            onChange(o.id);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, action, mood = 'happy' }: { title: string; text?: string; action?: ReactNode; mood?: 'happy' | 'wink' | 'wow' | 'sleepy' }) {
  return (
    <div className="empty">
      <Mascot size={120} mood={mood} float />
      <h3>{title}</h3>
      {text && <p className="text-2">{text}</p>}
      {action}
    </div>
  );
}

export function Avatar({ color, mood = 'happy', size = 44, name }: { color: string; mood?: 'happy' | 'wink' | 'wow' | 'love'; size?: number; name?: string }) {
  return (
    <span className="avatar" style={{ width: size, height: size, background: color }} aria-label={name}>
      <Mascot size={size * 0.95} mood={mood} shadow={false} cover={['#FFE7A8', '#FFC94D']} back="#FFFFFF" />
    </span>
  );
}
