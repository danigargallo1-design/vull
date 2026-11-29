'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { CONSENT_VERSION, CONSENT_TEXT, PURPOSE, normalizeEmail, validateRequest } = require('../lib/newsletter.cjs');
const { createService } = require('../lib/newsletter-server.cjs');
const body = { email: '  Visitor@Example.org ', consent: true, consentVersion: CONSENT_VERSION, website: '' };
function fixture({ contact = null, failSend = false, failRedis = false } = {}) {
  // Test-only fixed values are not credentials and are never used against real providers.
  const env = { BREVO_API_KEY: 'TEST_ONLY', BREVO_LIST_ID: '42', BREVO_DOI_TEMPLATE_ID: '7', SITE_URL: 'https://vull.example', PRIVACY_POLICY_URL: 'https://vull.example/privacy', UPSTASH_REDIS_REST_URL: 'https://redis.example', UPSTASH_REDIS_REST_TOKEN: 'TEST_ONLY' };
  const values = new Map(), requests = [], counts = new Map();
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status });
  async function fetchImpl(url, init) {
    if (url.startsWith('https://redis.example')) {
      if (failRedis) return json({}, 503);
      const args = JSON.parse(init.body), [cmd, key, value] = args;
      let result;
      if (cmd === 'GET') result = values.get(key) ?? null;
      else if (cmd === 'SET') { if (args.includes('NX') && values.has(key)) result = null; else { values.set(key, value); result = 'OK'; } }
      else if (cmd === 'EVAL') {
        const script = args[1], scriptKey = args[3];
        if (script.includes('INCR')) { result = (counts.get(scriptKey) ?? 0) + 1; counts.set(scriptKey, result); }
        else { result = values.get(scriptKey) === args[4] ? 1 : 0; if (result) values.delete(scriptKey); }
      }
      return json({ result });
    }
    requests.push({ url, body: init.body ? JSON.parse(init.body) : null });
    if (init.method === 'GET') return contact ? json(contact) : json({}, 404);
    const sent = JSON.parse(init.body);
    const audit = Array.from(values.entries()).find(([key]) => key === `vull:consent:${sent.attributes.VULL_CONSENT_ID}`);
    assert.ok(audit, 'Consent must be persisted BEFORE Brevo receives the DOI request');
    assert.equal(JSON.parse(audit[1]).status, 'requested');
    return failSend ? json({}, 500) : new Response(null, { status: 204 });
  }
  const service = createService({ env, fetchImpl, clock: () => Date.parse('2026-11-29T16:18:00Z') });
  const submit = (overrides = {}) => service.subscribe({ body, origin: env.SITE_URL, ip: '192.0.2.1', ...overrides });
  return { submit, requests, values };
}
test('normaliza correo y rechaza direcciones inválidas o demasiado largas', () => {
  assert.equal(normalizeEmail(body.email), 'visitor@example.org');
  for (const value of ['a@b', 'a..b@example.org', '.a@example.org', 'a.@example.org', 'a@-bad.org', `${'a'.repeat(65)}@example.org`, 'a\n@example.org', '<script>@example.org']) assert.equal(normalizeEmail(value), null);
});
test('solo acepta consentimiento explícito de la versión vigente y honeypot vacío', () => {
  for (const change of [{ consent: false }, { consent: 'true' }, { consentVersion: 'old' }, { website: 'bot' }]) assert.equal(validateRequest({ ...body, ...change }), null);
  assert.deepEqual(validateRequest(body), { email: 'visitor@example.org' });
});
test('guarda evidencia antes de solicitar DOI y nunca usa el alta directa', async () => {
  const f = fixture(); assert.deepEqual(await f.submit(), { status: 202, code: 'sent' });
  const doi = f.requests.find(r => r.body);
  assert.equal(doi.url, 'https://api.brevo.com/v3/contacts/doubleOptinConfirmation');
  assert.deepEqual(doi.body.includeListIds, [42]); assert.equal(doi.body.templateId, 7);
  assert.equal(doi.body.email, 'visitor@example.org');
  const evidence = Array.from(f.values.entries()).find(([key]) => key.startsWith('vull:consent:'));
  assert.ok(evidence);
  const audit = JSON.parse(evidence[1]);
  assert.equal(audit.requestedAt, '2026-11-29T16:18:00.000Z');
  assert.equal(audit.consentText, CONSENT_TEXT); assert.equal(audit.consentVersion, CONSENT_VERSION); assert.equal(audit.purpose, PURPOSE);
  assert.equal(doi.body.attributes.VULL_CONSENT_ID, evidence[0].split(':')[2]);
});
test('no duplica solicitudes recientes', async () => { const f = fixture(); await f.submit(); assert.equal((await f.submit()).code, 'pending'); assert.equal(f.requests.filter(r => r.body).length, 1); });
test('un contacto ya suscrito no recibe otra petición de alta', async () => { const f = fixture({ contact: { emailBlacklisted: false, listIds: [42] } }); assert.equal((await f.submit()).code, 'registered'); assert.equal(f.requests.filter(r => r.body).length, 0); });
test('respeta bajas y contactos eliminados de la lista sin reactivarlos', async () => {
  for (const contact of [{ emailBlacklisted: true, listIds: [42] }, { emailBlacklisted: false, listIds: [] }]) {
    const f = fixture({ contact }); assert.equal((await f.submit()).code, 'blocked'); assert.equal(f.requests.filter(r => r.body).length, 0);
  }
});
test('un error de Brevo nunca se convierte en éxito', async () => { const f = fixture({ failSend: true }); assert.deepEqual(await f.submit(), { status: 503, code: 'temporary' }); });
test('sin evidencia persistida no envía email', async () => { const f = fixture({ failRedis: true }); assert.equal((await f.submit()).status, 503); assert.equal(f.requests.length, 0); });
test('rechaza origen ajeno y consentimiento ausente antes de llamar al proveedor', async () => {
  const f = fixture(); assert.equal((await f.submit({ origin: 'https://evil.example' })).status, 403);
  assert.equal((await f.submit({ body: { ...body, consent: false } })).status, 400); assert.equal(f.requests.length, 0);
});
test('limita a cinco peticiones por IP y hora', async () => {
  const f = fixture({ contact: { listIds: [42] } });
  for (let i = 0; i < 5; i++) assert.equal((await f.submit({ body: { ...body, email: `visitor${i}@example.org` } })).status, 200);
  assert.equal((await f.submit({ body: { ...body, email: 'sixth@example.org' } })).status, 429);
});
test('sin configuración no llama a Brevo ni muestra éxito', async () => {
  const service = createService({ env: {}, fetchImpl: () => { throw new Error('Must not call'); } });
  assert.deepEqual(await service.subscribe({ body, origin: 'https://vull.example', ip: '192.0.2.1' }), { status: 503, code: 'not_configured' });
});

test('limita a tres solicitudes por correo y día entre distintos orígenes IP', async () => {
  const f = fixture();
  for (let i = 0; i < 3; i++) {
    assert.equal((await f.submit({ ip: `192.0.2.${i + 1}` })).status, 202);
    for (const key of f.values.keys()) if (key.startsWith('vull:pending:')) f.values.delete(key);
  }
  assert.equal((await f.submit({ ip: '192.0.2.20' })).status, 429);
  assert.equal(f.requests.filter(r => r.body).length, 3);
});
test('limita globalmente a cien peticiones por hora con IP y correo distintos', async () => {
  const f = fixture({ contact: { listIds: [42] } });
  for (let i = 0; i < 100; i++) assert.equal((await f.submit({ ip: `192.0.2.${i}`, body: { ...body, email: `visitor${i}@example.org` } })).status, 200);
  assert.equal((await f.submit({ ip: '192.0.2.200', body: { ...body, email: 'over@example.org' } })).status, 429);
});
