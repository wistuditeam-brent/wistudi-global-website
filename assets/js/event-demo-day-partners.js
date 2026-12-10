(() => {
  'use strict';
  const form = document.getElementById('partner-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');
  const submitLabel = button.textContent.trim();
  const referralSelect = form.elements.heard_from;
  const referralOther = form.elements.heard_from_other;
  const referralOtherField = document.getElementById('heard-from-other-field');
  function syncReferralOther() {
    const isOther = referralSelect.value === 'other';
    referralOtherField.hidden = !isOther;
    referralOther.disabled = !isOther;
    referralOther.required = isOther;
    if (!isOther) referralOther.value = '';
  }
  referralSelect.addEventListener('change', syncReferralOther);
  syncReferralOther();
  let sending = false;

  function message(state, text, withEmail = false) {
    status.dataset.state = state;
    status.replaceChildren(document.createTextNode(text));
    if (withEmail) {
      status.append(document.createElement('br'));
      const email = document.createElement('a');
      email.href = 'mailto:partner@wistudi.com';
      email.textContent = 'Email partner@wistudi.com';
      status.append(email);
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    sending = true;
    button.disabled = true;
    button.textContent = 'Submitting your interest…';
    form.setAttribute('aria-busy', 'true');
    message('pending', 'Sending your partner details…');
    const fields = new FormData(form);
    const payload = Object.fromEntries(fields.entries());
    payload.consent = fields.get('consent') === 'on';
    payload.analytics_visit = window.__WS_DEMO_ANALYTICS__?.visit() || '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) {
        throw new Error(data.error || 'We could not submit your details. Please try again or contact the team directly.');
      }
      form.reset();
      syncReferralOther();
      message('success', 'Thank you. Your partner interest has been received. The Wistudi team will contact you to discuss your product and next steps. Showcase participation is agreed after review.' + (data.confirmation_email_accepted ? '' : ' Your details are saved, but we could not send the confirmation email.'));
      status.focus({ preventScroll: true });
    } catch (error) {
      message('error', error.name === 'AbortError'
        ? 'The request took longer than expected. Please try again or contact the team directly.'
        : error.message || 'Please try again or contact the team directly.', true);
      status.focus({ preventScroll: true });
    } finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.textContent = submitLabel;
      form.removeAttribute('aria-busy');
    }
  });
})();
