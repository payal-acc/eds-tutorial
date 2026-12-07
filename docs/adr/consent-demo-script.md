Here's the consent management demo script, in the same format and voice as your colleague's UDEX script. Everything in it is based on what we built and checked together. Copy it into a Word document; the tables paste in as Word tables.

---

# Consent Management – POC 1 demo script
SAP events on AEM Edge Delivery Services, Document Authoring (DA) and Author Kit.
Repo payal-acc/eds-tutorial,
branch POC-consent-management,
scope: requirement 9, POC 1 (marketing consent and event T&Cs).

## What is in this document
| Part | What it covers | Use it for |
|---|---|---|
| 1. Demo script | The 15-minute walkthrough: tabs to open, what to show, what to say | Giving the demo |
| 2. How consent flows | Diagrams of how consent works today on events.sap.com, in our POC, and what changes inside SAP | Questions about where the consent wording comes from and where the records go |

# Part 1 – Demo script
Roughly 15 minutes. The idea is to show the client that our registration form follows the sap.com consent model, that event owners can't change the consent wording, and that every registration produces a clear consent record.

## The flow
| # | Part | What I want them to take away |
|---|---|---|
| 1 | Opening | We heard what they asked for: follow the sap.com consent model |
| 2 | How SAP does it today | We studied the Houston form: SAP's consent service, country rules, one shared form |
| 3 | Our approach | Same consent names, wording, versions and country rules, managed in DA |
| 4 | Consent in the repo | One block, two files, no Form.io and no extra libraries |
| 5 | Content in DA | Authors manage fields and event settings; consent wording lives in one central sheet |
| 6 | Country rules | The marketing consent changes by country, exactly like sap.com |
| 7 | Event T&C | A required checkbox with a versioned T&C document per event |
| 8 | The consent record | What gets saved for each registration |
| 9 | Proof in the browser | Everything comes from our own site, and the form looks like SAP's |
| 10 | Findings and what's next | What we learned, POC 2, and what we need from them |
| 11 | Wrap-up | What works today and the questions for the client |

How consent gets from SAP to the record (this is the story behind parts 3 to 8):

```
SAP consent service          We copy it once            DA authors set up             Visitor's browser
/api/gdpr                ──► /events/consents       ──► the event's form sheet   ──► registration block builds
(wording, versions)          sheet: consents +          + registration page          the form and applies the
(step 3)                     countries tabs (step 5)    (step 5)                     country rule (steps 6–7)
                                                                                           │
                                                                                           ▼
            (later) SAP forms service / CRM  ◄──  consent record: name, version, yes/no,
            (Part 2)                               channels, language, time (step 8)
```

## Before I start
Open these tabs and load each one once, so nothing is slow during the demo:
1. Our registration page – https://main--eds-tutorial--payal-acc.aem.page/events/demo-2026/registration
2. SAP's Houston registration page – https://events.sap.com/us-2026-sap-connect-days-data-it-houston/en_us/registration.html
3. Our consents sheet (data view) – https://main--eds-tutorial--payal-acc.aem.page/events/consents.json
4. Our event form sheet (data view) – https://main--eds-tutorial--payal-acc.aem.page/events/demo-2026/registration-form.json
5. Our DA folder – https://da.live/#/payal-acc/eds-tutorial/events
6. GitHub repo, branch POC-consent-management – https://github.com/payal-acc/eds-tutorial/tree/POC-consent-management/blocks/registration
7. SAP's consent service (public, read-only) – https://forms.services.sap.com/api/gdpr/en_us?name=SapComGeneralMarketing

Also:
- **Test data:** use made-up details only, such as "Test User" and test@example.com.
- **SAP's form:** on tab 2, don't click Submit. It's SAP's live form. The cookie banner may cover the form; close it or scroll.
- **Developer tools:** try F12 on tab 1 once beforehand. I'll need the Network and Elements tabs in part 9.
- **Phone size:** know how to switch (device toolbar in the developer tools, or a narrow window).
- Zoom at 100%.

## 1. Opening (1 min)
"The ask was to follow the sap.com model for marketing consent and event terms and conditions, rather than inventing our own. So we first looked at exactly how SAP does it today, then rebuilt the first part, marketing consent and event T&C, on Edge Delivery with DA."

