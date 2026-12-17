import { getMetadata } from '../../scripts/ak.js';
import loadLocalizedFragment from '../../scripts/utils/localized-chrome.js';

const FOOTER_PATH = '/fragments/nav/footer';

/**
 * loads and decorates the footer
 * @param {Element} el The footer element
 */
export default async function init(el) {
  const footerMeta = getMetadata('footer-source');
  const path = footerMeta || FOOTER_PATH;
  try {
    const fragment = await loadLocalizedFragment(path);
    fragment.classList.add('footer-content');

    const sections = [...fragment.querySelectorAll('.section')];

    const copyright = sections.pop();
    copyright.classList.add('section-copyright');

    const legal = sections.pop();
    legal.classList.add('section-legal');

    el.append(fragment);
  } catch (e) {
    throw Error(e);
  }
}
