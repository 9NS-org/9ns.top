'use client';

import { useEffect } from 'react';
import { pathForLocale } from '../i18n/routing.js';

const STORAGE_KEY = '9ns-locale';

export function LocalePreferenceRedirect({ locale, page, languages }) {
  useEffect(() => {
    if (locale !== 'en') return;
    try {
      const preferred = window.localStorage.getItem(STORAGE_KEY);
      if (!preferred || preferred === 'en' || !languages.some(({ code }) => code === preferred)) return;
      const target = pathForLocale(preferred, page);
      if (target === window.location.pathname) return;
      window.location.replace(`${target}${window.location.search}${window.location.hash}`);
    } catch {
      // Storage may be unavailable; the English page remains usable as the fallback.
    }
  }, [locale, page, languages]);

  return null;
}

export default function LocaleSelector({ locale, page, label, languages }) {
  function changeLanguage(event) {
    const selected = event.currentTarget.value;
    if (!languages.some(({ code }) => code === selected)) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, selected);
    } catch {
      // Continue navigation even when the browser blocks persistent storage.
    }
    const target = pathForLocale(selected, page);
    window.location.assign(`${target}${window.location.search}${window.location.hash}`);
  }

  return (
    <label className="language-select">
      <span className="visually-hidden">{label}</span>
      <select aria-label={label} value={locale} onChange={changeLanguage}>
        {languages.map(({ code, nativeName }) => <option key={code} value={code}>{nativeName}</option>)}
      </select>
    </label>
  );
}
