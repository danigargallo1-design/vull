'use strict';
const { createHash, randomUUID } = require('node:crypto');
const { CONSENT_VERSION, CONSENT_TEXT, PURPOSE, validateRequest } = require('./newsletter.cjs');
const REQUIRED = ['BREVO_API_KEY', 'BREVO_LIST_ID', 'BREVO_DOI_TEMPLATE_ID', 'SITE_URL', 'PRIVACY_POLICY_URL', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'];
function configuration(env) {
  const missing = REQUIRED.filter(name => !env[name]);
  if (missing.length) throw new Error('Configuration missing');
  const listId = Number(env.BREVO_LIST_ID), templateId = Number(env.BREVO_DOI_TEMPLATE_ID);
  if (![listId, templateId].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error('Invalid IDs');
  const site = new URL(env.SITE_URL), privacy = new URL(env.PRIVACY_POLICY_URL), redis = new URL(env.UPSTASH_REDIS_REST_URL);
  if ([site, privacy, redis].some(url => url.protocol !== 'https:' || url.username || url.password) || site.pathname !== '/' || site.search || site.hash) throw new Error('Invalid URLs');
  return { listId, templateId, site: site.origin, privacy: privacy.href, redis: redis.origin };
}
function createService({ env = process.env, fetchImpl = fetch, clock = Date.now } = {}) {
  async function redis(command) {
    const response = await fetchImpl(`${configuration(env).redis}/`, {
      method: 'POST', headers: { Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(command), signal: AbortSignal.timeout(5000), redirect: 'error'
    });
    if (!response.ok) throw new Error('Storage unavailable');
    const body = await response.json();
    if (body.error) throw new Error('Storage unavailable');
    return body.result;
  }
  async function brevo(path, payload) {
    const response = await fetchImpl(`https://api.brevo.com/v3${path}`, {
      method: payload ? 'POST' : 'GET', headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      ...(payload ? { body: JSON.stringify(payload) } : {}), signal: AbortSignal.timeout(8000), redirect: 'error'
    });
    if (!payload && response.status === 404) return null;
    if (!response.ok) throw new Error('Brevo unavailable');
    return response.status === 204 || response.status === 201 ? null : response.json();
  }
  const digest = value => createHash('sha256').update(value).digest('hex');
  async function limit(key, maximum, period) {
    const result = await redis(['EVAL', "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", 1, `vull:rate:${key}`, period]);
    return Number(result) <= maximum;
  }
  async function subscribe({ body, origin, ip }) {
    let config;
    try { config = configuration(env); } catch { return { status: 503, code: 'not_configured' }; }
    if (origin !== config.site || typeof ip !== 'string' || !ip) return { status: 403, code: 'forbidden' };
    if (JSON.stringify(body ?? null).length > 2048) return { status: 413, code: 'invalid' };
    const data = validateRequest(body);
    if (!data) return { status: 400, code: 'invalid' };
    const emailKey = digest(data.email);
    let lock;
    const lockKey = `vull:lock:${emailKey}`;
    try {
      if (!await limit(`ip:${digest(ip)}`, 5, 3600) || !await limit('global', 100, 3600)) return { status: 429, code: 'rate_limited' };
      lock = randomUUID();
      if (!await redis(['SET', lockKey, lock, 'NX', 'EX', 60])) return { status: 429, code: 'pending' };
      if (await redis(['GET', `vull:pending:${emailKey}`])) return { status: 429, code: 'pending' };
      if (!await limit(`email:${emailKey}`, 3, 86400)) return { status: 429, code: 'rate_limited' };
      const contact = await brevo(`/contacts/${encodeURIComponent(data.email)}`);
      // Existing contacts are NEVER re-enrolled here, including removed or blacklisted contacts.
      if (contact) return { status: 200, code: contact.emailBlacklisted || !contact.listIds?.includes(config.listId) ? 'blocked' : 'registered' };
      const requestedAt = new Date(clock()).toISOString();
      const requestId = randomUUID();
      const auditKey = `vull:consent:${requestId}`;
      const audit = { email: data.email, requestedAt, consentVersion: CONSENT_VERSION, consentText: CONSENT_TEXT, purpose: PURPOSE, privacyUrl: config.privacy, status: 'requested' };
      // Durable evidence before any email. Pending evidence expires in 30 days; confirmed evidence lives in Brevo attributes.
      await redis(['SET', auditKey, JSON.stringify(audit), 'EX', 2592000]);
      // Keep cooldown even on timeout: Brevo may have accepted the request without returning its response.
      await redis(['SET', `vull:pending:${emailKey}`, requestId, 'EX', 600]);
      await brevo('/contacts/doubleOptinConfirmation', {
        email: data.email, includeListIds: [config.listId], templateId: config.templateId,
        redirectionUrl: `${config.site}/index.html#footer`,
        attributes: { VULL_CONSENT_AT: requestedAt, VULL_CONSENT_VERSION: CONSENT_VERSION, VULL_CONSENT_TEXT: CONSENT_TEXT, VULL_CONSENT_PURPOSE: PURPOSE, VULL_CONSENT_PRIVACY_URL: config.privacy, VULL_CONSENT_ID: requestId }
      });
      await redis(['SET', auditKey, JSON.stringify({ ...audit, status: 'confirmation_requested' }), 'EX', 2592000]);
      return { status: 202, code: 'sent' };
    } catch {
      // No email, provider response, API key, or request body is logged or returned.
      return { status: 503, code: 'temporary' };
    } finally {
      if (lock) {
        try { await redis(['EVAL', "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) else return 0 end", 1, lockKey, lock]); } catch { /* lock expires */ }
      }
    }
  }
  return { subscribe };
}
function respond(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(status).json(body);
}
module.exports = { REQUIRED, configuration, createService, respond };
