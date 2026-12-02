import { create } from 'zustand';
import { kvGet, kvSet } from '../db/repo';
import { setLang } from '../i18n';
import { setHapticsEnabled } from '../lib/native';
import type { Profile, Settings } from '../types';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  theme: 'system',
  lang: 'en',
  defaultPaper: 'lined',
  defaultFont: 'Nunito',
  // phones get a page shaped like the screen so handwriting and text stay legible
  defaultPageSize: typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600 ? 'phone' : 'a4',
  libraryView: 'grid',
  librarySort: 'edited',
  exportQuality: 2,
  exportIncludeBackground: true,
  haptics: true,
  appLock: false,
  autoFlow: true,
  penOnly: false,
};

export const DEFAULT_PROFILE: Profile = {
  name: '',
  avatarColor: '#FF9A3D',
  avatarMood: 'happy',
  signedIn: false,
};

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'success' | 'error';
  action?: { label: string; run: () => void };
}

interface AppState {
  ready: boolean;
  settings: Settings;
  profile: Profile;
  unlocked: boolean;
  toasts: Toast[];
  load: () => Promise<void>;
  setSettings: (patch: Partial<Settings>) => Promise<void>;
  setProfile: (patch: Partial<Profile>) => Promise<void>;
  setUnlocked: (v: boolean) => void;
  toast: (text: string, tone?: Toast['tone'], action?: Toast['action']) => void;
  dismissToast: (id: number) => void;
}

let toastId = 1;

export function applyTheme(mode: Settings['theme']) {
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', dark ? '#14162A' : '#FFF8EC');
}

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  settings: DEFAULT_SETTINGS,
  profile: DEFAULT_PROFILE,
  unlocked: false,
  toasts: [],
  async load() {
    const settings = { ...DEFAULT_SETTINGS, ...((await kvGet<Partial<Settings>>('settings')) ?? {}) };
    const profile = { ...DEFAULT_PROFILE, ...((await kvGet<Partial<Profile>>('profile')) ?? {}) };
    setLang(settings.lang);
    applyTheme(settings.theme);
    setHapticsEnabled(settings.haptics);
    set({ settings, profile, ready: true, unlocked: !settings.appLock || !profile.passwordHash });
  },
  async setSettings(patch) {
    const settings = { ...get().settings, ...patch };
    set({ settings });
    if (patch.lang) setLang(patch.lang);
    if (patch.theme) applyTheme(patch.theme);
    if (patch.haptics !== undefined) setHapticsEnabled(patch.haptics);
    await kvSet('settings', settings);
  },
  async setProfile(patch) {
    const profile = { ...get().profile, ...patch };
    set({ profile });
    await kvSet('profile', profile);
  },
  setUnlocked(v) {
    set({ unlocked: v });
  },
  toast(text, tone = 'info', action) {
    const id = toastId++;
    set({ toasts: [...get().toasts, { id, text, tone, action }] });
    setTimeout(() => get().dismissToast(id), action ? 5000 : 2800);
  },
  dismissToast(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));

export const toast = (text: string, tone?: Toast['tone'], action?: Toast['action']) => useApp.getState().toast(text, tone, action);
