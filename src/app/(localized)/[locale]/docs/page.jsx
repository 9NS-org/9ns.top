import PageContent from '../../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../../components/site-frame.jsx';

export async function generateMetadata({ params }) {
  const { locale } = await params;
  return getPageMetadata(locale, 'docs');
}

export default async function LocalizedDocumentationPage({ params }) {
  const { locale } = await params;
  return <SiteFrame locale={locale} page="docs"><PageContent locale={locale} page="docs" /></SiteFrame>;
}
