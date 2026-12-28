import assert from 'node:assert/strict';
import { pathForLocale, pageFromSegments } from '../src/i18n/routing.js';

const pages = ['home', 'pricing', 'docs', 'screenshots', 'donate'];
const locales = ['en', 'de', 'ar', 'fa', 'zh', 'ko', 'ja', 'es', 'ru', 'hi', 'ms', 'hy', 'tr', 'fr'];
for (const locale of locales) {
  for (const page of pages) {
    const path = pathForLocale(locale, page);
    const expectedPrefix = locale === 'en' ? '' : `/${locale}`;
    const expectedSuffix = page === 'home' ? '/' : `/${page}/`;
    assert.equal(path, `${expectedPrefix}${expectedSuffix}`, `${locale} ${page} route`);
  }
}
assert.equal(pathForLocale('fr', 'docs'), '/fr/docs/');
assert.equal(pathForLocale('ar', 'screenshots'), '/ar/screenshots/');
assert.equal(pathForLocale('en', 'home'), '/');
assert.equal(pageFromSegments([]), 'home');
for (const page of pages.slice(1)) assert.equal(pageFromSegments([page]), page);
assert.equal(pageFromSegments(['other']), null);
assert.equal(pageFromSegments(['docs', 'unknown']), null);
console.log('Locale routing checks passed for all 14 languages and five pages.');
