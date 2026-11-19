import loadScript from './script.js';

// Replace with the domain registered in the TrustArc portal for this site.
const TRUSTARC_DOMAIN = 'example.com';

export default async function initTrustArc() {
  if (!document.getElementById('teconsent')) {
    const div = document.createElement('div');
    div.id = 'teconsent';
    document.body.append(div);
  }
  const params = new URLSearchParams({
    domain: TRUSTARC_DOMAIN,
    c: 'teconsent',
    js: 'nj',
    noticeType: 'bb',
    text: 'true',
  });
  await loadScript(`https://consent.trustarc.com/notice?${params}`);
}