## 2. How SAP does it today (2 min) – tabs 2 and 7
On SAP's Houston page (tab 2), things to show:
- The form is SAP's shared Form.io form. Every events.sap.com registration we checked uses the same one, `vep/vep-event-registration-form`.
- The consent wording isn't on the page. It comes from SAP's consent service (tab 7), with a name, a type and a version date. For marketing, that's `SapComGeneralMarketing`, version 2026-09-28.
- The marketing consent changes by country. The US shows only a privacy notice; Germany shows Email and Phone checkboxes.
- The AEM page only passes per-event settings to SAP's form, such as which consents to show. It never stores consent itself.

"So the rule is simple: consent wording and versions come from one central place, never from the page author. We kept that rule."

## 3. Our approach (1 min)
| What | sap.com today | Our POC |
|---|---|---|
| Consent names | `SapComGeneralMarketing`, `communicationChannels` | The same names |
| Wording and version | SAP's consent service | SAP's exact wording and version, kept in one central DA sheet |
| Country rules | In SAP's form | In the same central sheet (none / one checkbox / Email and Phone) |
| Event T&C | Only on SAP NOW (RainFocus, being retired) | A required checkbox with a link and version per event |
| The form | Form.io | A simple Edge Delivery block, with no Form.io account and nothing to expire |

"Authors build the form in DA sheets. The consent part is built by our code from the central sheet, so an event owner can't change the legal wording."

## 4. Consent in the repo (2 min) – tab 6
- `blocks/registration/registration.js` – the whole form. "It reads the event settings from the page, loads two sheets, builds the fields, applies the country rule, checks the required fields and builds the consent record."
- `blocks/registration/registration.css` – the look. "The colours, sizes, floating labels, checkboxes and error messages are taken from SAP's registration form."
- "Nothing else changed in the site. There's no Form.io and no third-party library, and the code passes the repository's lint checks."

## 5. Content in DA (2 min) – tabs 5, 3 and 4
In DA (tab 5), what an author sees:
- **`/events/consents`, shared by all events.** Tab `consents` holds the wording, version and links for each consent and language; we have English and German. Tab `countries` holds the rule per country: `none`, `checkbox` or `channels`, with `*` as the default.
  "This sheet plays the role of SAP's consent service. Only the privacy team would edit it."
- **`/events/demo-2026/registration-form`, one per event.** Tab `fields` has each question, its type, whether it's required and when to show it. Tab `options` has the dropdown and checkbox choices.
  "An event owner can add or remove questions here without a developer."
- **The page `/events/demo-2026/registration`.** A `registration` table with six rows: the two sheet links, the event ID, the T&C link and version, and the review note.

Then show tabs 3 and 4: "This is what the page actually reads, the same sheets published as data."

## 6. Country rules (2 min) – tab 1
On our page, scroll to Country and change it three times:
| Country | What appears | Matches sap.com |
|---|---|---|
| United States | Privacy notice only, no checkbox | ✓ |
| United Kingdom | One unticked checkbox: "By checking this box, I agree…" | ✓ |
| Germany | "By checking the respective channels below…" with **Email** and **Phone** checkboxes | ✓ |

"Same names, same wording, same version as sap.com. The rule switches the moment the country changes. Every box starts unticked."

## 7. Event T&C (1 min) – tab 1
- Point at "I agree to the event Terms and Conditions *". The link opens the event's T&C document.
- Click Register without ticking it, and show the required-field message.

"Each event links its own T&C document and version in the page settings. The version is saved with every registration. In the POC the link is a placeholder until SAP legal gives us the real document."

## 8. The consent record (2 min) – tab 1
1. Fill the form with test data, pick Germany, tick the T&C and **Email** only, and click Register.
2. The page shows the record that would be saved. Point out:
   - `EventTerms`: version `2027-01`, value `true`.
   - `SapComGeneralMarketing`: version `2026-09-28…`, rule `channels`, value `true`, channels `["email"]`, plus the exact wording the visitor saw and the document and privacy links.
   - The event ID, language, country and time.

"This is everything you need to prove later what someone agreed to, which version, on which channel and when. We record 'no' as well as 'yes', which SAP's form doesn't do today. In the POC nothing is sent anywhere; the next step is to send this record to SAP's forms service or CRM."

## 9. Proof in the browser (1 min) – tab 1 with developer tools, and tab 2
- **Network tab:** filter on `json` and reload. Only `consents.json` and `registration-form.json` load, both from our own site. Nothing comes from Form.io or SAP's servers.
- **Elements tab:** select the marketing area. `data-rule="channels"` shows the rule the code applied.
- **Look and feel:** put tab 2 next to tab 1. The floating labels, field borders, checkboxes, error messages and blue button match SAP's form.
- **Phone size:** the form drops to one column.

