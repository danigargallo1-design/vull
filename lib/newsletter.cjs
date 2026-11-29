'use strict';
const CONSENT_VERSION = 'vull-newsletter-2026-11-29-v1';
const CONSENT_TEXT = 'Acepto recibir comunicaciones comerciales de VULL por correo electrónico. He leído y acepto la Política de Privacidad.';
const PURPOSE = 'Novedades, próximos lanzamientos y acceso anticipado a las nuevas colecciones de VULL por correo electrónico.';
function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(email)) return null;
  const local = email.split('@')[0];
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..')) return null;
  return email;
}
function validateRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const email = normalizeEmail(body.email);
  if (!email || body.consent !== true || body.consentVersion !== CONSENT_VERSION || typeof body.website !== 'string' || body.website !== '') return null;
  return { email };
}
module.exports = { CONSENT_VERSION, CONSENT_TEXT, PURPOSE, normalizeEmail, validateRequest };
