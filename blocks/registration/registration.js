import { getConfig, loadStyle } from '../../scripts/ak.js';
import loadScript from '../../scripts/utils/script.js';

// Form.io's open-source renderer, kept in the repo so nothing loads from other servers.
const FORMIO = new URL('../../deps/formio/5.7.3/', import.meta.url).href;

const COUNTRIES = 'AF AL DZ AS AD AO AI AG AR AM AW AU AT AZ BS BH BD BB BE BZ BJ BM BT BO BA BW BV BR IO BN BG BF BI KH CM CA CV KY CF TD CL CN CX CC CO KM CG CD CK CR CI HR CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FK FO FJ FI FR GF PF TF GA GM GE DE GH GI GR GL GD GP GU GT GN GW GY HT VA HN HK HU IS IN ID IQ IE IL IT JM JP JO KZ KE KI KR KW KG LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MQ MR MU YT MX FM MD MC MN ME MS MA MZ NA NR NP NL NC NZ NI NE NG NU NF MK MP NO OM PK PW PS PA PG PY PE PH PN PL PT PR QA RE RO RW SH KN PM WS SM ST SA SN RS SC SL SG SK SI SB SO ZA ES LK SR SJ SE CH TW TJ TZ TH TL TG TK TO TT TN TR TM TC TV UG UA AE GB US UY UZ VU VE VN VG VI WF EH YE ZM ZW'.split(' ');

const LABELS = {
  required: 'This field is required.',
  invalid: 'Please enter a valid value.',
  email: 'Email',
  phone: 'Phone',
  consent: 'Consent and communication',
  submit: 'Register',
  thanks: 'Thank you for registering',
  'thanks-text': 'POC: nothing was sent. This is the record that would be saved.',
};

const SAP_CONSENT = 'SapComGeneralMarketing';
const CONSENT_KEYS = ['EventTerms', SAP_CONSENT, 'communicationChannels', 'submit'];
const NAMES = ['fields', 'options', 'labels', 'consents', 'countries'];

async function getSheets(path) {
  if (!path) return {};
  const resp = await fetch(path);
  if (!resp.ok) throw new Error(`Could not load ${path}`);
  const json = await resp.json();
  if (!json[':names']) return { data: json.data };
  return Object.fromEntries(json[':names'].filter((n) => NAMES.includes(n)).map((n) => [n, json[n].data]));
}

function readConfig(el) {
  return [...el.querySelectorAll(':scope > div')].reduce((acc, row) => {
    const [key, val] = row.children;
    if (!key || !val) return acc;
    const name = key.textContent.trim().toLowerCase().replaceAll(' ', '-');
    // Edge Delivery rewrites authored '.json' links to '-json'
    acc[name] = val.querySelector('a')?.href.replace(/-json$/, '.json') || val.textContent.trim();
    return acc;
  }, {});
}

const create = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  node.append(...children.filter(Boolean));
  return node;
};

const esc = (s = '') => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plain = (text) => text?.replace(/\[([^\]]+)\]/g, '$1');

// Turns "I agree to the [Terms]." into safe HTML with the bracketed part linked.
const withLink = (text = '', href = '') => esc(text).replace(/\[([^\]]+)\]/g, (_, label) => (href ? `<a href="${esc(href)}" target="_blank" rel="noopener">${label}</a>` : label));

function pickLocale(rows, name, lang) {
  const matches = rows.filter((r) => r.name === name);
  const short = (l) => (l || '').toLowerCase().split(/[-_]/)[0];
  return matches.find((r) => short(r.locale) === short(lang)) || matches.find((r) => short(r.locale) === 'en') || matches[0];
}

const ruleOf = (rules, country) => (rules.find((r) => r.country === country) || rules.find((r) => r.country === '*'))?.rule || 'checkbox';

// Form.io condition (JSON Logic) that is true when the selected country uses the given rule.
function whenRule(rules, rule) {
  const country = { var: 'data.country' };
  const listed = (match) => rules.filter((r) => r.country !== '*' && match(r.rule)).map((r) => r.country);
  const test = ruleOf(rules, '*') === rule
    ? { '!': { in: [country, listed((r) => r !== rule)] } }
    : { in: [country, listed((r) => r === rule)] };
  return { json: { and: [{ '!!': country }, test] } };
}

