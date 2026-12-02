import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Mascot } from '../components/Brand';
import { useApp, toast } from '../store/app';
import { hashPassword, newSalt, verifyPassword } from '../lib/crypto';
import { t } from '../i18n';
import { success } from '../lib/native';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function Auth() {
  const { mode = 'login' } = useParams();
  const [params] = useSearchParams();
  const from = params.get('from');
  const nav = useNavigate();
  const { profile, setProfile, settings } = useApp();
  const signup = mode === 'signup';
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email ?? '');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const done = () => {
    success();
    if (!settings.onboarded) nav('/setup', { replace: true });
    else nav(from === 'settings' ? '/settings' : '/', { replace: true });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (signup && !name.trim()) return setErr(t('Please enter your name.'));
    if (!EMAIL.test(email.trim())) return setErr(t('Please enter a valid email.'));
    if (pw.length < 6) return setErr(t('Password must be at least 6 characters.'));
    setBusy(true);
    try {
      if (signup) {
        if (profile.passwordHash && profile.email && profile.email !== email.trim().toLowerCase()) {
          setErr(t('An account already exists on this device. Log in, or sign out from Settings first.'));
          return;
        }
        const salt = newSalt();
        const passwordHash = await hashPassword(pw, salt);
        await setProfile({ name: name.trim(), email: email.trim().toLowerCase(), salt, passwordHash, signedIn: true });
        toast(t('Account created'), 'success');
        done();
      } else {
        if (!profile.passwordHash || !profile.salt || profile.email !== email.trim().toLowerCase()) {
          setErr(t('No account with this email on this device.'));
          return;
        }
        if (!(await verifyPassword(pw, profile.salt, profile.passwordHash))) {
          setErr(t('Wrong password. Try again.'));
          return;
        }
        await setProfile({ signedIn: true });
        toast(t('Welcome back!'), 'success');
        done();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth" data-testid="auth">
      <div className="auth-top">
        <button className="icon-btn auth-back" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="auth-face">
          <Mascot size={190} mood={signup ? 'happy' : 'wink'} cover={['#D4F55E', '#A6DB1C']} back="#8FB3FF" ribbon="#FF6B4A" shadow={false} />
        </div>
      </div>
      <form className="auth-card" onSubmit={submit}>
        <h1>{signup ? t('Ready to write?') : t('Welcome back!')}</h1>
        {signup && <input className="input auth-input" placeholder={t('Your name')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />}
        <input className="input auth-input" placeholder={t('Email')} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" />
        <div className="pw-wrap">
          <input className="input auth-input" placeholder={t('Password')} type={show ? 'text' : 'password'} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={signup ? 'new-password' : 'current-password'} />
          <button type="button" className="pw-eye" onClick={() => setShow(!show)} aria-label={show ? t('Hide password') : t('Show password')}>
            {show ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
        {err && (
          <div className="auth-err" role="alert">
            {err}
          </div>
        )}
        <button className="btn btn-primary block" type="submit" disabled={busy}>
          {signup ? t("Let's KLAD!") : t('Log in')}
        </button>
        <div className="auth-note">
          <ShieldCheck size={16} /> {t('Your account is stored only on this device. No cloud, no tracking.')}
        </div>
        <div className="auth-switch">
          {signup ? (
            <>
              {t('Already have an account?')} <Link to={`/auth/login${from ? `?from=${from}` : ''}`}>{t('Log in')}</Link>
            </>
          ) : (
            <>
              {t('New here?')} <Link to={`/auth/signup${from ? `?from=${from}` : ''}`}>{t('Create account')}</Link>
            </>
          )}
        </div>
        {!settings.onboarded && (
          <button type="button" className="btn btn-ghost block" onClick={() => nav('/setup')}>
            {t('Skip for now')}
          </button>
        )}
      </form>
    </div>
  );
}

/** Shown on launch when App Lock is on. */
export function LockScreen() {
  const { profile, setUnlocked } = useApp();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState(false);
  return (
    <div className="lock" data-testid="lock">
      <Mascot size={140} mood="sleepy" float />
      <h2>{t('KLAD is locked')}</h2>
      <p className="text-2">{t('Enter your password to open your notebooks.')}</p>
      <form
        className="col"
        style={{ width: 'min(320px, 100%)' }}
        onSubmit={async (e) => {
          e.preventDefault();
          if (profile.salt && profile.passwordHash && (await verifyPassword(pw, profile.salt, profile.passwordHash))) {
            setUnlocked(true);
          } else {
            setErr(true);
            setPw('');
          }
        }}
      >
        <input className="input" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} placeholder={t('Password')} />
        {err && <div className="auth-err">{t('Wrong password. Try again.')}</div>}
        <button className="btn btn-primary block">{t('Unlock')}</button>
      </form>
    </div>
  );
}
