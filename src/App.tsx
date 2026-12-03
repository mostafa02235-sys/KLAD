import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useApp, applyTheme } from './store/app';
import { BusyHost, DialogHost, Toasts, closeTopModal } from './components/ui';
import { BottomNav } from './components/Nav';
import { Splash, Welcome, Intro, ProfileSetup } from './screens/Onboarding';
import { Auth, LockScreen } from './screens/Auth';
import { Home } from './screens/Home';
import { Library, Collection } from './screens/Library';
import { Create, Customize } from './screens/Create';
import { EditorScreen } from './screens/Editor';
import { PagesOverview } from './screens/PagesOverview';
import { BookReader } from './screens/BookReader';
import { Discover } from './screens/Discover';
import { Profile } from './screens/Profile';
import { SettingsScreen } from './screens/Settings';
import { Search } from './screens/Search';
import { NotesLibrary } from './screens/Notes';
import { NoteEditor } from './screens/NoteEditor';
import { Studio } from './screens/Studio';
import { StickerMaker } from './screens/StickerMaker';
import { BookWizard } from './screens/BookWizard';
import { CreateSheet } from './components/CreateSheet';
import { flushSaves, installLifecycleFlush, recoverWAL } from './db/autosave';
import { purgeOldTrash } from './db/repo';
import { purgeOldNotes } from './db/notes';
import { requestPersistence } from './db/db';
import { isNative } from './lib/native';
import { toast } from './store/app';
import { t } from './i18n';

const NAV_ROUTES = ['/', '/notebooks', '/books', '/discover', '/profile'];

function NativeBridge() {
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => {
    if (!isNative()) return;
    const sub = CapApp.addListener('backButton', () => {
      if (closeTopModal()) return;
      if (loc.pathname === '/' || loc.pathname === '/welcome') void CapApp.minimizeApp();
      else nav(-1);
    });
    const st = CapApp.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) void flushSaves();
    });
    const pause = CapApp.addListener('pause', () => void flushSaves());
    return () => {
      void sub.then((s) => s.remove());
      void st.then((s) => s.remove());
      void pause.then((s) => s.remove());
    };
  }, [loc.pathname, nav]);
  return null;
}

function Shell() {
  const loc = useLocation();
  const { settings, unlocked, profile } = useApp();
  const showNav = NAV_ROUTES.includes(loc.pathname);
  if (settings.appLock && profile.passwordHash && !unlocked) return <LockScreen />;
  const needsOnboarding = !settings.onboarded;
  const onboardingPaths = ['/welcome', '/intro', '/setup', '/auth/login', '/auth/signup'];
  if (needsOnboarding && !onboardingPaths.includes(loc.pathname)) return <Navigate to="/welcome" replace />;
  return (
    <div className="app-shell">
      <NativeBridge />
      <Routes>
        <Route path="/welcome" element={<Welcome />} />
        <Route path="/intro" element={<Intro />} />
        <Route path="/setup" element={<ProfileSetup />} />
        <Route path="/auth/:mode" element={<Auth />} />
        <Route path="/" element={<Home />} />
        <Route path="/notebooks" element={<Library kind="notebook" key="nb" />} />
        <Route path="/books" element={<Library kind="book" key="bk" />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/search" element={<Search />} />
        <Route path="/create" element={<Create />} />
        <Route path="/customize/:id" element={<Customize />} />
        <Route path="/edit/:id" element={<EditorScreen />} />
        <Route path="/pages/:id" element={<PagesOverview />} />
        <Route path="/book/:id" element={<BookReader />} />
        <Route path="/c/:key" element={<Collection />} />
        <Route path="/notes" element={<NotesLibrary />} />
        <Route path="/note/:id" element={<NoteEditor />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/studio/new" element={<StickerMaker />} />
        <Route path="/create-book" element={<BookWizard />} />
        <Route path="/design-book/:id" element={<BookWizard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {showNav && settings.onboarded && <BottomNav />}
      <CreateSheet />
    </div>
  );
}

export default function App() {
  const { ready, load, settings } = useApp();
  const [splash, setSplash] = useState<'show' | 'leaving' | 'gone'>('show');

  useEffect(() => {
    void (async () => {
      installLifecycleFlush();
      try {
        const recovered = await recoverWAL();
        if (recovered) setTimeout(() => toast(t('Recovered {n} unsaved changes', { n: recovered }), 'success'), 1800);
      } catch (e) {
        console.warn(e);
      }
      await load();
      void requestPersistence();
      void purgeOldTrash();
      void purgeOldNotes();
      if (isNative()) {
        void SplashScreen.hide().catch(() => {});
      }
    })();
    const tm1 = setTimeout(() => setSplash('leaving'), 1500);
    const tm2 = setTimeout(() => setSplash('gone'), 1950);
    return () => {
      clearTimeout(tm1);
      clearTimeout(tm2);
    };
  }, [load]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const on = () => settings.theme === 'system' && applyTheme('system');
    mq?.addEventListener?.('change', on);
    if (isNative()) {
      const dark = document.documentElement.dataset.theme === 'dark';
      void StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
      void StatusBar.setBackgroundColor({ color: dark ? '#14162A' : '#FFF8EC' }).catch(() => {});
    }
    return () => mq?.removeEventListener?.('change', on);
  }, [settings.theme]);

  return (
    <HashRouter>
      {ready && <Shell />}
      {splash !== 'gone' && <Splash leaving={splash === 'leaving'} />}
      <DialogHost />
      <BusyHost />
      <Toasts />
    </HashRouter>
  );
}
