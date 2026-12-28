import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCatalog, getLanguage, getMessage, LANGUAGES } from '../src/i18n/catalogs.js';
import { pathForLocale } from '../src/i18n/routing.js';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = join(root, 'out');
const pages = ['home', 'pricing', 'docs', 'screenshots', 'donate'];
const english = JSON.parse(await readFile(join(root, 'locales/en.json'), 'utf8'));
const expectedCodes = ['en', 'de', 'ar', 'fa', 'zh', 'ko', 'ja', 'es', 'ru', 'hi', 'ms', 'hy', 'tr', 'fr'];
assert.deepEqual(LANGUAGES.map(({ code }) => code), expectedCodes, 'Supported locale codes and order');
assert.equal(getLanguage('ar').direction, 'rtl');
assert.equal(getLanguage('fa').direction, 'rtl');
assert.equal(getLanguage('de').direction, 'ltr');
assert.equal(getMessage('xx', 'home.text.0001'), english.messages['home.text.0001'], 'Unknown locale falls back to English');

function placeholders(value) {
  return [...String(value).matchAll(/\{([A-Za-z0-9_]+)\}/g)].map((match) => match[1]).sort();
}

function parseAttributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((match) => [match[1].toLowerCase(), match[2]]));
}

function decodeHtml(value) {
  return value
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');
}

function findMeta(html, key, value) {
  for (const tag of html.match(/<meta\b[^>]*>/g) ?? []) {
    const attributes = parseAttributes(tag);
    if (attributes[key] === value) return decodeHtml(attributes.content ?? '');
  }
  return null;
}

function findLink(html, relation, attribute, value) {
  for (const tag of html.match(/<link\b[^>]*>/g) ?? []) {
    const attributes = parseAttributes(tag);
    if (attributes.rel === relation && attributes[attribute] === value) return attributes;
  }
  return null;
}

for (const { code, direction } of LANGUAGES) {
  const catalog = JSON.parse(await readFile(join(root, `locales/${code}.json`), 'utf8'));
  assert.equal(catalog.code, code, `${code} catalog code`);
  assert.equal(catalog.direction, direction, `${code} direction`);
  assert.deepEqual(Object.keys(catalog.messages).sort(), Object.keys(english.messages).sort(), `${code} message keys`);
  assert.deepEqual(catalog.fixedMessages, english.fixedMessages, `${code} fixed message key list`);
  for (const key of ['home.text.0055', 'docs.text.0019', 'docs.text.0329', 'docs.fixed.0027', 'docs.fixed.0033', 'docs.fixed.0163', 'docs.fixed.0164']) {
    assert.match(catalog.messages[key], /1\.5\.7/, `${code} ${key} shows the current version`);
  }
  assert.equal(catalog.messages['docs.fixed.0165'], '9ns-1.5.7-1.x86_64.rpm');
  assert.match(catalog.messages['docs.text.0089'], /Customize/);
  assert.match(catalog.messages['home.text.0056'], /SSH.*CSV/);
  for (const key of english.fixedMessages) {
    assert.equal(catalog.messages[key], english.messages[key], `${code} invariant value ${key}`);
  }
  for (const [key, source] of Object.entries(english.messages)) {
    assert.deepEqual(placeholders(catalog.messages[key]), placeholders(source), `${code} placeholders for ${key}`);
    assert.ok(!catalog.messages[key].includes('{{'), `${code} unresolved template marker in ${key}`);
  }
}

