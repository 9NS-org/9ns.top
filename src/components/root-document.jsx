export default function RootDocument({ locale, direction, children }) {
  return (
    <html lang={locale} dir={direction}>
      <head>
        <meta name="theme-color" content="#0b1530" />
        <link rel="stylesheet" href="/assets/site.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
