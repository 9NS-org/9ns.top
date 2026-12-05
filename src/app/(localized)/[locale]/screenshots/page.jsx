import PageContent from '../../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../../components/site-frame.jsx';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return getPageMetadata(locale, 'screenshots');
}

export default async function LocalizedScreenshotsPage({ params }) {
  const { locale } = await params;
  return <SiteFrame locale={locale} page="screenshots"><PageContent locale={locale} page="screenshots" /></SiteFrame>;
}
