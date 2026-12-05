import PageContent from '../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'screenshots');

export default function ScreenshotsPage() {
  return <SiteFrame locale="en" page="screenshots"><PageContent locale="en" page="screenshots" /></SiteFrame>;
}
