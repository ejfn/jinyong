import { storageGet, storageSet } from '../core/state.ts';
import { EN } from './en.ts';
import { ZH_HANT } from './zh-hant.ts';

/**
 * Lightweight zero-dependency i18n.
 * Source-of-truth strings in code/data are Simplified Chinese keys; the UI displays Traditional Chinese (zh-Hant) or English (en).
 * Saves keep canonical dictionary keys so switching languages never breaks compatibility.
 */
export type Lang = 'zh-Hant' | 'en';

export const LANGS: readonly { id: Lang; label: string }[] = [
  { id: 'zh-Hant', label: '中文' },
  { id: 'en', label: 'English' },
];

export const DEFAULT_LANG: Lang = 'zh-Hant';
const STORAGE_KEY = 'jinyong.lang';
const HTML_LANG: Record<Lang, string> = { 'zh-Hant': 'zh-Hant-TW', en: 'en' };

const TABLES: Record<Lang, Readonly<Record<string, string>>> = {
  'zh-Hant': ZH_HANT,
  en: EN,
};

export type TParams = Record<string, string | number>;

let current: Lang = DEFAULT_LANG;
const listeners = new Set<(lang: Lang) => void>();

function isLang(v: string | null): v is Lang {
  return v === 'zh-Hant' || v === 'en';
}

function applyHtmlLang(): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = HTML_LANG[current];
    document.documentElement.dataset.lang = current;
  }
}

/** Load persisted preference (default: 繁體中文), falling back unsupported values (e.g. legacy zh-Hans) to DEFAULT_LANG. Safe to call in Node tests. */
export function initLang(): Lang {
  const saved = storageGet(STORAGE_KEY);
  if (isLang(saved)) {
    current = saved;
  } else {
    current = DEFAULT_LANG;
    if (saved !== null) storageSet(STORAGE_KEY, DEFAULT_LANG);
  }
  applyHtmlLang();
  return current;
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang, persist = true): void {
  if (lang === current) return;
  current = lang;
  if (persist) storageSet(STORAGE_KEY, lang);
  applyHtmlLang();
  for (const cb of listeners) cb(lang);
}

export function onLangChange(cb: (lang: Lang) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function fill(text: string, params?: TParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
}

/** Translate a source string. `{name}` placeholders are filled from params. */
export function t(src: string, params?: TParams): string {
  return fill(TABLES[current][src] ?? src, params);
}

/** Translate with an explicit language (used by tests and tooling). */
export function tIn(lang: Lang, src: string, params?: TParams): string {
  return fill(TABLES[lang][src] ?? src, params);
}

/** Whether a source string has a dictionary entry for the language. */
export function hasTranslation(lang: Lang, src: string): boolean {
  const table = TABLES[lang];
  return table !== undefined && src in table;
}

/** Apply `data-i18n` (text), `data-i18n-html`, `data-i18n-title`, `data-i18n-aria-label`, and `data-i18n-placeholder` in static HTML. */
export function translateDom(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const src = el.dataset.i18nSrc ?? (el.dataset.i18nSrc = el.dataset.i18n || el.textContent || '');
    el.textContent = t(src);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const src = el.dataset.i18nHtmlSrc ?? (el.dataset.i18nHtmlSrc = el.dataset.i18nHtml || el.innerHTML || '');
    el.innerHTML = t(src);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-title]').forEach((el) => {
    const src = el.dataset.i18nTitleSrc ?? (el.dataset.i18nTitleSrc = el.dataset.i18nTitle || '');
    el.title = t(src);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
    const src = el.dataset.i18nAriaLabelSrc ?? (el.dataset.i18nAriaLabelSrc = el.dataset.i18nAriaLabel || '');
    el.setAttribute('aria-label', t(src));
  });
  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const src = el.dataset.i18nPlaceholderSrc ?? (el.dataset.i18nPlaceholderSrc = el.dataset.i18nPlaceholder || '');
    el.placeholder = t(src);
  });
}
