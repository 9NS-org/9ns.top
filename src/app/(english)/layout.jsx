import RootDocument from '../../components/root-document.jsx';

export const metadata = {
  metadataBase: new URL('https://9ns.top'),
};

export default function EnglishLayout({ children }) {
  return <RootDocument locale="en" direction="ltr">{children}</RootDocument>;
}