assert.match(english.messages['home.text.0056'], /Personal DNS Servers.*DNS Checker/, 'release note names both sidebar tools');
assert.match(english.messages['docs.text.0151'], /three destinations/, 'docs says three navigation destinations');
assert.equal(english.messages['docs.fixed.0063'], 'Ctrl+6', 'docs uses Ctrl+6 as the last tab shortcut');
assert.match(english.messages['docs.text.0164'], /General, DNS, Proxies and Windows Service tabs/, 'docs describes Settings tabs');
assert.match(english.messages['docs.text.0166'], /searchable/, 'docs describes the searchable Log');
assert.match(english.messages['docs.text.0168'], /Export/, 'docs documents Query Inspector export');
assert.match(english.messages['docs.text.0224'], /quick guide/, 'docs documents the routing quick guide');
assert.match(english.messages['docs.text.0227'], /Select all/, 'docs documents pool member selection');
assert.match(english.messages['docs.text.0256'], /Markdown, CSV, or TXT/, 'docs documents resolver list import');
assert.match(english.messages['docs.text.0262'], /footer/, 'docs documents forward-proxy status');
assert.match(english.messages['docs.text.0392'], /1\.5\.4/, 'release notes mention 1.5.4');
  assert.match(english.messages['docs.text.0330'], /1\.4/, 'release notes keep the 1.4 entry');
  assert.match(english.messages['docs.text.0360'], /Linux Service Mode/, 'docs document the Linux service');
  assert.match(english.messages['docs.text.0375'], /payload size/, 'docs document per-upstream EDNS options');
assert.match(english.messages['docs.text.0336'], /1\.2\.3/, 'release notes mention 1.2.3');
assert.match(english.messages['docs.interpret'], /PTR/, 'DNS Checker explains reverse lookups');

function allFiles(directory) {
  return readdir(directory, { withFileTypes: true }).then(async (entries) => {
    const paths = await Promise.all(entries.map(async (entry) => {
      const absolute = join(directory, entry.name);
      return entry.isDirectory() ? allFiles(absolute) : [absolute];
    }));
    return paths.flat();
  });
}

