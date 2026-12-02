import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Database, Download, Heart, Lock, Moon, Palette, Shield, Sparkles, Trash2, Upload } from 'lucide-react';
import { useApp, toast } from '../store/app';
import { Segmented, Switch, confirmDialog, busy } from '../components/ui';
import { Mascot, Wordmark } from '../components/Brand';
import { PaperSwatch } from '../components/Paper';
import { FONTS } from '../design/library';
import { PAPERS, PAGE_SIZES } from '../design/papers';
import { LANGS, t } from '../i18n';
import { db } from '../db/db';
import { collectGarbageAssets, emptyTrash } from '../db/repo';
import { exportBackup, importBackup } from '../db/backup';
import { deliverFile } from '../lib/native';
import { pickFile } from '../lib/assets';
import { formatBytes } from '../lib/format';
import type { Settings as S } from '../types';

export const APP_VERSION = '1.0.0';

function Group({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="settings-group">
      <div className="settings-head">
        {icon}
        <h2>{title}</h2>
      </div>
      <div className="card stack-4">{children}</div>
    </section>
  );
}

function Line({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="settings-line">
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="bold">{title}</div>
        {sub && <div className="xs muted">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

function useStorage() {
  const [info, setInfo] = useState<{ usage?: number; quota?: number; persisted?: boolean; notebooks: number; pages: number; images: number; imageBytes: number; trash: number } | null>(null);
  const refresh = async () => {
    const est = await navigator.storage?.estimate?.().catch(() => undefined);
    let imageBytes = 0;
    await db.assets.each((a) => (imageBytes += a.blob.size));
    setInfo({
      usage: est?.usage,
      quota: est?.quota,
      persisted: await navigator.storage?.persisted?.().catch(() => false),
      notebooks: await db.notebooks.count(),
      pages: await db.pages.count(),
      images: await db.assets.count(),
      imageBytes,
      trash: await db.notebooks.filter((n) => n.trashedAt != null).count(),
    });
  };
  useEffect(() => {
    void refresh();
  }, []);
  return [info, refresh] as const;
}

export function SettingsScreen() {
  const nav = useNavigate();
  const { settings, setSettings, profile } = useApp();
  const [storage, refresh] = useStorage();
  const set = (p: Partial<S>) => void setSettings(p);

  return (
    <div className="screen no-nav settings" data-testid="settings">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <h1 className="title">{t('Settings')}</h1>
      </div>

      <Group icon={<Moon size={18} />} title={t('Appearance')}>
        <Line title={t('Theme')}>
          <Segmented
            value={settings.theme}
            onChange={(v) => set({ theme: v })}
            options={[
              { id: 'light', label: t('Light') },
              { id: 'dark', label: t('Dark') },
              { id: 'system', label: t('System') },
            ]}
          />
        </Line>
        <Line title={t('Language')}>
          <Segmented value={settings.lang} onChange={(v) => set({ lang: v })} options={LANGS.map((l) => ({ id: l.id, label: l.name }))} />
        </Line>
        <Line title={t('Haptic feedback')} sub={t('Gentle vibrations on taps')}>
          <Switch on={settings.haptics} onChange={(v) => set({ haptics: v })} />
        </Line>
      </Group>

      <Group icon={<Palette size={18} />} title={t('Writing defaults')}>
        <div>
          <div className="bold" style={{ marginBottom: 10 }}>
            {t('Default paper style')}
          </div>
          <div className="h-scroll paper-scroll">
            {PAPERS.map((p) => (
              <PaperSwatch key={p.id} paper={{ type: p.id, background: { kind: 'none' } }} label={t(p.name)} selected={settings.defaultPaper === p.id} onClick={() => set({ defaultPaper: p.id })} />
            ))}
          </div>
        </div>
        <div>
          <div className="bold" style={{ marginBottom: 10 }}>
            {t('Default font')}
          </div>
          <div className="chips">
            {FONTS.map((f) => (
              <button key={f.id} className={`chip ${settings.defaultFont === f.id ? 'on' : ''}`} style={{ fontFamily: f.css }} onClick={() => set({ defaultFont: f.id })}>
                {f.name}
              </button>
            ))}
          </div>
        </div>
        <Line title={t('Default page size')}>
          <select className="select" style={{ width: 130, height: 44 }} value={settings.defaultPageSize} onChange={(e) => set({ defaultPageSize: e.target.value as S['defaultPageSize'] })}>
            {Object.values(PAGE_SIZES).map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name)}
              </option>
            ))}
          </select>
        </Line>
        <Line title={t('Flow text to next page')} sub={t('When a page fills up, keep writing on the next one')}>
          <Switch on={settings.autoFlow} onChange={(v) => set({ autoFlow: v })} />
        </Line>
        <Line title={t('Stylus only drawing')} sub={t('Fingers scroll and zoom; only a stylus draws')}>
          <Switch on={settings.penOnly} onChange={(v) => set({ penOnly: v })} />
        </Line>
      </Group>

      <Group icon={<Download size={18} />} title={t('Export')}>
        <Line title={t('PDF & image quality')}>
          <Segmented
            value={String(settings.exportQuality) as '1' | '2' | '3'}
            onChange={(v) => set({ exportQuality: Number(v) as 1 | 2 | 3 })}
            options={[
              { id: '1', label: t('Draft') },
              { id: '2', label: t('Good') },
              { id: '3', label: t('Best') },
            ]}
          />
        </Line>
        <Line title={t('Include backgrounds')} sub={t('Turn off for printer-friendly exports')}>
          <Switch on={settings.exportIncludeBackground} onChange={(v) => set({ exportIncludeBackground: v })} />
        </Line>
      </Group>

      <Group icon={<Database size={18} />} title={t('Storage')}>
        {storage && (
          <>
            <div className="storage-bar">
              <div style={{ width: `${storage.quota && storage.usage ? Math.max(2, (storage.usage / storage.quota) * 100) : 2}%` }} />
            </div>
            <div className="small text-2">
              {storage.usage != null ? t('{u} used', { u: formatBytes(storage.usage) }) : t('Usage unavailable')}
              {storage.quota ? ` · ${t('{q} available', { q: formatBytes(storage.quota) })}` : ''}
            </div>
            <div className="storage-stats">
              <span>
                <b>{storage.notebooks}</b> {t('notebooks')}
              </span>
              <span>
                <b>{storage.pages}</b> {t('pages')}
              </span>
              <span>
                <b>{storage.images}</b> {t('images')} ({formatBytes(storage.imageBytes)})
              </span>
            </div>
            <div className="xs muted">{storage.persisted ? t('✓ Protected storage: the system will not clear your notebooks.') : t('Storage is on this device only. Make regular backups.')}</div>
          </>
        )}
        <div className="col">
          <button
            className="btn btn-soft block"
            onClick={async () => {
              busy.start(t('Creating backup…'));
              try {
                const blob = await exportBackup();
                const d = new Date().toISOString().slice(0, 10);
                await deliverFile(blob, `KLAD-backup-${d}.json`, { share: true, title: 'KLAD backup' });
                toast(t('Backup created'), 'success');
              } catch (e) {
                toast((e as Error).message, 'error');
              } finally {
                busy.stop();
              }
            }}
            data-testid="backup-export"
          >
            <Download size={18} /> {t('Back up everything')}
          </button>
          <button
            className="btn btn-soft block"
            onClick={async () => {
              const f = await pickFile('application/json,.json');
              if (!f) return;
              busy.start(t('Restoring…'));
              try {
                const r = await importBackup(await f.text());
                toast(t('Restored {n} notebooks', { n: r.notebooks }), 'success');
                await refresh();
              } catch (e) {
                toast((e as Error).message, 'error');
              } finally {
                busy.stop();
              }
            }}
          >
            <Upload size={18} /> {t('Restore from backup')}
          </button>
          <button
            className="btn btn-soft block"
            onClick={async () => {
              const n = await collectGarbageAssets();
              toast(t('Removed {n} unused images', { n }), 'success');
              await refresh();
            }}
          >
            <Sparkles size={18} /> {t('Clean up unused images')}
          </button>
          {storage && storage.trash > 0 && (
            <button
              className="btn btn-soft block"
              onClick={async () => {
                if (await confirmDialog(t('Empty trash?'), t('Everything in the trash will be permanently deleted.'), { danger: true, confirm: t('Empty') })) {
                  await emptyTrash();
                  await refresh();
                }
              }}
            >
              <Trash2 size={18} /> {t('Empty trash ({n})', { n: storage.trash })}
            </button>
          )}
        </div>
      </Group>

      <Group icon={<Shield size={18} />} title={t('Privacy')}>
        <div className="small text-2">{t('KLAD works fully offline. Your notebooks, drawings and account never leave this device unless you export or share them.')}</div>
        <Line title={t('App Lock')} sub={profile.passwordHash ? t('Ask for your password when KLAD opens') : t('Create a local account to enable')}>
          <Switch
            on={settings.appLock}
            onChange={(v) => {
              if (v && !profile.passwordHash) {
                nav('/auth/signup?from=settings');
                return;
              }
              set({ appLock: v });
            }}
          />
        </Line>
        <button
          className="btn btn-outline block danger-outline"
          onClick={async () => {
            if (!(await confirmDialog(t('Erase all data?'), t('All notebooks, books, images and settings on this device will be deleted. This cannot be undone.'), { danger: true, confirm: t('Erase everything') }))) return;
            await db.delete();
            localStorage.clear();
            location.href = location.pathname;
          }}
        >
          <Lock size={18} /> {t('Erase all data')}
        </button>
      </Group>

      <Group icon={<Heart size={18} />} title={t('About KLAD')}>
        <div className="about">
          <Mascot size={96} mood="wink" float />
          <Wordmark size={40} />
          <div className="small muted">
            {t('Version')} {APP_VERSION}
          </div>
          <p className="small text-2 center">{t('A creative digital notebook for notes, sketches, journals and books. Made with care, works offline, no ads, no tracking.')}</p>
          <p className="xs muted center">{t('Built with React, TipTap, Dexie, perfect-freehand, jsPDF and Capacitor. Fonts from the Google Fonts library (OFL).')}</p>
        </div>
      </Group>
    </div>
  );
}
