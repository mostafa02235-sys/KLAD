import { AR } from './ar';
import type { Lang } from '../types';

let lang: Lang = 'en';

export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
}

export const getLang = () => lang;

/** English strings are the keys; other languages fall back to English. */
export function t(key: string, vars?: Record<string, string | number>): string {
  let s = lang === 'ar' ? (AR[key] ?? key) : key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}

export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'ar', name: 'العربية' },
];