const generatedFiles = await allFiles(out);
const relativeOutputs = new Set(generatedFiles.map((path) => relative(out, path).replaceAll('\\', '/')));
function outputPath(locale, page) {
  const route = pathForLocale(locale, page).replace(/^\//, '');
  return join(out, route, 'index.html');
}

for (const { code, direction } of LANGUAGES) {
  for (const page of pages) {
    const path = outputPath(code, page);
    await stat(path);
    const html = await readFile(path, 'utf8');
    const catalog = getCatalog(code);
    const title = catalog.messages[`${page}.meta.title`];
    const description = catalog.messages[`${page}.meta.description`];
    const canonical = `https://9ns.top${pathForLocale(code, page)}`;

    assert.match(html, new RegExp(`<html[^>]*\\blang="${code}"`), `${code} ${page} html lang`);
    assert.match(html, new RegExp(`<html[^>]*\\bdir="${direction}"`), `${code} ${page} html direction`);
    const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
    assert.ok(header, `${code} ${page} renders the site header`);
    assert.ok(!header.includes(`href="${pathForLocale(code, 'screenshots')}"`), `${code} ${page} header omits Screenshots`);
    if (['home', 'docs', 'screenshots'].includes(page)) {
      for (const id of ['personal-dns-servers', 'dns-checker']) {
        const path = page === 'docs' ? '' : pathForLocale(code, 'docs');
        assert.ok(html.includes(`href="${path}#${id}"`), `${code} ${page} links to ${id}`);
        if (page === 'docs') {
          assert.ok(html.includes(`id="${id}"`), `${code} missing guide ${id}`);
          assert.equal(html.split(`href="#${id}"`).length - 1, 2, `${code} both navigation menus link to ${id}`);
        }
      }
    }
    if (page === 'docs') {
      for (const key of ['docs.verifyKey', 'docs.tunnel', 'docs.records', 'docs.manifest']) {
        assert.ok(decodeHtml(html).includes(catalog.messages[key]), `${code} renders ${key}`);
      }
      const pageContent = html.slice(html.indexOf('</header>'), html.indexOf('<footer'));
      const screenshotsLink = `href="${pathForLocale(code, 'screenshots')}"`;
      assert.equal(pageContent.split(screenshotsLink).length - 1, 2, `${code} Docs exposes Screenshots in desktop and mobile navigation`);
    }
    assert.match(html, /<select\b[^>]*aria-label=/, `${code} ${page} language selector accessible name`);
    const options = [...html.matchAll(/<option\b[^>]*\bvalue="([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(options, expectedCodes, `${code} ${page} selector options`);
    assert.ok(!html.includes('{{'), `${code} ${page} contains unresolved template marker`);
    const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
    assert.ok(footer, `${code} ${page} renders the shared footer`);
    assert.ok(!html.includes('github.com/amini8/9ns'), `${code} ${page} uses the canonical 9NS-org repository`);
    assert.ok(footer.includes('href="https://t.me/dns9ns"'), `${code} ${page} links to the Telegram channel`);
    assert.match(footer, /class="[^"]*\bfooter-shell\b/, `${code} ${page} uses the modern footer shell`);
    const footerBrand = footer.match(/<a\b[^>]*class="[^"]*\bfooter-brand\b[^>]*>([\s\S]*?)<\/a>/)?.[1];
    assert.ok(footerBrand, `${code} ${page} renders a footer brand mark`);
    assert.match(footerBrand, /src="\/assets\/9ns-wordmark-light\.svg"/, `${code} ${page} uses the dedicated footer wordmark`);
    assert.doesNotMatch(footerBrand, /9ns-nodes\.svg|<span/, `${code} ${page} avoids the illustration and duplicate wordmark`);
    for (const key of ['home.text.0001', 'site.footer.explore', 'site.footer.resources', 'site.footer.telegram', 'site.footer.openSource', 'site.footer.license']) {
      assert.ok(footer.includes(catalog.messages[key]), `${code} ${page} renders localized footer ${key}`);
    }
    for (const linkedPage of ['pricing', 'docs', 'screenshots', 'donate']) {
      assert.ok(footer.includes(`href="${pathForLocale(code, linkedPage)}"`), `${code} ${page} footer links to localized ${linkedPage}`);
    }
    const titleTag = html.match(/<title>([\s\S]*?)<\/title>/);
    assert.ok(titleTag, `${code} ${page} has a title element`);
    assert.equal(decodeHtml(titleTag[1]), title, `${code} ${page} localized title`);
    assert.equal(findMeta(html, 'name', 'description'), description, `${code} ${page} localized meta description`);
    assert.equal(findLink(html, 'canonical', 'href', canonical)?.href, canonical, `${code} ${page} canonical URL`);

    const alternates = html.match(/<link\b[^>]*\brel="alternate"[^>]*>/g) ?? [];
    const alternateAttrs = alternates.map(parseAttributes);
    assert.equal(alternateAttrs.length, LANGUAGES.length + 1, `${code} ${page} has all hreflang alternates plus x-default`);
    for (const { code: alternateCode } of LANGUAGES) {
      const expectedUrl = `https://9ns.top${pathForLocale(alternateCode, page)}`;
      assert.ok(alternateAttrs.some((item) => item.hreflang === alternateCode && item.href === expectedUrl), `${code} ${page} hreflang ${alternateCode}`);
    }
    assert.ok(alternateAttrs.some((item) => item.hreflang === 'x-default' && item.href === `https://9ns.top${pathForLocale('en', page)}`), `${code} ${page} x-default alternate`);

    assert.equal(findMeta(html, 'property', 'og:title'), title, `${code} ${page} Open Graph title`);
    assert.equal(findMeta(html, 'property', 'og:description'), description, `${code} ${page} Open Graph description`);
    assert.equal(findMeta(html, 'property', 'og:url'), canonical, `${code} ${page} Open Graph URL`);
    assert.equal(findMeta(html, 'property', 'og:type'), 'website', `${code} ${page} Open Graph type`);
    assert.equal(findMeta(html, 'property', 'og:site_name'), '9NS', `${code} ${page} Open Graph site name`);
    assert.equal(findMeta(html, 'property', 'og:image'), 'https://9ns.top/assets/dns-9ns.jpg', `${code} ${page} Open Graph image`);
    assert.equal(findMeta(html, 'property', 'og:image:width'), '1920', `${code} ${page} social image width`);
    assert.equal(findMeta(html, 'property', 'og:image:height'), '446', `${code} ${page} social image height`);
    assert.equal(findMeta(html, 'property', 'og:image:alt'), catalog.messages['home.attr.0001'], `${code} ${page} localized social image alt`);
    assert.equal(findMeta(html, 'name', 'twitter:card'), 'summary_large_image', `${code} ${page} Twitter card type`);
    assert.equal(findMeta(html, 'name', 'twitter:title'), title, `${code} ${page} Twitter title`);
    assert.equal(findMeta(html, 'name', 'twitter:description'), description, `${code} ${page} Twitter description`);
    assert.equal(findMeta(html, 'name', 'twitter:image'), 'https://9ns.top/assets/dns-9ns.jpg', `${code} ${page} Twitter image`);
    assert.equal(findMeta(html, 'name', 'twitter:image:alt'), catalog.messages['home.attr.0001'], `${code} ${page} localized Twitter image alt`);

    if (page === 'pricing') {
      assert.match(html, /class="[^"]*\bpricing-page\b/, `${code} pricing page uses the playful layout`);
      assert.match(html, /aria-labelledby="pricing-offer-title"/, `${code} pricing offer has an accessible heading`);
      for (const key of ['pricing.text.0001', 'pricing.text.0013', 'pricing.text.0015', 'pricing.text.0019']) {
        assert.ok(html.includes(catalog.messages[key]), `${code} pricing renders localized ${key}`);
      }
      assert.ok(html.includes('href="https://github.com/9NS-org/9ns/releases"'), `${code} pricing links to verified releases`);
      assert.match(html, /aria-labelledby="pricing-support-title"/, `${code} pricing support strip has an accessible heading`);
      assert.ok(html.includes(`href="${pathForLocale(code, 'donate')}"`), `${code} pricing links to the localized donate page`);
      for (const key of ['pricing.text.0020', 'pricing.text.0021', 'pricing.text.0022', 'pricing.text.0023']) {
        assert.ok(decodeHtml(html).includes(catalog.messages[key]), `${code} pricing renders localized ${key}`);
      }
    }

    if (page === 'home') {
      const imageTag = (html.match(/<img\b[^>]*src="\/assets\/dns-9ns\.jpg"[^>]*>/) ?? [])[0];
      assert.ok(imageTag, `${code} homepage promo image is present`);
      const imageAttributes = parseAttributes(imageTag);
      assert.equal(imageAttributes.width, '1920', `${code} homepage promo image width matches source`);
      assert.equal(imageAttributes.height, '446', `${code} homepage promo image height matches source`);
      assert.equal(decodeHtml(imageAttributes.alt ?? ''), catalog.messages['home.attr.0001'], `${code} homepage promo image alt matches locale`);
      const jsonLdMatch = html.match(/<script\b(?=[^>]*\btype="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/);
      assert.ok(jsonLdMatch, `${code} homepage includes JSON-LD`);
      const jsonLd = JSON.parse(jsonLdMatch[1]);
      assert.equal(jsonLd['@context'], 'https://schema.org', `${code} JSON-LD context`);
      assert.equal(jsonLd['@type'], 'SoftwareApplication', `${code} JSON-LD type`);
      assert.equal(jsonLd.name, '9NS', `${code} JSON-LD name`);
      assert.equal(jsonLd.applicationCategory, 'UtilitiesApplication', `${code} JSON-LD application category`);
      assert.equal(jsonLd.operatingSystem, 'Windows 10, Windows 11 and Linux', `${code} JSON-LD operating system`);
      assert.equal(jsonLd.description, description, `${code} JSON-LD localized description`);
      assert.equal(jsonLd.url, canonical, `${code} JSON-LD localized URL`);
      assert.equal(jsonLd.downloadUrl, 'https://github.com/9NS-org/9ns/releases', `${code} JSON-LD verified download URL`);
      assert.deepEqual(jsonLd.sameAs, ['https://github.com/9NS-org/9ns'], `${code} JSON-LD official source repository`);
      assert.equal(jsonLd.license, 'https://www.gnu.org/licenses/agpl-3.0.html', `${code} JSON-LD license`);
      assert.equal(jsonLd.isAccessibleForFree, true, `${code} JSON-LD free access`);
      assert.ok(!('offers' in jsonLd) && !('aggregateRating' in jsonLd) && !('review' in jsonLd), `${code} JSON-LD does not invent offers or ratings`);
      // Homepage structure: hero -> banner -> features -> proof -> windows -> release -> closing.
      const sectionOrder = ['hero', 'product-preview', 'features-title', 'proof-title', 'windows-title', 'release-note', 'closing-title'];
      const sectionPositions = sectionOrder.map((marker) => html.indexOf(marker));
      assert.ok(sectionPositions.every((position) => position >= 0), `${code} homepage renders every section marker`);
      assert.deepEqual(sectionPositions, [...sectionPositions].sort((a, b) => a - b), `${code} homepage sections render in hero/proof/features/windows/release order`);
      assert.match(html, /<figure class="proof-figure">/, `${code} homepage proof section uses figure elements`);
      assert.ok(html.includes(`href="${pathForLocale(code, 'screenshots')}"`), `${code} homepage links to localized screenshots page`);
      for (const key of ['home.text.0057', 'home.text.0058', 'home.text.0059', 'home.text.0060', 'home.text.0062', 'home.attr.0002']) {
        assert.ok(decodeHtml(html).includes(catalog.messages[key]), `${code} homepage renders localized ${key}`);
      }
      for (const asset of ['main.png']) {
        const proofImage = (html.match(new RegExp(`<img\\b[^>]*src="/screenshot/${asset}"[^>]*>`)) ?? [])[0];
        assert.ok(proofImage, `${code} homepage proof image ${asset} is present`);
        const proofAttrs = parseAttributes(proofImage);
        assert.equal(proofAttrs.loading, 'lazy', `${code} homepage proof image ${asset} loads lazily`);
        assert.equal(proofAttrs.decoding, 'async', `${code} homepage proof image ${asset} decodes async`);
      }
      const closingSection = html.match(/<section\b[^>]*class="[^"]*\bclosing-section\b[^"]*"[^>]*>[\s\S]*?<\/section>/)?.[0];
      assert.ok(closingSection, `${code} homepage renders the closing section`);
      assert.ok(closingSection.includes('href="https://sourceforge.net/p/dns-client-proxy-9ns/"'), `${code} homepage closing section links to SourceForge`);
      assert.ok(closingSection.includes('src="https://sourceforge.net/sflogo.php?type=17&amp;group_id=4182495"'), `${code} homepage closing section shows the SourceForge badge`);
      assert.ok(closingSection.includes('href="https://twelve.tools"'), `${code} homepage closing section links to Twelve Tools`);
      assert.ok(closingSection.includes('src="https://twelve.tools/badge0-white.svg"'), `${code} homepage closing section shows the Twelve Tools badge`);
      assert.ok(closingSection.includes('href="https://findtop.tools/projects/9ns?utm_source=badge"'), `${code} homepage closing section links to Find Top Tools`);
      assert.ok(closingSection.includes('src="https://findtop.tools/findtoptools/images/badges/featured-on-light.svg"'), `${code} homepage closing section shows the Find Top Tools badge`);
    } else {
      assert.ok(!html.includes('application/ld+json'), `${code} ${page} does not receive mismatched homepage SoftwareApplication schema`);
    }

    if (page === 'donate') {
      assert.match(html, /class="[^"]*\bdonate-page\b/, `${code} donate page uses the donate layout`);
      assert.match(html, /aria-labelledby="donate-title"/, `${code} donate card has an accessible heading`);
      for (const key of ['donate.text.0001', 'donate.text.0002', 'donate.text.0003', 'donate.text.0004', 'donate.text.0005', 'donate.text.0006', 'donate.text.0007', 'donate.text.0008']) {
        assert.ok(decodeHtml(html).includes(catalog.messages[key]), `${code} donate renders localized ${key}`);
      }
      const address = catalog.messages['donate.fixed.0001'];
      assert.equal(address, 'bc1qe0fg8qsc6n7ffke22qz38727e0nxnersq0en2u', `${code} donate keeps the canonical BTC address`);
      assert.ok(html.includes(`<code class="donate-address">${address}</code>`), `${code} donate page renders the BTC address as selectable text`);
      assert.ok(!html.includes(`href="${address}"`), `${code} donate page does not link the BTC address`);
      const qrTag = (html.match(/<img\b[^>]*src="\/assets\/btc-qr\.svg"[^>]*>/) ?? [])[0];
      assert.ok(qrTag, `${code} donate page shows the BTC QR code`);
      assert.equal(parseAttributes(qrTag).alt, catalog.messages['donate.attr.0001'], `${code} donate QR code alt text is localized`);
      assert.equal(parseAttributes(qrTag).width, '160', `${code} donate QR code has a fixed width`);
    }

    if (page === 'screenshots') {
      const shown = ['main.png', 'First%20Start%20Wizard.png', 'Create%20DNS%20Server.png', 'Add%20DNS%20Server.png', 'Personal%20DNS%20Servers.png', 'DNS%20Checker.png', 'Pools.png', 'Add%20DNS%20Server%20Pool.png', 'Rules.png', 'Add%20Routing%20Rule.png', 'Public%20DNS%20Resolvers%20%26%20Anonymized%20Relays%20Browser.png', 'DNS%20Query%20Inspector.png', 'System%20Log.png', 'Setting-General.png', 'Setting%20-%20DNS%20Server.png'];
      assert.equal(html.match(/<figure class="screenshot-card">/g)?.length, shown.length, `${code} screenshots page renders one card per screenshot`);
      for (const asset of shown) {
        assert.ok(html.includes(`src="/screenshot/${asset}"`), `${code} screenshots page shows ${asset}`);
      }
      for (const asset of ['Query%20Log.png', 'Setting-DNS.png', 'Setting-Proxies.png', 'Setting-Windows%20Service.png', 'rules.png', 'servers%26pools.png', 'setting.png', 'logs.png', 'Add%20DNS%20Server.jpg', 'Add%20DNS%20Server%20Poll.jpg', 'DNS%20Query%20Inspector%20HEX.png', 'Public%20Resolver%20and%20Realy.jpg']) {
        assert.ok(!html.includes(asset), `${code} screenshots page drops the retired ${asset}`);
      }
      const cardCount = html.split('class="screenshot-image-link"').length - 1;
      assert.equal(cardCount, shown.length, `${code} screenshots page links every card to its full-size image`);
    }

    if (code !== 'en') {
      assert.ok(html.includes(`href="/${code}/docs/`), `${code} links to localized docs`);
      assert.ok(html.includes(`href="/${code}/#features"`), `${code} links to localized homepage sections`);
    }
  }
}

for (const page of ['home', 'pricing', 'docs', 'screenshots', 'donate']) {
  const template = await readFile(join(root, `content/templates/${page}.html`), 'utf8');
  const rawText = template.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '').replace(/\{\{[A-Za-z0-9_.-]+\}\}/g, '').replace(/\s/g, '');
  assert.equal(rawText, '', `${page} template must keep all visible copy in catalogs`);
}
for (const asset of ['9ns-nodes.svg', '9ns-wordmark-light.svg', 'batman.gif', 'dns-9ns.jpg', 'site.css', 'btc-qr.svg']) {
  assert.ok(relativeOutputs.has(`assets/${asset}`), `Exported asset ${asset}`);
}
for (const file of ['sitemap.xml', 'robots.txt', '404.html']) assert.ok(relativeOutputs.has(file), `Exported ${file}`);

