import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Lightbulb } from 'lucide-react';
import { Mascot } from '../components/Brand';
import { CoverArt } from '../components/CoverArt';
import { PaperLayers, PaperSwatch } from '../components/Paper';
import { BACKGROUNDS, BG_CATEGORIES, type BgCategory } from '../design/backgrounds';
import { PAPERS } from '../design/papers';
import { BOOK_THEMES, TEMPLATES, WRITING_PROMPTS, fontCss, makeCover, BOOK_THEME_MAP } from '../design/library';
import { t } from '../i18n';
import { tap } from '../lib/native';

export function Discover() {
  const nav = useNavigate();
  const [cat, setCat] = useState<BgCategory>('pastel');
  const go = (q: string) => {
    tap();
    nav(`/create?${q}`);
  };
  return (
    <div className="screen discover" data-testid="discover">
      <div className="topbar">
        <h1 className="title page-title">{t('Discover')}</h1>
      </div>

      <div className="discover-hero">
        <div>
          <div className="hero-kicker">{t('Inspiration')}</div>
          <h2>{t('Templates, papers & themes to start something new')}</h2>
        </div>
        <Mascot size={110} mood="love" float />
      </div>

      <button className="studio-hero" style={{ marginTop: 16 }} onClick={() => nav('/studio')} data-testid="discover-studio">
        <span className="grow">
          <span className="hero-kicker">KLAD STUDIO</span>
          <span className="qc-title" style={{ display: 'block' }}>
            {t('Make your own stickers')}
          </span>
        </span>
        <Mascot size={80} mood="wink" />
      </button>

      <section className="section">
        <div className="section-head">
          <h2>{t('Templates')}</h2>
        </div>
        <div className="h-scroll">
          {TEMPLATES.map((tp) => (
            <button key={tp.id} className="disc-template" onClick={() => go(`template=${tp.id}`)}>
              <CoverArt cover={tp.kind === 'book' ? makeCover(0, BOOK_THEME_MAP[tp.theme!].cover) : makeCover(tp.coverIndex, { sticker: tp.sticker, pattern: tp.pattern })} title={t(tp.name)} kind={tp.kind} width={112} />
              <div className="bold small" style={{ marginTop: 8 }}>
                {t(tp.name)}
              </div>
              <div className="xs muted">{t(tp.blurb)}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{t('Book themes')}</h2>
        </div>
        <div className="theme-list">
          {BOOK_THEMES.map((th) => (
            <button key={th.id} className="theme-row" onClick={() => nav('/create-book')}>
              <CoverArt cover={makeCover(0, th.cover)} title={t(th.name)} kind="book" width={70} />
              <div className="grow" style={{ minWidth: 0 }}>
                <div className="bold" style={{ fontFamily: fontCss(th.headingFont), fontSize: 18 }}>
                  {t(th.name)}
                </div>
                <div className="small muted">{t(th.blurb)}</div>
                <div className="theme-sample" style={{ fontFamily: fontCss(th.font) }}>
                  {th.ornament} {t('Once upon a time…')}
                </div>
              </div>
              <ChevronRight size={20} className="muted" />
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{t('Paper library')}</h2>
          <span className="xs muted">{t('{n} papers', { n: PAPERS.length })}</span>
        </div>
        <div className="h-scroll paper-scroll">
          {PAPERS.map((p) => (
            <PaperSwatch key={p.id} paper={{ type: p.id, background: { kind: 'none' } }} label={t(p.name)} onClick={() => go(`template=blank&paper=${p.id}`)} />
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{t('Backgrounds')}</h2>
        </div>
        <div className="chips scroll" style={{ marginBottom: 12 }}>
          {BG_CATEGORIES.map((c) => (
            <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
              {t(c.name)}
            </button>
          ))}
        </div>
        <div className="bg-grid big">
          {BACKGROUNDS.filter((b) => b.category === cat).map((b) => (
            <button key={b.id} className="bg-tile" onClick={() => go(`template=blank&paper=${b.dark ? 'plain' : 'lined'}&bg=${b.id}`)}>
              <span className="bg-tile-inner">
                <span style={{ position: 'absolute', inset: 0, width: 300, height: 400, transform: 'scale(.34)', transformOrigin: '0 0' }}>
                  <PaperLayers paper={{ type: b.dark ? 'plain' : 'lined', background: { kind: 'preset', value: b.id } }} w={300} h={400} />
                </span>
              </span>
              <span className="bg-name">{t(b.name)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>{t('Writing prompts')}</h2>
        </div>
        <div className="prompt-list">
          {WRITING_PROMPTS.map((p, i) => (
            <button key={p} className="prompt-card" style={{ background: ['var(--k-coral-soft)', 'var(--k-lime-soft)', 'var(--k-blue-soft)', 'var(--k-lavender-soft)', 'var(--k-pink-soft)', 'var(--k-mint-soft)'][i % 6] }} onClick={() => go(`template=journal&prompt=${encodeURIComponent(t(p))}`)}>
              <Lightbulb size={20} />
              <span className="bold">{t(p)}</span>
              <ChevronRight size={18} className="muted" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
