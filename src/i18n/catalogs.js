import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const localeDirectory = join(process.cwd(), 'locales');
const languageManifest = JSON.parse(readFileSync(join(localeDirectory, 'languages.json'), 'utf8'));
const languagesByCode = new Map(languageManifest.map((language) => [language.code, language]));
const catalogCache = new Map();

export const LANGUAGES = languageManifest;
export const LOCALE_CODES = languageManifest.map(({ code }) => code);

export function getLanguage(code) {
  return languagesByCode.get(code) ?? languagesByCode.get('en');
}

export function getCatalog(code) {
  const safeCode = languagesByCode.has(code) ? code : 'en';
  if (catalogCache.has(safeCode)) return catalogCache.get(safeCode);
  try {
    const catalog = JSON.parse(readFileSync(join(localeDirectory, `${safeCode}.json`), 'utf8'));
    catalogCache.set(safeCode, catalog);
    return catalog;
  } catch (error) {
    if (safeCode !== 'en') return getCatalog('en');
    throw error;
  }
}

export function getMessage(code, key, values = {}) {
  const english = getCatalog('en');
  const translated = getCatalog(code);
  const value = translated.messages?.[key] ?? english.messages?.[key] ?? key;
  return String(value).replace(/\{([A-Za-z0-9_]+)\}/g, (token, name) =>
    Object.hasOwn(values, name) ? String(values[name]) : token,
  );
}
