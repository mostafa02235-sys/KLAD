import { useNavigate } from 'react-router-dom';
import { FileText, Sticker as StickerIcon, Archive, ChevronRight, Folder, LogIn, LogOut, Pencil, Settings2, Star, Trash2, UserPlus } from 'lucide-react';
import { useApp, toast } from '../store/app';
import { useStats } from '../db/hooks';
import { Avatar, promptDialog } from '../components/ui';
import { Mascot } from '../components/Brand';
import { t } from '../i18n';

const MOODS = ['happy', 'wink', 'wow', 'love'] as const;
const COLORS = ['#FF9A3D', '#FF6B4A', '#B5E61D', '#4C7DF0', '#A99BFF', '#FF8FB1', '#5FD3A8', '#FFC93C'];

export function Profile() {
  const nav = useNavigate();
  const { profile, setProfile } = useApp();
  const stats = useStats();
  return (
    <div className="screen profile" data-testid="profile">
      <div className="topbar">
        <h1 className="title page-title">{t('Profile')}</h1>
        <button className="icon-btn" onClick={() => nav('/settings')} aria-label={t('Settings')} data-testid="open-settings">
          <Settings2 size={20} />
        </button>
      </div>

      <div className="profile-card">
        <Avatar color={profile.avatarColor} mood={profile.avatarMood} size={96} name={profile.name} />
        <button
          className="profile-name"
          onClick={async () => {
            const name = await promptDialog(t('Your name'), profile.name);
            if (name != null) await setProfile({ name: name.trim() });
          }}
        >
          {profile.name || t('Add your name')} <Pencil size={16} />
        </button>
        <div className="small muted">{profile.signedIn && profile.email ? profile.email : t('Local profile · not signed in')}</div>
        <div className="swatches" style={{ justifyContent: 'center', marginTop: 12 }}>
          {COLORS.map((c) => (
            <button key={c} className={`swatch ${profile.avatarColor === c ? 'on' : ''}`} style={{ background: c, width: 28, height: 28 }} onClick={() => setProfile({ avatarColor: c })} aria-label={c} />
          ))}
        </div>
        <div className="chips" style={{ justifyContent: 'center', marginTop: 10 }}>
          {MOODS.map((m) => (
            <button key={m} className={`chip mood-chip ${profile.avatarMood === m ? 'on' : ''}`} onClick={() => setProfile({ avatarMood: m })} aria-label={m}>
              <Mascot size={26} mood={m} shadow={false} />
            </button>
          ))}
        </div>
      </div>

      <div className="stat-row">
        <div className="stat">
          <b>{stats?.notebooks ?? 0}</b>
          <span>{t('notebooks')}</span>
        </div>
        <div className="stat">
          <b>{stats?.books ?? 0}</b>
          <span>{t('books')}</span>
        </div>
        <div className="stat">
          <b>{stats?.pages ?? 0}</b>
          <span>{t('pages')}</span>
        </div>
        <div className="stat">
          <b>{stats?.words ?? 0}</b>
          <span>{t('words')}</span>
        </div>
      </div>

      <div className="list" style={{ marginTop: 20 }}>
        {[
          { to: '/notes', icon: FileText, label: 'Normal Notes', bg: 'var(--k-lime-soft)', c: 'var(--k-lime-deep)' },
          { to: '/studio', icon: StickerIcon, label: 'KLAD Studio stickers', bg: 'var(--k-lavender-soft)', c: 'var(--k-lavender)' },
          { to: '/c/favorites', icon: Star, label: 'Favorites', bg: '#FFF1C9', c: '#E0A400' },
          { to: '/notebooks', icon: Folder, label: 'Folders', bg: 'var(--k-coral-soft)', c: 'var(--k-coral)' },
          { to: '/c/archived', icon: Archive, label: 'Archived', bg: 'var(--k-blue-soft)', c: 'var(--k-blue)' },
          { to: '/c/trash', icon: Trash2, label: 'Trash', bg: 'var(--k-pink-soft)', c: '#E5484D' },
          { to: '/settings', icon: Settings2, label: 'Settings', bg: 'var(--k-lime-soft)', c: 'var(--k-lime-deep)' },
        ].map(({ to, icon: I, label, bg, c }) => (
          <button key={to} className="list-row" onClick={() => nav(to)} data-testid={`profile-${label.toLowerCase()}`}>
            <span className="ico" style={{ background: bg, color: c }}>
              <I size={19} />
            </span>
            <span className="grow t">{t(label)}</span>
            <ChevronRight size={18} className="muted" />
          </button>
        ))}
      </div>

      <div className="list" style={{ marginTop: 16 }}>
        {profile.signedIn ? (
          <button
            className="list-row"
            onClick={async () => {
              await setProfile({ signedIn: false });
              toast(t('Signed out. Your notebooks stay on this device.'));
            }}
          >
            <span className="ico" style={{ background: 'var(--surface-3)' }}>
              <LogOut size={19} />
            </span>
            <span className="grow t">{t('Sign out')}</span>
          </button>
        ) : (
          <>
            <button className="list-row" onClick={() => nav('/auth/signup?from=settings')}>
              <span className="ico" style={{ background: 'var(--k-lime-soft)' }}>
                <UserPlus size={19} />
              </span>
              <span className="grow">
                <span className="t">{t('Create account')}</span>
                <span className="s" style={{ display: 'block' }}>
                  {t('Optional — enables App Lock')}
                </span>
              </span>
            </button>
            {profile.passwordHash && (
              <button className="list-row" onClick={() => nav('/auth/login?from=settings')}>
                <span className="ico" style={{ background: 'var(--k-blue-soft)' }}>
                  <LogIn size={19} />
                </span>
                <span className="grow t">{t('Log in')}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
