const pageNames = new Set(['home', 'pricing', 'docs', 'screenshots', 'donate']);

export function pathForLocale(locale, page = 'home') {
  const safeLocale = locale || 'en';
  const prefix = safeLocale === 'en' ? '' : `/${safeLocale}`;
  const suffix = page === 'home' ? '' : `/${pageNames.has(page) ? page : 'home'}`;
  return `${prefix}${suffix}/`;
}

export function pageFromSegments(segments = []) {
  if (!segments.length) return 'home';
  if (segments.length === 1 && pageNames.has(segments[0])) return segments[0];
  return null;
}
