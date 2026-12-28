// Form options and validation. The browser and the server function both use this file,
// so a rule changed here changes in both places. The server result is the one that counts.
export const SERVICES = {
  residential: ['ac-repair', 'ac-installation', 'heating-repair', 'system-replacement', 'maintenance', 'air-quality'],
  commercial: ['installation', 'repair', 'commercial-maintenance', 'replacement', 'inspections']
};
export const PROPERTIES = {
  residential: ['house', 'townhome', 'apartment', 'other-home'],
  commercial: ['office', 'retail', 'restaurant', 'industrial', 'medical', 'multi-tenant', 'other-business']
};
export const TIMES = ['', 'morning', 'afternoon', 'late-afternoon'];
export const METHODS = ['phone', 'email', 'text'];
export const SUBJECTS = ['general', 'service', 'estimate', 'website'];

const clean = v => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();

const name = v => (v.length >= 2 && v.length <= 80 ? '' : 'Enter your name (2 to 80 characters).');
const phone = v => (/^[\d\s().+-]{10,20}$/.test(v) && /^1?[2-9]\d{2}[2-9]\d{6}$/.test(v.replace(/\D/g, '')) ? '' : 'Enter a 10-digit US phone number.');
const email = v => (v.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(v) ? '' : 'Enter an email such as name@example.com.');
const message = v => (v.length >= 10 && v.length <= 2000 ? '' : 'Write between 10 and 2,000 characters.');

const realDate = v => {
  const d = new Date(`${v}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const FORMS = {
  request: {
    'customer-type': v => (v in SERVICES ? '' : 'Choose residential or commercial.'),
    service: (v, d) => (SERVICES[d['customer-type']]?.includes(v) ? '' : 'Choose a service.'),
    name, phone, email,
    zip: v => (/^\d{5}(-\d{4})?$/.test(v) ? '' : 'Enter a 5-digit ZIP code.'),
    'property-type': (v, d) => (v === '' || PROPERTIES[d['customer-type']]?.includes(v) ? '' : 'Choose a property type from the list.'),
    'contact-method': v => (METHODS.includes(v) ? '' : 'Choose how you prefer to be contacted.'),
    'preferred-date': (v, d, today) => {
      if (v === '') return '';
      if (!realDate(v)) return 'Enter a valid date.';
      const latest = `${Number(today.slice(0, 4)) + 1}${today.slice(4)}`;
      return v >= today && v <= latest ? '' : 'Choose a date from today up to one year ahead.';
    },
    'preferred-time': v => (TIMES.includes(v) ? '' : 'Choose a time window from the list.'),
    message
  },
  contact: {
    name, email, phone,
    subject: v => (SUBJECTS.includes(v) ? '' : 'Choose a subject.'),
    message
  }
};

export const fieldsFor = type => Object.keys(FORMS[type] || {});

/** Returns { data, errors }. Only known fields are kept. */
export function validate(type, input, today) {
  const rules = FORMS[type];
  if (!rules) return { data: {}, errors: { form: 'Unknown form.' } };
  const data = {};
  for (const key of Object.keys(rules)) data[key] = clean(input?.[key]);
  const errors = {};
  for (const [key, rule] of Object.entries(rules)) {
    const problem = rule(data[key], data, today);
    if (problem) errors[key] = problem;
  }
  return { data, errors };
}
