import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { Mascot, Wordmark } from '../components/Brand';
import { CoverArt } from '../components/CoverArt';
import { PaperSwatch } from '../components/Paper';
import { Swatches } from '../components/ui';
import { useApp } from '../store/app';
import { createNotebook } from '../db/repo';
import { makeCover } from '../design/library';
import { t } from '../i18n';
import { tap, success } from '../lib/native';
import type { PaperType } from '../types';

export function Splash({ leaving }: { leaving: boolean }) {
  return (
    <div className={`splash ${leaving ? 'leaving' : ''}`} data-testid="splash">
      <div className="splash-blob b1" />
      <div className="splash-blob b2" />
      <div className="splash-blob b3" />
      <div className="splash-inner">
        <div className="splash-mascot">
          <Mascot size={150} mood="happy" />
        </div>
        <Wordmark size={64} animated />
        <div className="splash-tag">{t('your creative notebook')}</div>
      </div>
    </div>
  );
}

export function Welcome() {
  const nav = useNavigate();
  return (
    <div className="welcome" data-testid="welcome">
      <div className="welcome-shapes">
        <span className="ws ws-lime" />
        <span className="ws ws-navy" />
        <span className="ws ws-lav" />
      </div>
      <div className="welcome-body">
        <Wordmark size={30} />
        <h1 className="welcome-title">{t("Let's fill some pages!")}</h1>
        <p className="text-2">{t('Notes, sketches, journals and real books — all in one cozy notebook. Welcome to KLAD.')}</p>
        <button
          className="btn btn-primary block"
          onClick={() => {
            tap();
            nav('/intro');
          }}
          data-testid="get-started"
        >
          {t('Get started')}
        </button>
        <button className="btn btn-outline block lime-outline" onClick={() => nav('/auth/login?from=welcome')}>
          {t('I have an account')}
        </button>
      </div>
      <div className="welcome-mascot">
        <Mascot size={300} mood="happy" lookY={-3} cover={['#C5F04A', '#8DCB17']} back="#8FB3FF" ribbon="#FF6B4A" />
      </div>
    </div>
  );
}

const SLIDES = [
  { bg: 'var(--k-coral)', title: 'Write, sketch & dream', text: 'Type with a rich keyboard editor or draw freely with your finger — switch any time.', mood: 'happy' as const, art: 'pen' },
  { bg: 'var(--k-blue)', title: 'Make real books', text: 'Design covers, write chapters and flip through pages like a real book.', mood: 'wow' as const, art: 'books' },
  { bg: 'var(--k-lime)', title: 'Your paper, your way', text: 'Lined, grid, dotted, music, Cornell and more — with beautiful backgrounds.', mood: 'love' as const, art: 'paper' },
  { bg: 'var(--k-lavender)', title: 'Never lose a word', text: 'Everything saves automatically on your device and works fully offline.', mood: 'wink' as const, art: 'safe' },
];

