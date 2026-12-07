import { getConfig } from '../../scripts/ak.js';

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
    acc[name] = val.querySelector('a')?.href || val.textContent.trim();
    return acc;
  }, {});
}

const create = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => { if (v !== undefined && v !== false) node.setAttribute(k, v === true ? '' : v); });
  node.append(...children.filter(Boolean));
  return node;
};

// Turns "I agree to the [Terms]." into text with the bracketed part linked.
function withLink(text = '', href = '') {
  const span = create('span');
  text.split(/(\[[^\]]+\])/).forEach((part) => {
    const label = part.match(/^\[(.+)\]$/)?.[1];
    span.append(label && href ? create('a', { href, target: '_blank', rel: 'noopener' }, label) : label || part);
  });
  return span;
}

function pickLocale(rows, name, lang) {
  const matches = rows.filter((r) => r.name === name);
  const short = (l) => (l || '').toLowerCase().split(/[-_]/)[0];
  return matches.find((r) => short(r.locale) === short(lang)) || matches.find((r) => short(r.locale) === 'en') || matches[0];
}

function buildControl(field, options) {
  const { id, type } = field;
  const required = field.required?.toLowerCase() === 'yes';
  const base = { id: `reg-${id}`, name: id, required, 'aria-describedby': `reg-${id}-error` };
  if (type === 'select' || type === 'country') {
    // The empty first option keeps the floating label inside the field until a value is picked.
    const select = create('select', base, create('option', { value: '' }));
    options.forEach((o) => select.append(create('option', { value: o.value }, o.label)));
    return select;
  }
  if (type === 'radio' || type === 'checkboxes') {
    const kind = type === 'radio' ? 'radio' : 'checkbox';
    return create('div', { class: 'reg-choices', role: kind === 'radio' ? 'radiogroup' : 'group' }, ...options.map((o, i) => create(
      'label',
      { class: 'reg-choice' },
      create('input', { type: kind, name: id, value: o.value, id: i ? undefined : base.id, required: kind === 'radio' && required }),
      o.label,
    )));
  }
  if (type === 'textarea') return create('textarea', { ...base, rows: 4 });
  return create('input', { ...base, type: ['email', 'tel'].includes(type) ? type : 'text', 'data-pattern': field.pattern || undefined });
}

function buildField(field, sheets, lang) {
  const { id, type, label } = field;
  if (type === 'hidden') return create('input', { type: 'hidden', name: id, value: field.default || '' });
  let options = (sheets.options || []).filter((o) => o.list === field.options);
  if (type === 'country') {
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    options = COUNTRIES.map((value) => ({ value, label: names.of(value) }))
      .sort((a, b) => a.label.localeCompare(b.label, lang));
  }
  const group = ['radio', 'checkboxes'].includes(type);
  const wide = group || type === 'textarea' || field.width?.toLowerCase() === 'full';
  const required = field.required?.toLowerCase() === 'yes';
  const caption = create(group ? 'legend' : 'label', group ? {} : { for: `reg-${id}` }, label);
  if (required) caption.classList.add('is-required');
  const classes = ['reg-field', `reg-${type}`, wide && 'is-wide', !group && 'reg-float'].filter(Boolean);
  const wrapper = create(
    group ? 'fieldset' : 'div',
    { class: classes.join(' '), 'data-field': id, 'data-required': required ? 'true' : undefined, 'data-show-when': field['show-when'] || undefined },
    caption,
    buildControl(field, options),
    create('p', { class: 'reg-error', id: `reg-${id}-error`, 'aria-live': 'polite' }),
  );
  return wrapper;
}

function getValues(form) {
  const data = new FormData(form);
  const multi = new Set([...form.querySelectorAll('.reg-checkboxes input, [name="communicationChannels"]')].map((i) => i.name));
  return [...new Set(data.keys())].reduce((acc, key) => {
    acc[key] = multi.has(key) ? data.getAll(key) : data.get(key);
    return acc;
  }, {});
}

