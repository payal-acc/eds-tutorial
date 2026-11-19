# Consent banner POC: status and options

## Goal

Show a cookie consent banner on page load in our EDS site, and view it in Experience Workspace.

## Summary

- I integrated TrustArc by loading its notice script from `scripts/scripts.js`. The code is in place in the branch "trustArc-demo".
- It cannot show a banner yet, because TrustArc only serves its notice to domains registered in the TrustArc portal, and we don't have one for this site.
- As a fallback I built the same flow with CookieConsent v3, an open-source library that needs no registration. I have pushed the code here in branch "cookieConsent-demo" but it is yet to be verified.
- Decision needed: get a TrustArc domain, or proceed with an open-source option.

## What I tried: TrustArc

### Approach

The banner is added from code rather than authored content, so it appears on every page, including Experience Workspace previews.

1. After `loadPage()` in `scripts/scripts.js`, a helper adds a `<div id="teconsent">` container.
2. The helper then loads the TrustArc notice script:
   `https://consent.trustarc.com/notice?domain=<registered-domain>&c=teconsent&js=nj&noticeType=bb&text=true`
3. TrustArc renders the banner and stores the consent choice. Text, categories and geo rules are configured in the TrustArc portal.

It runs after the page content loads, so it does not affect LCP. The existing CSP (`https:` scripts with `strict-dynamic`) and the Trusted Types default policy already allow the script, so no security changes are needed.

### What TrustArc needs

- A TrustArc account with a configured consent notice (banner type, text, categories).
- The site domain registered in the portal.
- Every preview and live hostname added to that configuration: `*.aem.page`, `*.aem.live`, branch hostnames and the custom domain.
- The registered domain set as `TRUSTARC_DOMAIN` in the code.

### Blockers

1. **No registered domain.** TrustArc does not serve the banner to unregistered domains, so nothing appears. This is the main blocker.
2. **Preview hostnames.** Experience Workspace previews run on `*.aem.page`. These hostnames have to be allowed in TrustArc, or TrustArc has to provide a test or staging domain.
3. **Banner content lives outside the repo.** Wording, categories and styling are set in the TrustArc portal, so someone with portal access has to configure them.

To unblock, we need to ask whoever owns the TrustArc account to:
- register the domain,
- add the `*.aem.page` and `*.aem.live` hostnames, or provide a test domain, and
- share the domain value to use in the code.

## Other options

### CookieConsent v3 (built as the POC fallback)

[`vanilla-cookieconsent`](https://github.com/orestbida/cookieconsent) is an MIT-licensed library with a banner, a preferences modal, consent categories and a consent cookie. It needs no account and no domain registration, and it works on `localhost` and `*.aem.page`.

It is wired into `scripts/utils/consent.js` with "Necessary" and "Analytics" categories, and called from `scripts/scripts.js`. For the POC it loads from the jsDelivr CDN. For production we would vendor the files into `deps/`.

Trade-offs:
- It has no built-in geo rules, consent logging or vendor management.
- We would own the logic that gates analytics and marketing scripts on consent.
- Legal and compliance review of the wording and categories is ours.

## Comparison

| | TrustArc | CookieConsent v3 |
|---|---|---|
| Account or domain needed | Yes | No |
| Banner managed in | TrustArc portal | Code (`consent.js`) |
| Consent storage and compliance | Vendor | Browser cookie, logic is ours |
| Works on `localhost` and previews | Only if registered | Yes |
| Status | Code ready, blocked | Code ready, previewable after push |

## Recommendation

- **For the POC:** use CookieConsent v3 to demonstrate the flow in Experience Workspace now.
- **For production:** if TrustArc is the required CMP, request the domain registration in parallel. Only the domain value in the helper changes. If TrustArc is not mandated, CookieConsent or a SaaS CMP are both viable, depending on compliance needs.

## Next steps

1. Push the branch so Experience Workspace can preview `.aem.page` with the new code.
2. Confirm the banner in Experience Workspace and share a screenshot.
3. Decide whether to pursue TrustArc domain registration or stay with an open-source option.
