import PageContent from '../../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../../components/site-frame.jsx';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return getPageMetadata(locale, 'donate');
}

export default async function LocalizedDonatePage({ params }) {
  const { locale } = await params;
  return <SiteFrame locale={locale} page="donate"><PageContent locale={locale} page="donate" /></SiteFrame>;
}
