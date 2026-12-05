import PageContent from '../../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'notfound');

export default function EnglishNotFound() {
  return <SiteFrame locale="en" page="notfound"><PageContent locale="en" page="notfound" /></SiteFrame>;
}