const sitemap = await readFile(join(out, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/, 'Sitemap declares XHTML namespace');
const sitemapEntries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => match[1]);
assert.equal(sitemapEntries.length, LANGUAGES.length * pages.length, 'Sitemap lists every locale/page route');
const expectedSitemapUrls = new Set(LANGUAGES.flatMap(({ code }) => pages.map((page) => `https://9ns.top${pathForLocale(code, page)}`)));
const sitemapUrls = new Set();
for (const entry of sitemapEntries) {
  const location = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
  assert.ok(location, 'Each sitemap entry has a location');
  assert.ok(expectedSitemapUrls.has(location), `Sitemap URL is a known localized route: ${location}`);
  assert.ok(!sitemapUrls.has(location), `Sitemap URL is unique: ${location}`);
  sitemapUrls.add(location);
  const pathname = new URL(location).pathname;
  const page = pages.find((candidate) => LANGUAGES.some(({ code }) => pathForLocale(code, candidate) === pathname));
  assert.ok(page, `Sitemap entry maps to a known page: ${location}`);
  const entryLinks = [...entry.matchAll(/<xhtml:link\b[^>]*\/?\s*>/g)].map((match) => parseAttributes(match[0]));
  assert.equal(entryLinks.length, LANGUAGES.length + 1, `${location} has every XHTML language alternate and x-default`);
  for (const { code } of LANGUAGES) {
    const expectedUrl = `https://9ns.top${pathForLocale(code, page)}`;
    assert.ok(entryLinks.some((link) => link.hreflang === code && link.href === expectedUrl), `${location} sitemap alternate ${code}`);
  }
  assert.ok(entryLinks.some((link) => link.hreflang === 'x-default' && link.href === `https://9ns.top${pathForLocale('en', page)}`), `${location} sitemap x-default`);
}
assert.deepEqual(sitemapUrls, expectedSitemapUrls, 'Sitemap route set matches the exported localized routes');

