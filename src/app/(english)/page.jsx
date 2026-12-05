import PageContent from '../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'home');

export default function HomePage() {
  return <SiteFrame locale="en" page="home"><PageContent locale="en" page="home" /></SiteFrame>;
}
