const { configuration, respond } = require('../../lib/newsletter-server.cjs');
const { CONSENT_VERSION } = require('../../lib/newsletter.cjs');
module.exports = function handler(req, res) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return respond(res, 405, { code: 'method' }); }
  try { const config = configuration(process.env); return respond(res, 200, { ready: true, privacyUrl: config.privacy, consentVersion: CONSENT_VERSION }); }
  catch { return respond(res, 503, { ready: false, code: 'not_configured' }); }
};
