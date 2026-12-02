import { getLang, t } from '../i18n';

export function timeAgo(ts: number): string {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 45) return t('just now');
  const m = Math.round(s / 60);
  if (m < 60) return t('{n} min ago', { n: m });
  const h = Math.round(m / 60);
  if (h < 24) return t('{n} h ago', { n: h });
  const d = Math.round(h / 24);
  if (d === 1) return t('yesterday');
  if (d < 7) return t('{n} days ago', { n: d });
  return new Date(ts).toLocaleDateString(getLang() === 'ar' ? 'ar' : undefined, { month: 'short', day: 'numeric', year: d > 300 ? 'numeric' : undefined });
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return t('Good night');
  if (h < 12) return t('Good morning');
  if (h < 18) return t('Good afternoon');
  return t('Good evening');
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export function todayHeading(): string {
  return new Date().toLocaleDateString(getLang() === 'ar' ? 'ar' : undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