const robots = await readFile(join(out, 'robots.txt'), 'utf8');
assert.match(robots, /^Sitemap: https:\/\/9ns\.top\/sitemap\.xml$/m, 'Robots points to the canonical sitemap');
assert.match(robots, /^User-agent: OAI-SearchBot\nAllow: \/$/m, 'Robots permits OpenAI search crawling');
assert.match(robots, /^User-agent: Claude-SearchBot\nAllow: \/$/m, 'Robots permits Anthropic search crawling');
assert.match(robots, /^User-agent: \*\nAllow: \/$/m, 'Robots allows public pages for all other crawlers');
const css = await readFile(join(out, 'assets/site.css'), 'utf8');
assert.match(css, /border-inline-end/);
assert.match(css, /\.language-select/);
assert.match(css, /direction: ltr; unicode-bidi: isolate/);
assert.match(css, /\.proof-grid/, 'Homepage proof grid styles ship in built CSS');
assert.match(css, /\.release-note/, 'Homepage release strip styles ship in built CSS');
void css;
const notFound = await readFile(join(out, '404.html'), 'utf8');
assert.match(notFound, /noindex/i);
assert.ok(getCatalog('xx').messages['home.text.0001'], 'Invalid locale catalog lookup falls back to English');

console.log(`Next.js SEO/export checks passed: ${LANGUAGES.length} catalogs, ${LANGUAGES.length * pages.length} routes, localized metadata and social cards, JSON-LD, reciprocal sitemap hreflang, robots, fallback, and RTL.`);
