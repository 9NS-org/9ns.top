import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getMessage } from '../i18n/catalogs.js';

const templateDirectory = join(process.cwd(), 'content', 'templates');
const templateCache = new Map();

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTemplate(page) {
  if (!templateCache.has(page)) {
    templateCache.set(page, readFileSync(join(templateDirectory, `${page}.html`), 'utf8'));
  }
  return templateCache.get(page);
}

function localizeHref(value, locale) {
  if (locale === 'en' || !value.startsWith('/')) return value;
  if (/^\/(assets|screenshot|favicon\.ico)(\/|$)/i.test(value)) return value;
  if (value === '/') return `/${locale}/`;
  if (value.startsWith('/#')) return `/${locale}/${value.slice(1)}`;
  if (/^\/(pricing|docs|screenshots|donate)(\/|#|\?|$)/.test(value)) return `/${locale}${value}`;
  return value;
}

function localizeInternalLinks(html, locale) {
  return html.replace(/\b(href|src)=(['"])(.*?)\2/gi, (whole, attribute, quote, value) => {
    if (attribute.toLowerCase() !== 'href') return whole;
    return `${attribute}=${quote}${localizeHref(value, locale)}${quote}`;
  });
}

export function renderPageHtml(locale, page) {
  const template = getTemplate(page);
  const localized = template.replace(/\{\{([A-Za-z0-9_.-]+)\}\}/g, (_token, key) =>
    escapeHtml(getMessage(locale, key)),
  );
  return localizeInternalLinks(localized, locale);
}

export default function PageContent({ locale, page }) {
  return <div className={`page-content page-content-${page}`} dangerouslySetInnerHTML={{ __html: renderPageHtml(locale, page) }} />;
}
