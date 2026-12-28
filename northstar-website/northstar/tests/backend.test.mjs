// Runs the real functions against Netlify's local Blobs server. Run with: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BlobsServer } from '@netlify/blobs/server';
import { getStore } from '@netlify/blobs';

let server, dir, submit, purge, goodContext;
const context = port => Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, siteID: 'test', token: 't' })).toString('base64');

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'ns-'));
  server = new BlobsServer({ directory: dir, token: 't' });
  const { port } = await server.start();
  goodContext = process.env.NETLIFY_BLOBS_CONTEXT = context(port);
  ({ default: submit } = await import('../netlify/functions/submit.mjs'));
  ({ default: purge } = await import('../netlify/functions/purge.mjs'));
});
after(async () => { await server.stop(); await rm(dir, { recursive: true, force: true }); });

const request = { 'customer-type': 'residential', service: 'ac-repair', name: 'Test Person', phone: '(214) 555-0199', email: 'test@example.com', zip: '75201', 'property-type': 'house', 'contact-method': 'email', 'preferred-date': '', 'preferred-time': 'morning', message: 'The test unit is blowing warm air.' };
const contact = { name: 'Test Person', email: 'test@example.com', phone: '2145550199', subject: 'general', message: 'A test message for the demo.' };

const send = (body, { method = 'POST', headers = {}, raw } = {}) =>
  submit(new Request('https://site.test/api/submit', {
    method,
    headers: { Origin: 'https://site.test', 'Content-Type': 'application/json', ...headers },
    body: method === 'GET' ? undefined : raw ?? JSON.stringify(body)
  }));
const good = (type, fields, extra) => ({ type, fields, website: '', elapsed: 9000, ...extra });
const count = async () => (await getStore('submissions').list()).blobs.length;

test('stores a valid service request and returns a reference', async () => {
  const before = await count();
  const res = await send(good('request', { ...request, role: 'admin' }));
  const out = await res.json();
  assert.equal(res.status, 201);
  assert.match(out.reference, /^NS-[0-9A-F]{8}$/);
  assert.equal(await count(), before + 1);
  const { blobs } = await getStore('submissions').list({ prefix: 'request/' });
  const saved = await getStore('submissions').get(blobs.at(-1).key, { type: 'json' });
  assert.equal(saved.email, 'test@example.com');
  assert.equal(saved.demo, true);
  assert.equal(saved.role, undefined, 'unknown fields must be dropped');
});

test('stores a valid contact message', async () => {
  assert.equal((await send(good('contact', contact))).status, 201);
});

test('rejects each invalid value and stores nothing', async () => {
  const bad = [['name', ''], ['phone', '123'], ['phone', '1111111111'], ['email', 'a@b'], ['email', '<x>@a.com'], ['zip', '7520'], ['zip', 'ABCDE'], ['service', 'repair'], ['property-type', 'office'], ['contact-method', 'pigeon'], ['preferred-date', '2020-01-01'], ['preferred-date', '2027-02-30'], ['preferred-time', 'midnight'], ['message', 'short'], ['message', 'x'.repeat(2001)], ['customer-type', 'alien'], ['name', { $gt: '' }]];
  const before = await count();
  for (const [field, value] of bad) {
    const res = await send(good('request', { ...request, [field]: value }));
    assert.equal(res.status, 422, `${field}=${JSON.stringify(value).slice(0, 30)}`);
    assert.ok((await res.json()).errors[field] !== undefined, field);
  }
  const empty = await send(good('contact', {}));
  assert.equal(empty.status, 422);
  assert.equal(Object.keys((await empty.json()).errors).length, 5);
  assert.equal(await count(), before);
});

test('refuses bots and malformed requests without storing', async () => {
  const before = await count();
  const cases = [
    [await send(good('contact', contact, { website: 'http://spam' })), 400],
    [await send(good('contact', contact, { elapsed: 100 })), 429],
    [await send({ type: 'contact', fields: contact }), 429],
    [await send(good('other', contact)), 400],
    [await send(null, { raw: '{not json' }), 400],
    [await send(null, { raw: 'null' }), 400],
    [await send(good('contact', contact), { headers: { Origin: 'https://evil.test' } }), 403],
    [await send(good('contact', contact), { headers: { 'Content-Type': 'text/plain' } }), 415],
    [await send(null, { raw: 'x'.repeat(20000) }), 413],
    [await send(null, { method: 'GET' }), 405]
  ];
  cases.forEach(([res, status], i) => assert.equal(res.status, status, `case ${i}`));
  assert.equal(await count(), before);
});

test('reports failure when storage is down', async () => {
  process.env.NETLIFY_BLOBS_CONTEXT = context(1);
  const res = await send(good('contact', contact));
  process.env.NETLIFY_BLOBS_CONTEXT = goodContext;
  assert.equal(res.status, 503);
  assert.equal((await res.json()).ok, false);
});

test('daily purge deletes only entries older than 30 days', async () => {
  const store = getStore('submissions');
  const old = `contact/${new Date(Date.now() - 31 * 86_400_000).toISOString()}_old`;
  const recent = `contact/${new Date(Date.now() - 29 * 86_400_000).toISOString()}_recent`;
  await store.setJSON(old, {});
  await store.setJSON(recent, {});
  await purge();
  const keys = (await store.list()).blobs.map(b => b.key);
  assert.ok(!keys.includes(old));
  assert.ok(keys.includes(recent));
});
