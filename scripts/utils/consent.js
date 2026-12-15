import ENV from './env.js';
import loadScript from './script.js';
import { getConfig } from '../ak.js';

// Mirrors sap.com's TrustArc wrapper: sap.com on SAP production hosts, saptest.com everywhere else.
const PREF_ORIGINS = ['https://consent-pref.trustarc.com', 'https://consent-pref.truste.com'];

const reload = () => setTimeout(() => window.location.reload(), 1000);

export default function loadTrustArc() {
  const { hostname, searchParams } = new URL(window.location.href);
  const params = new URLSearchParams({
    domain: /(^|\.)sap\.com$/.test(hostname) ? 'sap.com' : 'saptest.com',
    c: 'teconsent',
    gtm: 1,
    js: 'nj',
    noticeType: 'bb',
    pn: '1-0',
    cookieLink: 'https://www.sap.com/about/legal/privacy/cookies.html',
    privacypolicylink: 'https://www.sap.com/about/legal/privacy.html',
    text: true,
  });
  // Lets a demo show the EU opt-in banner from anywhere: ?consent-country=DE
  const country = ENV !== 'prod' && searchParams.get('consent-country');
  if (country) params.set('country', country.toUpperCase());

  const bar = document.createElement('div');
  bar.id = 'consent_blackbar';
  const prefs = document.createElement('div');
  prefs.id = 'teconsent';
  document.body.prepend(bar);
  document.body.append(prefs);

  document.addEventListener('click', (e) => {
    if (e.target.closest('#truste-consent-button')) reload();
    if (e.target.closest('a[href$="#cookie-preferences"]')) {
      e.preventDefault();
      prefs.querySelector('a')?.click();
    }
  });

  window.addEventListener('message', ({ origin, data }) => {
    if (!PREF_ORIGINS.includes(origin)) return;
    const msg = typeof data === 'string' && data.startsWith('{') ? JSON.parse(data) : data;
    if (msg?.message === 'submit_preferences') reload();
  });

  loadScript(`https://consent.trustarc.com/notice?${params}`).catch((ex) => getConfig().log(ex));
}
