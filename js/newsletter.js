(function () {
  'use strict';
  var footer = document.getElementById('footer');
  if (!footer) return;
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) { if (entry.isIntersecting) { footer.classList.add('is-in'); observer.disconnect(); } });
    }, { threshold: .08 });
    observer.observe(footer);
  } else footer.classList.add('is-in');
  var form = document.getElementById('vf-form'), email = document.getElementById('vf-email'), consent = document.getElementById('vf-consent'), note = document.getElementById('vf-note'), button = form.querySelector('button'), privacy = document.getElementById('vf-privacy');
  var config = null, busy = false;
  var messages = {
    sent: 'Revisa tu correo. Te hemos enviado un enlace para confirmar tu suscripción.',
    registered: 'Este correo ya está registrado en nuestra newsletter.',
    blocked: 'No podemos activar este correo desde el formulario. Si te diste de baja, tu decisión se mantiene.',
    pending: 'Ya hay una solicitud reciente. Revisa tu correo o vuelve a intentarlo más tarde.',
    rate_limited: 'Has realizado demasiados intentos. Vuelve a intentarlo más tarde.',
    invalid: 'Introduce un correo válido y acepta el consentimiento.',
    temporary: 'No hemos podido procesar tu solicitud. Inténtalo de nuevo más tarde.',
    not_configured: 'La suscripción no está disponible temporalmente. Inténtalo más tarde.'
  };
  function state(text, kind) { note.textContent = text; note.dataset.state = kind || 'error'; }
  async function loadConfig() {
    try {
      var response = await fetch('/api/newsletter/config', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      var value = await response.json();
      var url = new URL(value.privacyUrl);
      if (!value.ready || url.protocol !== 'https:' || value.consentVersion !== 'vull-newsletter-2026-11-29-v1') throw new Error();
      config = value; privacy.href = url.href; privacy.removeAttribute('aria-disabled');
      button.disabled = false; consent.disabled = false; state('', 'initial');
    } catch { state(messages.not_configured); }
  }
  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (busy) return;
    if (!config) { await loadConfig(); if (!config) return; }
    var normalized = email.value.trim().toLowerCase();
    var local = normalized.split('@')[0];
    email.value = normalized;
    var valid = normalized.length <= 254 && local.length <= 64 && !local.startsWith('.') && !local.endsWith('.') && !local.includes('..') && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(normalized);
    email.setAttribute('aria-invalid', String(!valid)); consent.setAttribute('aria-invalid', String(!consent.checked));
    if (!valid) { state('Introduce un correo electrónico válido.'); email.focus(); return; }
    if (!consent.checked) { state('Debes aceptar recibir comunicaciones comerciales para continuar.'); consent.focus(); return; }
    busy = true; button.disabled = true; form.setAttribute('aria-busy', 'true'); state('Enviando información…', 'sending');
    try {
      var response = await fetch('/api/newsletter/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email: normalized, consent: true, consentVersion: config.consentVersion, website: form.elements.website.value }), signal: AbortSignal.timeout(55000)
      });
      var result = await response.json();
      // A success display requires both the expected HTTP status and explicit provider-processed code.
      if (response.status === 202 && result.code === 'sent') { state(messages.sent, 'sent'); email.value = ''; consent.checked = false; }
      else state(messages[result.code] || messages.temporary, response.ok ? 'notice' : 'error');
    } catch { state(messages.temporary); }
    finally { busy = false; button.disabled = false; form.removeAttribute('aria-busy'); }
  });
  loadConfig();
})();
