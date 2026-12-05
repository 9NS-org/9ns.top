import RootDocument from '../../../components/root-document.jsx';
import { getLanguage, LOCALE_CODES } from '../../../i18n/catalogs.js';

export const metadata = {
  metadataBase: new URL('https://9ns.top'),
};

export function generateStaticParams() {
  return LOCALE_CODES.filter((code) => code !== 'en').map((locale) => ({ locale }));
}

export const dynamicParams = false;

export default async function LocalizedLayout({ children, params }) {
  const { locale } = await params;
  const language = getLanguage(locale);
  return <RootDocument locale={language.code} direction={language.direction}>{children}</RootDocument>;
}