## 10. Findings and what's next (1 min)
What we learned while building it:
- **SAP's consent service only answers events.sap.com.** Our site can't read the wording live, so the POC uses a copy in DA. To read it live, SAP has to allow our site addresses (`*.aem.page`, `*.aem.live` and the event domain).
- **SAP's health consent is ticked by default, with no visible checkbox,** on every events.sap.com form that shows it. That's for POC 2 and SAP privacy.
- **Houston's "all sponsoring partners" checkbox isn't SAP's partner consent.** It's an extra question added by the page, so it's saved as a normal answer, not as a consent.
- **The SAP 72 font** only loads on SAP's sites, so the form falls back to Arial for now (linked to requirement 2, UDEX).

POC 2: partner consent with the sponsor list, and health consent. This matters because the form already asks accessibility and dietary questions.

## 11. Wrap-up (1 min)
"So, what works today: the registration form runs on Edge Delivery and is authored in DA, marketing consent follows SAP's names, wording, versions and country rules, every event has a required, versioned T&C, and each registration produces a complete consent record. To take the next step we need a few answers from you."

Questions for the client:
1. **Consent service:** can SAP allow our site addresses on `forms.services.sap.com`, so we read the consent wording live instead of a copy?
2. **Records:** where should consent records go (SAP's forms service, CRM, consent store), and will the event ID and T&C version be stored with them?
3. **T&C:** who writes and approves each event's T&C? Is there a template, and is it one per event or per series?
4. **Country rules:** who maintains SAP's official country rule table, so we use the full list, not our 13-country sample?
5. **Double opt-in:** for Germany and similar countries, who sends the confirmation email?
6. **Health consent:** is it intended that it's ticked by default with no visible checkbox?

## If something goes wrong
- **The form doesn't appear:** one of the sheets probably isn't previewed. I show the sheet data in tabs 3 and 4 and reload.
- **No marketing checkbox:** either no country is selected, or it's the US or India, which correctly show none. I pick Germany.
- **The page looks out of date:** reload it. The preview sometimes still has an older copy.
- **Error messages stay after fixing a field:** they clear when I click Register again. That's a known POC behaviour.
- **SAP's page is covered by the cookie banner:** I close the banner or show my screenshots of SAP's form instead.

# Part 2 – How consent flows
The consent model stays the same in every setup. What changes is where the wording comes from and where the record goes.

## Today: events.sap.com
```
SAP consent service (/api/gdpr)        AEM page (events.sap.com)
wording, versions, documents           event settings: which consents,
            │                          extra questions, campaign code
            ▼                                     │
┌──────────────────────────────────────────────────┐
│ SAP's Form.io form                                │ forms.services.sap.com
│ vep/vep-event-registration-form                   │ country rules built in
│ shows only the consents switched on               │
└────────────────────────┬─────────────────────────┘
                         │ submit (ticked consents only)
                         ▼
               SAP forms service ──► SAP marketing / CRM
                                     (event registration record)
```

## Our POC (Edge Delivery + DA)
```
SAP consent service ── copied once ──► DA sheet /events/consents
                                       tabs: consents, countries
                                                │
DA sheet /events/demo-2026/registration-form ───┤
DA page  /events/demo-2026/registration ────────┤
(event ID, T&C link + version)                  │
                                                ▼
┌──────────────────────────────────────────────────┐
│ registration block (blocks/registration)          │ served from our own site
│ builds the form, applies the country rule,        │
│ requires the T&C                                  │
└────────────────────────┬─────────────────────────┘
                         │ Register
                         ▼
       consent record shown on screen (nothing sent yet)
```

## Next step (inside SAP)
```
SAP consent service ── read live (once our addresses are allowed) ──► registration block
                                                                          │ Register
                                                                          ▼
                           SAP forms service / CRM ◄── consent record (yes and no,
                           (system of record to confirm)   version, channels, language, time)
```

## What changes
| Step | POC today | Inside SAP |
|---|---|---|
| Consent wording and versions | A copy in a DA sheet, updated by hand | Read live from SAP's consent service |
| Country rules | A 13-country sample in a DA sheet | SAP's official table |
| Form | Our registration block | Our block, or SAP's Form.io form embedded |
| Event T&C | Placeholder link, version on the page | SAP legal's document and version per event |
| Where the record goes | Shown on screen only | SAP's forms service or CRM |
| Fields, event settings, authoring in DA | Same | Same |

In both setups, event owners never edit the consent wording, and every registration records which version was agreed to.