// One row of the "fields" sheet becomes one Form.io component.
function toComponent(field, sheets, lang) {
  const { id: key, type, label } = field;
  const required = field.required?.toLowerCase() === 'yes';
  let values = (sheets.options || [])
    .filter((o) => o.list === field.options)
    .map((o) => ({ value: o.value, label: o.label }));
  if (type === 'country') {
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    values = COUNTRIES.map((value) => ({ value, label: names.of(value) }))
      .sort((a, b) => a.label.localeCompare(b.label, lang));
  }
  const [when, eq] = (field['show-when'] || '').split('=').map((s) => s.trim());
  const base = {
    key,
    label,
    input: true,
    validate: { required },
    customClass: field.width?.toLowerCase() === 'full' ? 'reg-wide' : '',
    conditional: when ? { show: true, when, eq } : {},
  };
  if (type === 'hidden') return { key, type: 'hidden', input: true, defaultValue: field.default || '' };
  if (type === 'select' || type === 'country') return { ...base, type: 'select', widget: 'html5', dataSrc: 'values', data: { values } };
  if (type === 'radio') return { ...base, type: 'radio', inline: true, values };
  if (type === 'checkboxes') return { ...base, type: 'selectboxes', inline: true, values };
  if (type === 'textarea') return { ...base, type: 'textarea', rows: 4, placeholder: ' ' };
  return {
    ...base,
    type: type === 'email' ? 'email' : 'textfield',
    inputType: type === 'tel' ? 'tel' : 'text',
    placeholder: ' ',
    validate: { required, pattern: field.pattern || '' },
  };
}

function consentComponents(ctx) {
  const {
    config, consents, rules, lang, t,
  } = ctx;
  const marketing = pickLocale(consents, SAP_CONSENT, lang);
  const notice = pickLocale(consents, 'PrivacyNotice', lang);
  const terms = pickLocale(consents, 'EventTerms', lang);
  const html = (key, text, href, conditional = {}) => ({
    key, type: 'htmlelement', tag: 'p', className: 'reg-consent-text', content: withLink(text, href), conditional,
  });
  const components = [];
  if (config.terms && terms) {
    components.push({
      key: 'EventTerms', type: 'checkbox', input: true, label: withLink(terms.text, config.terms), validate: { required: true },
    });
  }
  if (marketing) {
    components.push(
      {
        key: SAP_CONSENT, type: 'checkbox', input: true, label: withLink(marketing.text, marketing.document), conditional: whenRule(rules, 'checkbox'),
      },
      html('channelsText', marketing['channels-text'], marketing.document, whenRule(rules, 'channels')),
      {
        key: 'communicationChannels',
        type: 'selectboxes',
        input: true,
        inline: true,
        hideLabel: true,
        label: plain(marketing['channels-text']),
        values: [{ value: 'email', label: t('email') }, { value: 'phone', label: t('phone') }],
        conditional: whenRule(rules, 'channels'),
      },
    );
  }
  if (notice) components.push(html('privacyNotice', notice.text, notice.document));
  return {
    key: 'group_consent', type: 'fieldset', legend: t('consent'), customClass: 'reg-consent', components,
  };
}

function buildSchema(sheets, ctx) {
  const components = [];
  const groups = new Map();
  (sheets.fields || sheets.data || []).forEach((field) => {
    const component = toComponent(field, sheets, ctx.lang);
    if (field.type === 'hidden' || !field.group) {
      components.push(component);
      return;
    }
    if (!groups.has(field.group)) {
      const fieldset = {
        key: `group_${groups.size}`, type: 'fieldset', legend: field.group, components: [],
      };
      groups.set(field.group, fieldset);
      components.push(fieldset);
    }
    groups.get(field.group).components.push(component);
  });
  components.push(consentComponents(ctx));
  components.push({
    key: 'submit', type: 'button', action: 'submit', label: ctx.t('submit'), customClass: 'reg-submit',
  });
  return { display: 'form', components };
}

