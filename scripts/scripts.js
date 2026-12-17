import { loadArea, setConfig } from './ak.js';

// Satisfies require-trusted-types-for; runs before loadPage reaches any sink.
if (window.trustedTypes?.createPolicy) {
  window.trustedTypes.createPolicy('default', {
    createHTML: (input) => input,
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

const hostnames = ['authorkit.dev', 'eds-tutorial--payal-acc.aem.page', 'eds-tutorial--payal-acc.aem.live'];

// Language masters under /global, country editions at the root (DA Translate, /.da/translate).
// `fallback` is where the header and footer come from when an edition has none.
const locales = {
  '': { lang: 'en' },
  '/de': { lang: 'de' },
  '/es': { lang: 'es' },
  '/fr': { lang: 'fr' },
  '/hi': { lang: 'hi' },
  '/ja': { lang: 'ja' },
  '/zh': { lang: 'zh' },
  '/global/en': { lang: 'en' },
  '/global/de': { lang: 'de', fallback: '/global/en' },
  '/global/fr': { lang: 'fr', fallback: '/global/en' },
  '/global/ja': { lang: 'ja', fallback: '/global/en' },
  '/global/ar': { lang: 'ar', dir: 'rtl', fallback: '/global/en' },
  '/germany': { lang: 'de', fallback: '/global/de' },
  '/france': { lang: 'fr', fallback: '/global/fr' },
  '/japan': { lang: 'ja', fallback: '/global/ja' },
  '/mena': { lang: 'en', fallback: '/global/en' },
  '/mena/ar': { lang: 'ar', dir: 'rtl', fallback: '/global/ar' },
};

const linkBlocks = [
  { fragment: '/fragments/' },
  { schedule: '/schedules/' },
  { youtube: 'https://www.youtube' },
];

// Blocks with self-managed styles
const components = ['fragment', 'schedule'];

// Fragment links authored on the English master load the current locale's copy,
// so /germany pages keep Germany's own regional fragments.
const MASTER = '/global/en';
const unmasterFragmentLinks = (area) => {
  area.querySelectorAll(`a[href*="${MASTER}/fragments/"]`).forEach((a) => {
    const url = new URL(a.href);
    const own = url.origin === window.location.origin
      || hostnames.some((host) => url.hostname.endsWith(host));
    if (!own || !url.pathname.startsWith(`${MASTER}/`)) return;
    a.href = `${url.pathname.slice(MASTER.length)}${url.search}${url.hash}`;
  });
};

// How to decorate an area before loading it
const decorateArea = ({ area = document }) => {
  unmasterFragmentLinks(area);
  const eagerLoad = (parent, selector) => {
    const img = parent.querySelector(selector);
    if (!img) return;
    img.removeAttribute('loading');
    img.fetchPriority = 'high';
  };

  eagerLoad(area, 'img');
};

export async function loadPage() {
  setConfig({ hostnames, locales, linkBlocks, components, decorateArea });
  await loadArea();
}
await loadPage();

(function da() {
  const { searchParams } = new URL(window.location.href);
  const hasPreview = searchParams.has('dapreview');
  if (hasPreview) import('../tools/da/da.js').then((mod) => mod.default(loadPage));
  const hasQE = searchParams.has('quick-edit');
  if (hasQE) import('../tools/quick-edit/quick-edit.js').then((mod) => mod.default());
}());
