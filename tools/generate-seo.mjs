import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const languages = JSON.parse(await readFile(resolve(root, 'locales/languages.json'), 'utf8'));
const pages = ['home', 'pricing', 'docs', 'screenshots', 'donate'];
const origin = 'https://9ns.top';

function route(locale, page) {
  const prefix = locale === 'en' ? '' : `/${locale}`;
  const suffix = page === 'home' ? '' : `/${page}`;
  return `${origin}${prefix}${suffix}/`;
}

function escapeXml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

const urls = languages.flatMap(({ code }) => pages.map((page) => route(code, page)));
const englishCode = languages.find(({ code }) => code === 'en')?.code ?? 'en';
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...languages.flatMap(({ code }) => pages.map((page) => {
    const alternates = languages.map(({ code: alternateCode }) =>
      `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternateCode)}" href="${escapeXml(route(alternateCode, page))}" />`,
    );
    alternates.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(route(englishCode, page))}" />`);
    return [
      '  <url>',
      `    <loc>${escapeXml(route(code, page))}</loc>`,
      ...alternates,
      '  </url>',
    ].join('\n');
  })),
  '</urlset>',
  '',
].join('\n');
const robots = `Sitemap: ${origin}/sitemap.xml\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n\nUser-agent: *\nAllow: /\n`;

await mkdir(resolve(root, 'public'), { recursive: true });
await Promise.all([
  writeFile(resolve(root, 'public/sitemap.xml'), xml),
  writeFile(resolve(root, 'public/robots.txt'), robots),
]);
console.log(`Generated sitemap with ${urls.length} localized routes and reciprocal hreflang alternates.`);