// Form.io stores checkbox lists as { value: true/false }; the record lists the ticked values.
const ticked = (val) => Object.keys(val).filter((k) => val[k]);
const isChoice = (val) => val && typeof val === 'object' && !Array.isArray(val);

function buildRecord(data, ctx) {
  const {
    config, rules, consents, lang,
  } = ctx;
  const consent = pickLocale(consents, SAP_CONSENT, lang);
  const termsRow = pickLocale(consents, 'EventTerms', lang);
  const answers = Object.fromEntries(Object.entries(data)
    .filter(([k]) => !CONSENT_KEYS.includes(k))
    .map(([k, v]) => [k, isChoice(v) ? ticked(v) : v]));
  const rule = data.country ? ruleOf(rules, data.country) : 'none';
  const marketing = {
    consentName: SAP_CONSENT,
    consentType: consent?.type,
    version: consent?.version,
    countryRule: rule,
    shown: rule !== 'none',
  };
  if (rule !== 'none' && consent) {
    const channels = rule === 'channels' ? ticked(data.communicationChannels || {}) : [];
    marketing.value = rule === 'channels' ? channels.length > 0 : !!data[SAP_CONSENT];
    marketing.channels = channels;
    marketing.text = plain(rule === 'channels' ? consent['channels-text'] : consent.text);
    marketing.documentUrl = consent.document;
    marketing.statementUrl = consent.statement;
  }
  const records = [marketing];
  if (config.terms) {
    records.unshift({
      consentName: 'EventTerms',
      consentType: termsRow?.type || 'EventTnC',
      version: config['terms-version'],
      value: data.EventTerms === true,
      text: plain(termsRow?.text),
      documentUrl: config.terms,
    });
  }
  return {
    eventId: config['event-id'],
    submittedAt: new Date().toISOString(),
    locale: lang,
    country: data.country,
    page: window.location.href.split('#')[0],
    answers,
    consents: records,
  };
}

export default async function init(el) {
  const config = readConfig(el);
  const lang = getConfig().locale?.lang || document.documentElement.lang || 'en';
  el.replaceChildren();
  let sheets;
  let central;
  try {
    [sheets, central] = await Promise.all([
      getSheets(config.fields),
      getSheets(config.consents),
      loadStyle(`${FORMIO}formio.form.min.css`),
      loadScript(`${FORMIO}formio.form.min.js`),
    ]);
  } catch (e) {
    getConfig().log?.(e, el);
    return;
  }
  const labels = Object.fromEntries((sheets.labels || []).map((r) => [r.key, r.text]));
  const t = (key) => labels[key] || LABELS[key];
  const ctx = {
    config, lang, t, consents: central.consents || [], rules: central.countries || [],
  };

  if (config.note) el.append(create('p', { class: 'reg-note', role: 'status' }, config.note));
  const container = create('div', { class: 'reg-form' });
  el.append(container);

  // The site's security rules forbid evaluating text as code, so Form.io runs in its
  // "no eval" mode: plain text substitution only, no custom JavaScript in forms.
  const { Formio } = window;
  Formio.Evaluator.noeval = true;
  const form = await Formio.createForm(container, buildSchema(sheets, ctx), {
    language: lang,
    noAlerts: true,
    i18n: { [lang]: { required: t('required'), invalid_email: t('invalid'), pattern: t('invalid') } },
  });

  // Floats a field's label onto the border once the field has a value (SAP's form style).
  const markValues = () => container.querySelectorAll('.form-control').forEach((input) => {
    input.closest('.formio-component')?.classList.toggle('has-value', !!input.value);
  });
  form.on('render', markValues);
  form.on('change', markValues);
  container.addEventListener('input', markValues);
  markValues();

  form.on('submit', ({ data }) => {
    const record = buildRecord(data, ctx);
    el.dispatchEvent(new CustomEvent('registration:submit', { bubbles: true, detail: record }));
    const heading = create('h2', { tabindex: -1 }, t('thanks'));
    el.replaceChildren(create('div', { class: 'reg-done', role: 'status' }, heading, create('p', {}, t('thanks-text')), create('pre', { class: 'reg-record' }, JSON.stringify(record, null, 2))));
    heading.focus();
  });
}
