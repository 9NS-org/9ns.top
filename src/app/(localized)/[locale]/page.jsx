import PageContent from '../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../components/site-frame.jsx';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return getPageMetadata(locale, 'home');
}

export default async function LocalizedHomePage({ params }) {
  const { locale } = await params;
  return <SiteFrame locale={locale} page="home"><PageContent locale={locale} page="home" /></SiteFrame>;
}