// Shows or hides fields whose "show-when" condition (e.g. "diet_opt=yes") depends on other answers.
// Repeats until nothing changes, so a field that depends on a hidden field is hidden too.
function applyConditions(form) {
  const wraps = [...form.querySelectorAll('[data-show-when]')];
  for (let pass = 0; pass < 10; pass += 1) {
    const values = getValues(form);
    const toggled = wraps.filter((wrap) => {
      const [key, expected] = wrap.dataset.showWhen.split('=').map((s) => s.trim());
      const val = values[key];
      const show = Array.isArray(val) ? val.includes(expected) : val === expected;
      if (wrap.hidden === !show) return false;
      wrap.hidden = !show;
      wrap.querySelectorAll('input, select, textarea').forEach((i) => { i.disabled = !show; });
      return true;
    });
    if (!toggled.length) return;
  }
}

function validate(form, t) {
  let first;
  form.querySelectorAll('.reg-field').forEach((wrap) => {
    if (wrap.hidden) return;
    const inputs = [...wrap.querySelectorAll('input, select, textarea')];
    const error = wrap.querySelector('.reg-error');
    let message = '';
    if (inputs[0]?.type === 'checkbox' && wrap.dataset.required === 'true' && !inputs.some((i) => i.checked)) {
      message = t('required');
    } else {
      // Patterns are checked here, not with the pattern attribute, so authors can use
      // the regular expressions they already have (the attribute rejects many of them).
      const badPattern = (i) => {
        if (!i.value || !i.dataset.pattern) return false;
        try {
          return !new RegExp(i.dataset.pattern).test(i.value);
        } catch {
          return false;
        }
      };
      const bad = inputs.find((i) => !i.checkValidity() || badPattern(i));
      if (bad) message = bad.validity.valueMissing ? t('required') : t('invalid');
    }
    error.textContent = message;
    wrap.classList.toggle('has-error', !!message);
    inputs.forEach((i) => i.setAttribute('aria-invalid', !!message));
    if (message && !first) [first] = inputs;
  });
  first?.focus();
  return !first;
}

function buildMarketing(container, country, ctx) {
  const { rules, consent, t } = ctx;
  const rule = (rules.find((r) => r.country === country) || rules.find((r) => r.country === '*'))?.rule || 'checkbox';
  container.dataset.rule = rule;
  container.replaceChildren();
  if (!country || rule === 'none' || !consent) return;
  const field = (name, label, value) => create(
    'label',
    { class: 'reg-choice' },
    create('input', { type: 'checkbox', name, value }),
    label,
  );
  if (rule === 'channels') {
    container.append(
      create('p', { class: 'reg-consent-text' }, withLink(consent['channels-text'], consent.document)),
      create('div', { class: 'reg-choices' }, field('communicationChannels', t('email'), 'email'), field('communicationChannels', t('phone'), 'phone')),
    );
    return;
  }
  container.append(field(SAP_CONSENT, withLink(consent.text, consent.document), 'yes'));
}

function buildConsents(ctx) {
  const { consents, config, lang, t } = ctx;
  const notice = pickLocale(consents, 'PrivacyNotice', lang);
  const terms = pickLocale(consents, 'EventTerms', lang);
  const fieldset = create('fieldset', { class: 'reg-group reg-consent' }, create('legend', {}, t('consent')));
  const marketing = create('div', { class: 'reg-marketing', 'aria-live': 'polite' });
  if (config.terms && terms) {
    const input = create('input', {
      type: 'checkbox', name: 'EventTerms', value: 'yes', required: true, id: 'reg-EventTerms', 'aria-describedby': 'reg-EventTerms-error',
    });
    const text = withLink(terms.text, config.terms);
    text.classList.add('is-required');
    const label = create('label', { class: 'reg-choice' }, input, text);
    fieldset.append(create('div', { class: 'reg-field is-wide', 'data-field': 'EventTerms', 'data-required': 'true' }, label, create('p', { class: 'reg-error', id: 'reg-EventTerms-error', 'aria-live': 'polite' })));
  }
  fieldset.append(marketing);
  if (notice) fieldset.append(create('p', { class: 'reg-consent-text' }, withLink(notice.text, notice.document)));
  return { fieldset, marketing };
}

const plain = (text) => text?.replace(/\[([^\]]+)\]/g, '$1');

