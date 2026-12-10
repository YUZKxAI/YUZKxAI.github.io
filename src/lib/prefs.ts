import { useEffect, useState } from 'react';

export type Lang = 'zh' | 'en';
export type Theme = 'dark' | 'light';

export interface Prefs {
  lang: Lang;
  theme: Theme;
}

const PREFS_EVENT = 'yuzk:prefs';

export function getLang(): Lang {
  if (typeof document === 'undefined') return 'zh';
  return document.documentElement.getAttribute('data-lang') === 'en' ? 'en' : 'zh';
}

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function emitPrefs() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<Prefs>(PREFS_EVENT, {
      detail: { lang: getLang(), theme: getTheme() },
    })
  );
}

export function setTheme(next: Theme, persist = true) {
  if (typeof document === 'undefined') return;
  const resolved: Theme = next === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', resolved);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', resolved === 'light' ? '#FFFFFF' : '#09090B');
  }
  if (persist) {
    try {
      window.localStorage.setItem('yuzk_theme', resolved);
    } catch {
      // ignore storage failure
    }
  }
  emitPrefs();
}

export function setLang(next: Lang, persist = true) {
  if (typeof document === 'undefined') return;
  const resolved: Lang = next === 'en' ? 'en' : 'zh';
  document.documentElement.setAttribute('data-lang', resolved);
  document.documentElement.lang = resolved === 'en' ? 'en' : 'zh-CN';
  const titleZh = document.documentElement.dataset.titleZh;
  const titleEn = document.documentElement.dataset.titleEn;
  if (titleZh && titleEn) {
    document.title = resolved === 'en' ? titleEn : titleZh;
  }
  if (persist) {
    try {
      window.localStorage.setItem('yuzk_lang', resolved);
    } catch {
      // ignore storage failure
    }
  }
  emitPrefs();
}

export function toggleTheme() {
  setTheme(getTheme() === 'light' ? 'dark' : 'light', true);
}

export function toggleLang() {
  setLang(getLang() === 'zh' ? 'en' : 'zh', true);
}

export function usePrefs(): Prefs {
  const [prefs, setPrefs] = useState<Prefs>(() => ({
    lang: getLang(),
    theme: getTheme(),
  }));

  useEffect(() => {
    setPrefs({ lang: getLang(), theme: getTheme() });
    const handler = (event: Event) => {
      const custom = event as CustomEvent<Prefs>;
      if (custom.detail) {
        setPrefs(custom.detail);
      } else {
        setPrefs({ lang: getLang(), theme: getTheme() });
      }
    };
    window.addEventListener(PREFS_EVENT, handler);
    return () => window.removeEventListener(PREFS_EVENT, handler);
  }, []);

  return prefs;
}
