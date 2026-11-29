const { createService, respond } = require('../../lib/newsletter-server.cjs');
module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return respond(res, 405, { code: 'method' }); }
  if (!String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return respond(res, 415, { code: 'invalid' });
  if (Number(req.headers['content-length']) > 2048) return respond(res, 413, { code: 'invalid' });
  // Vercel overwrites x-vercel-forwarded-for. Do not trust arbitrary client x-forwarded-for.
  const trusted = req.headers['x-vercel-forwarded-for'];
  const ip = typeof trusted === 'string' ? trusted.split(',')[0].trim() : null;
  const result = await createService().subscribe({ body: req.body, origin: req.headers.origin, ip });
  if (result.status === 429) res.setHeader('Retry-After', '600');
  return respond(res, result.status, { code: result.code });
};
