import { getConfig } from '../ak.js';
import { loadFragment } from '../../blocks/fragment/fragment.js';

// Header/footer from the current locale, then each `fallback` up the chain
// (e.g. /germany → /global/de → /global/en).
export default async function loadLocalizedFragment(path) {
  const { locale, locales } = getConfig();
  const prefixes = [locale.prefix];
  for (let { fallback } = locale; fallback; { fallback } = locales[fallback]) prefixes.push(fallback);
  for (const prefix of prefixes) {
    try {
      // eslint-disable-next-line no-await-in-loop
      return await loadFragment(`${prefix}${path}`);
    } catch { /* not authored at this level, try the next one */ }
  }
  throw Error(`Couldn't fetch ${path}`);
}