function buildRecord(form, ctx) {
  const { config, consent, lang, termsRow } = ctx;
  const { EventTerms, communicationChannels = [], ...answers } = getValues(form);
  delete answers[SAP_CONSENT];
  const rule = form.querySelector('.reg-marketing').dataset.rule || 'none';
  const channels = rule === 'channels' ? communicationChannels : [];
  const marketing = {
    consentName: SAP_CONSENT,
    consentType: consent?.type,
    version: consent?.version,
    countryRule: rule,
    shown: rule !== 'none',
  };
  if (rule !== 'none') {
    marketing.value = rule === 'channels' ? channels.length > 0 : !!form.elements[SAP_CONSENT]?.checked;
    marketing.channels = channels;
    marketing.text = plain(rule === 'channels' ? consent['channels-text'] : consent.text);
    marketing.documentUrl = consent.document;
    marketing.statementUrl = consent.statement;
  }
  const consents = [marketing];
  if (config.terms) {
    consents.unshift({
      consentName: 'EventTerms',
      consentType: termsRow?.type || 'EventTnC',
      version: config['terms-version'],
      value: EventTerms === 'yes',
      text: plain(termsRow?.text),
      documentUrl: config.terms,
    });
  }
  return {
    eventId: config['event-id'],
    submittedAt: new Date().toISOString(),
    locale: lang,
    country: answers.country,
    page: window.location.href.split('#')[0],
    answers,
    consents,
  };
}

export default async function init(el) {
  const config = readConfig(el);
  const lang = getConfig().locale?.lang || document.documentElement.lang || 'en';
  el.replaceChildren();
  let form;
  let central;
  try {
    [form, central] = await Promise.all([getSheets(config.fields), getSheets(config.consents)]);
  } catch (e) {
    getConfig().log?.(e, el);
    return;
  }
  const labels = Object.fromEntries((form.labels || []).map((r) => [r.key, r.text]));
  const t = (key) => labels[key] || LABELS[key];
  const consents = central.consents || [];
  const ctx = {
    config,
    lang,
    t,
    consents,
    rules: central.countries || [],
    consent: pickLocale(consents, SAP_CONSENT, lang),
    termsRow: pickLocale(consents, 'EventTerms', lang),
  };

  const formEl = create('form', { class: 'reg-form', novalidate: true });
  const groups = new Map();
  (form.fields || form.data || []).forEach((field) => {
    const node = buildField(field, form, lang);
    if (field.type === 'hidden') {
      formEl.append(node);
      return;
    }
    const name = field.group || '';
    if (!groups.has(name)) {
      const fieldset = create('fieldset', { class: 'reg-group' }, name && create('legend', {}, name));
      groups.set(name, fieldset);
      formEl.append(fieldset);
    }
    groups.get(name).append(node);
  });
  const { fieldset, marketing } = buildConsents(ctx);
  formEl.append(fieldset, create('button', { type: 'submit', class: 'reg-submit' }, t('submit')));

  const { country } = formEl.elements;
  const refreshMarketing = () => buildMarketing(marketing, country?.value, ctx);
  country?.addEventListener('change', refreshMarketing);
  formEl.addEventListener('change', () => applyConditions(formEl));
  // Floats the label onto the border once a field has a value.
  const markValue = ({ target }) => target.closest('.reg-float')?.classList.toggle('has-value', !!target.value);
  formEl.addEventListener('input', markValue);
  formEl.addEventListener('change', markValue);
  formEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(formEl, t)) return;
    const record = buildRecord(formEl, ctx);
    el.dispatchEvent(new CustomEvent('registration:submit', { bubbles: true, detail: record }));
    const heading = create('h2', { tabindex: -1 }, t('thanks'));
    el.replaceChildren(create('div', { class: 'reg-done', role: 'status' }, heading, create('p', {}, t('thanks-text')), create('pre', { class: 'reg-record' }, JSON.stringify(record, null, 2))));
    heading.focus();
  });

  if (config.note) el.append(create('p', { class: 'reg-note', role: 'status' }, config.note));
  el.append(formEl);
  applyConditions(formEl);
  refreshMarketing();
}
