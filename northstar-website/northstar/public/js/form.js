import { validate, fieldsFor, PROPERTIES } from './rules.js';

const ENDPOINT = '/api/submit';
const loadedAt = Date.now();
const localToday = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function setUp(form) {
  const type = form.dataset.form;
  const status = form.querySelector('.status');
  const button = form.querySelector('button[type=submit]');
  const names = fieldsFor(type);
  const values = () => Object.fromEntries(new FormData(form));
  const control = name => {
    const el = form.elements[name];
    return el instanceof RadioNodeList ? el[0] : el;
  };
  const show = (name, problem) => {
    const el = control(name);
    const error = form.querySelector(`[data-error="${name}"]`);
    el?.setAttribute('aria-invalid', String(Boolean(problem)));
    if (error) error.textContent = problem || '';
  };
  const check = name => show(name, validate(type, values(), localToday()).errors[name]);
  const say = (kind, text) => {
    status.className = `status ${kind}`;
    status.textContent = text;
  };

  names.forEach(name => {
    const el = control(name);
    if (!el || el.type === 'radio') return;
    el.addEventListener('blur', () => el.value.trim() && check(name));
    ['input', 'change'].forEach(ev => el.addEventListener(ev, () => el.getAttribute('aria-invalid') === 'true' && check(name)));
  });

  const showErrors = errors => {
    names.forEach(name => show(name, errors[name]));
    const bad = names.filter(name => errors[name]);
    if (!bad.length) return false;
    say('bad', `Please fix ${bad.length} ${bad.length === 1 ? 'field' : 'fields'} above.`);
    control(bad[0])?.focus();
    return true;
  };

  let busy = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    say('', '');
    const fields = values();
    if (showErrors(validate(type, fields, localToday()).errors)) return;

    busy = true;
    button.disabled = true;
    say('info', 'Sending…');
    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ type, fields, website: fields['company-website'] || '', elapsed: Date.now() - loadedAt }),
        signal: AbortSignal.timeout(15000)
      });
      const result = await response.json().catch(() => null);
      if (response.status === 201 && result?.ok && result.reference) {
        form.reset();
        form.dispatchEvent(new CustomEvent('ns:reset'));
        names.forEach(name => show(name, ''));
        say('ok', `Received and stored. Reference ${result.reference}. Northstar is a fictional company, so nobody will contact you.`);
      } else if (response.status === 422 && result?.errors) {
        if (!showErrors(result.errors)) say('bad', 'The server could not accept these details. Nothing was saved.');
      } else if (response.status === 429) {
        say('bad', result?.message || 'Too many attempts. Wait a minute and try again. Nothing was saved.');
      } else if (response.status === 404 || response.status === 405) {
        say('bad', 'The form service is not available on this copy of the site. Nothing was sent.');
      } else {
        say('bad', result?.message || 'The server could not accept your submission. Please try again later.');
      }
    } catch {
      say('bad', 'We could not confirm that your submission arrived. Check your connection and try again.');
    }
    busy = false;
    button.disabled = false;
    status.focus();
  });
  form.dataset.ready = 'true';
  return { check };
}

const request = document.querySelector('[data-form="request"]');
if (request) {
  const service = request.elements.service;
  const property = request.elements['property-type'];
  const date = request.elements['preferred-date'];
  const groups = [...request.querySelectorAll('optgroup[data-kind]')];
  // Only offer the services and property types that match the customer type.
  const setType = type => {
    groups.forEach(g => { g.hidden = g.disabled = g.dataset.kind !== type; });
    for (const select of [service, property]) {
      if (select.selectedOptions[0]?.parentElement.disabled) select.value = '';
    }
  };
  request.querySelectorAll('[name=customer-type]').forEach(r => r.addEventListener('change', () => setType(r.value)));
  request.addEventListener('ns:reset', () => setType('residential'));
  date.min = localToday();

  const params = new URLSearchParams(location.search);
  const type = params.get('type') === 'commercial' ? 'commercial' : 'residential';
  request.querySelector(`[name=customer-type][value=${type}]`).checked = true;
  setType(type);
  const wanted = [...service.options].find(o => o.value === params.get('service') && PROPERTIES[type] && !o.parentElement.disabled);
  if (wanted) wanted.selected = true;
  const zip = params.get('zip');
  if (/^\d{5}$/.test(zip || '')) request.elements.zip.value = zip;
}

document.querySelectorAll('[data-form]').forEach(setUp);
