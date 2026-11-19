const CDN = 'https://cdn.jsdelivr.net/npm/vanilla-cookieconsent@3.1.0/dist/cookieconsent';

export default async function initConsent() {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `${CDN}.css`;
  document.head.append(link);

  const CookieConsent = await import(`${CDN}.esm.js`);
  CookieConsent.run({
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {},
    },
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'We use cookies',
            description: 'We use cookies to run this site and, with your consent, to understand how it is used.',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            showPreferencesBtn: 'Manage preferences',
          },
          preferencesModal: {
            title: 'Cookie preferences',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            savePreferencesBtn: 'Save preferences',
            sections: [
              { title: 'Strictly necessary', description: 'Required for the site to work.', linkedCategory: 'necessary' },
              { title: 'Analytics', description: 'Help us measure and improve the site.', linkedCategory: 'analytics' },
            ],
          },
        },
      },
    },
  });
}
