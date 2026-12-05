import PageContent from '../components/page-content.jsx';
import SiteFrame, { getPageMetadata } from '../components/site-frame.jsx';

export const metadata = getPageMetadata('en', 'notfound');

export default function GlobalNotFound() {
  return (
    <html lang="en" dir="ltr">
      <head>
        <meta name="theme-color" content="#0b1530" />
        <link rel="stylesheet" href="/assets/site.css" />
      </head>
      <body>
        <SiteFrame locale="en" page="notfound">
          <PageContent locale="en" page="notfound" />
        </SiteFrame>
      </body>
    </html>
  );
}
