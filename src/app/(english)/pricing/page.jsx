import PageContent from '../../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'pricing');

export default function PricingPage() {
  return <SiteFrame locale="en" page="pricing"><PageContent locale="en" page="pricing" /></SiteFrame>;
}
