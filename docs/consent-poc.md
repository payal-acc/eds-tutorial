# Consent banner POC: status and options

## Goal

Show a cookie consent banner on page load in our EDS site, and view it in Experience Workspace.

## Summary

- I integrated TrustArc by loading its notice script from `scripts/scripts.js`. The code is in place.
- It cannot show a banner yet, because TrustArc only serves its notice to domains it is configured for, and our `*.aem.page` and `*.aem.live` hostnames are not.
- SAP already runs TrustArc (sap.com and events.sap.com load the notice with `domain=sap.com`), so TrustArc is the target and no new account is needed.
- To demo the flow meanwhile, I built it with CookieConsent v3, an open-source library that needs no registration. This is a demo only, not a production option. It is ready to preview once the code is pushed.
- Ask: can SAP's TrustArc admin allow our test addresses (`*.aem.page`, `*.aem.live`) on the existing `sap.com` setup, or give us a staging domain?

## What I tried: TrustArc

### Approach

The banner is added from code rather than authored content, so it appears on every page, including Experience Workspace previews.

1. After `loadPage()` in `scripts/scripts.js`, a helper adds a `<div id="teconsent">` container.
2. The helper then loads the TrustArc notice script:
   `https://consent.trustarc.com/notice?domain=<registered-domain>&c=teconsent&js=nj&noticeType=bb&text=true`
3. TrustArc renders the banner and stores the consent choice. Text, categories and geo rules are configured in the TrustArc portal.

It runs after the page content loads, so it does not affect LCP. The existing CSP (`https:` scripts with `strict-dynamic`) and the Trusted Types default policy already allow the script, so no security changes are needed.

### What TrustArc needs

- SAP's existing TrustArc setup and consent notice. No new account is needed, and reusing it keeps the same texts, categories and legal sign-off as sap.com.
- Our preview and live hostnames allowed on that setup: `*.aem.page`, `*.aem.live`, branch hostnames and the custom domain. Alternatively, a staging domain from the same setup.
- The domain value from the admin set as `TRUSTARC_DOMAIN` in the code, most likely `sap.com`.

### Blockers

1. **Our hostnames are not allowed in TrustArc.** TrustArc does not serve the banner to domains it is not configured for, so nothing appears. This is the main blocker.
2. **Preview hostnames.** Experience Workspace previews run on `*.aem.page`. These hostnames have to be allowed on the existing setup, or TrustArc has to provide a staging domain.
3. **Banner content lives outside the repo.** Wording, categories and styling are set in the TrustArc portal, so someone with portal access has to configure them.

To unblock, we need to ask SAP's TrustArc admin (through Retesh) the following:

> Can you allow our test addresses (`*.aem.page`, `*.aem.live`) on the existing `sap.com` setup, or give us a staging domain from the same setup?

We also need the domain value to use in the code.

## Other options

### CookieConsent v3 (demo only, TrustArc is the target)

[`vanilla-cookieconsent`](https://github.com/orestbida/cookieconsent) is an MIT-licensed library with a banner, a preferences modal, consent categories and a consent cookie. It needs no account and no domain registration, and it works on `localhost` and `*.aem.page`, so it is a good way to show the flow in Experience Workspace while TrustArc is blocked.

It is wired into `scripts/utils/consent.js` with "Necessary" and "Analytics" categories, and called from `scripts/scripts.js`. It loads from the jsDelivr CDN.

Why it is not a production option:
- **A second banner.** Event pages would show their own banner, and choices would not carry over from sap.com.
- **No country rules.** SAP needs opt-in in the EU, UK and Switzerland, and notice with opt-out (including "Do not sell or share") in the US. TrustArc decides this per visitor.
- **No consent records.** Legal would have to approve a new text and category set.

### Other libraries and vendors (not pursued)

Klaro, Osano Cookie Consent (open source), OneTrust, Cookiebot, Termly and CookieYes were considered. None is needed because SAP already uses TrustArc.

## Comparison

| | TrustArc (target) | CookieConsent v3 (demo only) |
|---|---|---|
| New account needed | No, SAP's existing setup | No |
| Hostnames must be allowed | Yes | No |
| Banner managed in | TrustArc portal | Code (`consent.js`) |
| Consent storage and country rules | Vendor, shared with sap.com | Browser cookie, none |
| Works on `localhost` and previews | Only once allowed | Yes |
| Status | Code ready, blocked | Code ready, previewable after push |

## Recommendation

- **For the POC:** use CookieConsent v3 as a demo to show the flow in Experience Workspace now.
- **For production:** use TrustArc on SAP's existing setup. Only the `TRUSTARC_DOMAIN` value changes once the admin responds.

## Scope

The banner covers cookies and tags only. Marketing, partner and health consent on the registration form comes from SAP's consent service, with its own country rules.

## Next steps

1. Send the ask above to SAP's TrustArc admin.
2. Push the branch so Experience Workspace can preview `.aem.page` with the new code.
3. Confirm the demo banner in Experience Workspace and share a screenshot.
4. Connect the banner to the tags: Launch should wait for the visitor's choice, and the Adobe Web SDK should start as pending.
5. Add the "Cookie preferences" and "Do not share/sell my personal information" footer links, and check that the CSP allows TrustArc's frame and connect needs.
