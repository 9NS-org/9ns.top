import PageContent from '../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'docs');

export default function DocumentationPage() {
  return <SiteFrame locale="en" page="docs"><PageContent locale="en" page="docs" /></SiteFrame>;
}
