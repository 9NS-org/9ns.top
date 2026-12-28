import PageContent from '../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'donate');

export default function DonatePage() {
  return <SiteFrame locale="en" page="donate"><PageContent locale="en" page="donate" /></SiteFrame>;
}