export function Intro() {
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const s = SLIDES[i];
  const next = () => {
    tap();
    if (i < SLIDES.length - 1) setI(i + 1);
    else nav('/setup');
  };
  return (
    <div className="intro" style={{ background: s.bg }} data-testid="intro">
      <button className="intro-skip" onClick={() => nav('/setup')}>
        {t('Skip')}
      </button>
      <div className="intro-art" key={i}>
        {s.art === 'books' ? (
          <div className="intro-books">
            <CoverArt cover={makeCover(8, { pattern: 'leather', sticker: 'none', font: 'EB Garamond', textColor: '#F6E7C8' })} title={t('The Lost Key')} author="You" kind="book" width={110} style={{ transform: 'rotate(-8deg)' }} />
            <CoverArt cover={makeCover(4, { pattern: 'stars', sticker: 'moon', font: 'Cinzel', textColor: '#FFF' })} title={t('Moon Tales')} kind="book" width={130} style={{ zIndex: 2 }} />
            <CoverArt cover={makeCover(2, { pattern: 'confetti' })} title={t('My Story')} kind="book" width={110} style={{ transform: 'rotate(8deg)' }} />
          </div>
        ) : s.art === 'paper' ? (
          <div className="intro-papers">
            {(['lined', 'grid', 'music', 'aesthetic'] as PaperType[]).map((p, k) => (
              <div key={p} style={{ transform: `rotate(${(k - 1.5) * 7}deg) translateY(${Math.abs(k - 1.5) * 10}px)` }}>
                <PaperSwatch paper={{ type: p, background: { kind: 'none' } }} />
              </div>
            ))}
          </div>
        ) : (
          <Mascot size={230} mood={s.mood} float />
        )}
      </div>
      <div className="intro-card">
        <div className="intro-dots">
          {SLIDES.map((_, k) => (
            <span key={k} className={k === i ? 'on' : ''} />
          ))}
        </div>
        <h2>{t(s.title)}</h2>
        <p className="text-2">{t(s.text)}</p>
        <button className="btn btn-primary block" onClick={next} data-testid="intro-next">
          {i < SLIDES.length - 1 ? t('Next') : t("Let's go")} <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}

const AVATAR_COLORS = ['#FF9A3D', '#FF6B4A', '#B5E61D', '#4C7DF0', '#A99BFF', '#FF8FB1', '#5FD3A8', '#FFC93C'];
const LOVES: { id: PaperType; label: string; color: string }[] = [
  { id: 'lined', label: 'Lined notes', color: 'var(--k-blue)' },
  { id: 'grid', label: 'Grid & math', color: 'var(--k-mint)' },
  { id: 'dotted', label: 'Planning', color: 'var(--k-lavender)' },
  { id: 'plain', label: 'Sketching', color: 'var(--k-pink)' },
  { id: 'aesthetic', label: 'Journaling', color: 'var(--k-orange)' },
  { id: 'cream', label: 'Stories', color: 'var(--k-lime-deep)' },
];

export const WELCOME_HTML = `<h1>Welcome to KLAD ✨</h1><p>This is your first notebook. A few tips:</p><ul><li><p><strong>Type</strong> with the keyboard — use the toolbar for <em>styles</em>, <mark data-color="#FFF08A" style="background-color:#FFF08A">highlights</mark> and lists.</p></li><li><p>Tap the <strong>pen</strong> to draw with your finger. Try the highlighter and shapes!</p></li><li><p>Swipe or use the arrows to move between pages.</p></li><li><p>Everything saves automatically. ✓</p></li></ul><p></p><p>Have fun filling these pages!</p>`;

export function ProfileSetup() {
  const nav = useNavigate();
  const { profile, setProfile, setSettings } = useApp();
  const [name, setName] = useState(profile.name);
  const [color, setColor] = useState(profile.avatarColor);
  const [paper, setPaper] = useState<PaperType>('lined');
  const [busy, setBusy] = useState(false);
  const finish = async (account: boolean) => {
    if (busy) return;
    setBusy(true);
    await setProfile({ name: name.trim(), avatarColor: color });
    await setSettings({ onboarded: true, defaultPaper: paper });
    await createNotebook({ template: 'lined', title: t('My first notebook'), pageSize: useApp.getState().settings.defaultPageSize, paper: { type: paper, background: { kind: 'none' } }, firstPageHtml: WELCOME_HTML, cover: makeCover(1, { sticker: 'mascot', pattern: 'dots' }) });
    success();
    nav(account ? '/auth/signup?from=setup' : '/', { replace: true });
  };
  return (
    <div className="screen no-nav setup" data-testid="setup">
      <div className="center" style={{ marginTop: 12 }}>
        <Mascot size={150} mood="wink" float />
        <h1 className="page-title" style={{ marginTop: 8 }}>
          {t("Hi! I'm Pip")}
        </h1>
        <p className="text-2" style={{ fontSize: 17 }}>
          {t("What's your name?")}
        </p>
      </div>
      <input className="input setup-name" placeholder={t('Type your name')} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} data-testid="setup-name" />
      <div className="label" style={{ marginTop: 22, marginBottom: 10 }}>
        {t('Pick your color')}
      </div>
      <Swatches colors={AVATAR_COLORS} value={color} onChange={setColor} allowCustom={false} />
      <div className="label" style={{ marginTop: 22, marginBottom: 10 }}>
        {t('Pick what you love')}
      </div>
      <div className="love-grid">
        {LOVES.map((l) => (
          <button key={l.id} className={`love-tile ${paper === l.id ? 'on' : ''}`} style={{ background: l.color }} onClick={() => setPaper(l.id)}>
            <PaperSwatch paper={{ type: l.id, background: { kind: 'none' } }} />
            <span>{t(l.label)}</span>
            {paper === l.id && (
              <span className="love-check">
                <Check size={16} strokeWidth={3} />
              </span>
            )}
          </button>
        ))}
      </div>
      <button className="btn btn-coral block" style={{ marginTop: 28 }} onClick={() => finish(false)} disabled={busy} data-testid="setup-continue">
        {t('Start writing')}
      </button>
      <button className="btn btn-ghost block" style={{ marginTop: 8 }} onClick={() => finish(true)} disabled={busy}>
        {t('Create a local account (optional)')}
      </button>
    </div>
  );
}
