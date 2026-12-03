import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, Compass, Home, NotebookPen, Plus, User } from 'lucide-react';
import { t } from '../i18n';
import { openCreate } from './CreateSheet';
import { tap } from '../lib/native';

const ITEMS = [
  { to: '/', icon: Home, label: 'Home' },
  { to: '/notebooks', icon: NotebookPen, label: 'Notebooks' },
  { to: '/books', icon: BookOpen, label: 'Books' },
  { to: '/discover', icon: Compass, label: 'Discover' },
  { to: '/profile', icon: User, label: 'Profile' },
];

export function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label={t('Main')}>
      {ITEMS.map(({ to, icon: Icon, label }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-item ${isActive ? 'on' : ''}`} onClick={() => tap()} data-testid={`nav-${label.toLowerCase()}`}>
          <span className="nav-pill">
            <Icon size={21} strokeWidth={2.3} />
          </span>
          <span>{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}

export function Fab({ to, label, folder }: { to?: string; label?: string; folder?: string | null }) {
  const nav = useNavigate();
  return (
    <button
      className="fab"
      onClick={() => {
        tap('medium');
        if (to) nav(to);
        else openCreate(folder);
      }}
      data-testid="fab-create"
    >
      <Plus size={24} strokeWidth={3} /> {label ?? t('New')}
    </button>
  );
}
