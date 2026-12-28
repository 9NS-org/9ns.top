import { getMessage, LANGUAGES } from '../i18n/catalogs.js';
import { pathForLocale } from '../i18n/routing.js';
import LocaleSelector, { LocalePreferenceRedirect } from './locale-selector.jsx';

const GITHUB_URL = 'https://github.com/9NS-org/9ns';
const RELEASES_URL = `${GITHUB_URL}/releases`;
const TELEGRAM_URL = 'https://t.me/dns9ns';

export default function SiteFrame({ locale, page, children }) {
  const text = (key) => getMessage(locale, key);
  const homePath = pathForLocale(locale, 'home');
  const structuredData = page === 'home' ? {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: '9NS',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Windows 10, Windows 11 and Linux',
    description: text('home.meta.description'),
    url: `https://9ns.top${homePath}`,
    downloadUrl: RELEASES_URL,
    sameAs: [GITHUB_URL],
    license: 'https://www.gnu.org/licenses/agpl-3.0.html',
    isAccessibleForFree: true,
  } : null;
  const shortPage = page === 'pricing' || page === 'donate' || page === 'notfound';
  const navItems = [
    { page: 'home', href: `${homePath}#features`, key: 'site.nav.features' },
    { page: 'pricing', href: pathForLocale(locale, 'pricing'), key: 'site.nav.pricing' },
    { page: 'docs', href: pathForLocale(locale, 'docs'), key: 'site.nav.documentation' },
  ];

  return (
    <div className={`site-page${shortPage ? ' short-page' : ''}`}>
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />}
      {page !== 'notfound' && <LocalePreferenceRedirect locale={locale} page={page} languages={LANGUAGES} />}
      <a className="skip-link" href="#main">{text('site.skip')}</a>
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href={homePath} aria-label={text('site.home')}>
            <img src="/assets/9ns-nodes.svg" alt="" width="44" height="44" />
            <span>9NS</span>
          </a>
          <nav className="site-nav" aria-label={text('site.nav.label')}>
            {navItems.map((item) => (
              <a key={item.page} href={item.href} aria-current={page === item.page && item.page !== 'home' ? 'page' : undefined}>
                {text(item.key)}
              </a>
            ))}
            <a href={GITHUB_URL}>{text('site.nav.github')}</a>
            <a className="button button-small" href={RELEASES_URL}>{text('site.nav.download')}</a>
            <LocaleSelector locale={locale} page={page} label={text('site.language')} languages={LANGUAGES} />
          </nav>
        </div>
      </header>
      {children}
      <footer className="site-footer" id="site-footer">
        <div className="container footer-shell">
          <div className="footer-main">
            <div className="footer-brand-block">
              <a className="brand footer-brand" href={homePath} aria-label={text('site.home')}>
                <img src="/assets/9ns-wordmark-light.svg" alt="" width="104" height="38" />
              </a>
              <p className="footer-tagline">{text('home.text.0001')}</p>
              <a className="button footer-cta" href={RELEASES_URL}>
                {text('site.nav.download')} <span aria-hidden="true">↗</span>
              </a>
            </div>
            <nav className="footer-nav-group" aria-label={text('site.footer.explore')}>
              <h2>{text('site.footer.explore')}</h2>
              <a href={`${homePath}#features`}>{text('site.nav.features')}</a>
              <a href={pathForLocale(locale, 'pricing')}>{text('site.nav.pricing')}</a>
              <a href={pathForLocale(locale, 'screenshots')}>{text('site.nav.screenshots')}</a>
              <a href={pathForLocale(locale, 'donate')}>{text('site.nav.donate')}</a>
            </nav>
            <nav className="footer-nav-group" aria-label={text('site.footer.resources')}>
              <h2>{text('site.footer.resources')}</h2>
              <a href={pathForLocale(locale, 'docs')}>{text('site.nav.documentation')}</a>
              <a href={GITHUB_URL}>{text('site.footer.source')}</a>
              <a href={RELEASES_URL}>{text('site.footer.releases')}</a>
              <a href={TELEGRAM_URL}>{text('site.footer.telegram')}</a>
            </nav>
          </div>
          <div className="footer-bottom">
            <p>{text('site.footer.openSource')} <a href="https://www.gnu.org/licenses/agpl-3.0.html">{text('site.footer.license')}</a>.</p>
            <span className="footer-bottom-mark">9NS</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function getPageMetadata(locale, page) {
  const title = getMessage(locale, `${page}.meta.title`);
  const description = getMessage(locale, `${page}.meta.description`);
  const metadata = {
    title,
    metadataBase: new URL('https://9ns.top'),
    icons: { icon: '/assets/9ns-nodes.svg', type: 'image/svg+xml' },
  };
  if (page === 'notfound') {
    metadata.robots = { index: false, follow: true };
    return metadata;
  }
  const canonical = `https://9ns.top${pathForLocale(locale, page)}`;
  metadata.alternates = {
    canonical,
    languages: Object.fromEntries([
      ...LANGUAGES.map(({ code }) => [code, `https://9ns.top${pathForLocale(code, page)}`]),
      ['x-default', `https://9ns.top${pathForLocale('en', page)}`],
    ]),
  };
  const image = {
    url: '/assets/dns-9ns.jpg',
    width: 1920,
    height: 446,
    type: 'image/jpeg',
    alt: getMessage(locale, 'home.attr.0001'),
  };
  metadata.openGraph = { title, url: canonical, siteName: '9NS', type: 'website', images: [image] };
  metadata.twitter = { card: 'summary_large_image', title, images: [image] };
  if (description && description !== `${page}.meta.description`) {
    metadata.description = description;
    metadata.openGraph.description = description;
    metadata.twitter.description = description;
  }
  return metadata;
}
