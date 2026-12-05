import PageContent from '../../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../../components/site-frame.jsx';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return getPageMetadata(locale, 'pricing');
}

export default async function LocalizedPricingPage({ params }) {
  const { locale } = await params;
  return <SiteFrame locale={locale} page="pricing"><PageContent locale={locale} page="pricing" /></SiteFrame>;
}
