import { getStore } from '@netlify/blobs';
import { validate } from '../../public/js/rules.js';

const MAX_BYTES = 10_000;
const MIN_FILL_MS = 2500;
const SAVE_TIMEOUT_MS = 8000;

const reply = (status, body, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
const refuse = (status, message) => reply(status, { ok: false, message });

export default async request => {
  if (request.method !== 'POST') return reply(405, { ok: false, message: 'Use POST.' }, { Allow: 'POST' });

  // Browsers send Origin on POST. Refuse posts coming from other websites.
  const origin = request.headers.get('origin');
  let sameSite = false;
  try { sameSite = new URL(origin).host === new URL(request.url).host; } catch { sameSite = false; }
  if (!sameSite) return refuse(403, 'This request did not come from this website.');

  if (!/^application\/json\b/i.test(request.headers.get('content-type') || '')) return refuse(415, 'Send JSON.');
  if (Number(request.headers.get('content-length') || 0) > MAX_BYTES) return refuse(413, 'That submission is too large.');

  let body;
  try {
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BYTES) return refuse(413, 'That submission is too large.');
    body = JSON.parse(text);
  } catch {
    return refuse(400, 'The submission could not be read.');
  }
  if (!body || typeof body !== 'object' || !['request', 'contact'].includes(body.type)) return refuse(400, 'The submission could not be read.');

  // Spam checks. A rejected bot is told it failed; nothing is ever reported as saved when it was not.
  if (body.website) return refuse(400, 'This submission looks automated and was not saved.');
  if (!(Number(body.elapsed) >= MIN_FILL_MS)) return refuse(429, 'That was very fast. Wait a few seconds and send it again. Nothing was saved.');

  // Allow one day of slack so visitors west of the server's time zone can still pick "today".
  const today = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const { data, errors } = validate(body.type, body.fields, today);
  if (Object.keys(errors).length) return reply(422, { ok: false, errors });

  const receivedAt = new Date().toISOString();
  const id = crypto.randomUUID();
  const reference = `NS-${id.slice(0, 8).toUpperCase()}`;
  let timer;
  try {
    const save = getStore('submissions').setJSON(`${body.type}/${receivedAt}_${id}`, { reference, type: body.type, receivedAt, demo: true, ...data });
    // Answer before the browser gives up if storage is slow or retrying.
    const tooSlow = new Promise((_, reject) => { timer = setTimeout(reject, SAVE_TIMEOUT_MS, new Error('Timeout')); });
    await Promise.race([save, tooSlow]);
  } catch (error) {
    console.error('Could not store a submission:', error?.name || 'Error');
    return refuse(503, 'We could not confirm that your submission was saved. Please try again later.');
  } finally {
    clearTimeout(timer);
  }
  return reply(201, { ok: true, reference });
};

export const config = {
  path: '/api/submit',
  // Netlify enforces this at the edge: at most 8 requests a minute from one address.
  rateLimit: { windowSize: 60, windowLimit: 8, aggregateBy: ['ip', 'domain'] }
};
