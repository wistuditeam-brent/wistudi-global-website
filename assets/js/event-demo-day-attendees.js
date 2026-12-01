(() => {
  'use strict';
  const form = document.getElementById('attendee-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');
  const submitLabel = button.textContent.trim();
  const sessionInputs = [...form.querySelectorAll('input[name="sessions"]')];
  const fullEvent = sessionInputs.find(input => input.value === 'full-event');
  let sending = false;

  function validateSessions() {
    sessionInputs[0].setCustomValidity(sessionInputs.some(input => input.checked)
      ? '' : 'Please select the full event or at least one demonstration.');
  }
  sessionInputs.forEach(input => input.addEventListener('change', () => {
    if (input.checked && input === fullEvent) sessionInputs.forEach(other => { if (other !== fullEvent) other.checked = false; });
    else if (input.checked) fullEvent.checked = false;
    validateSessions();
  }));
  validateSessions();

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

  form.addEventListener('submit', async event => {
    event.preventDefault();
    validateSessions();
    if (sending || !form.reportValidity()) return;
    sending = true;
    button.disabled = true;
    button.textContent = 'Registering…';
    form.setAttribute('aria-busy', 'true');
    message('pending', 'Sending your registration…');
    const fields = new FormData(form);
    const payload = Object.fromEntries(fields.entries());
    payload.sessions = fields.getAll('sessions');
    payload.interests = fields.getAll('interests');
    payload.follow_up = fields.get('follow_up') === 'on';
    payload.consent = fields.get('consent') === 'on';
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
      if (!response.ok || data.ok !== true) throw new Error(data.error || 'We could not complete your registration. Please try again or contact the event team.');
      form.reset();
      validateSessions();
      message('success', 'Thank you for registering for Wistudi Demo Day 2026. Your joining link will be sent by email closer to 17 December. We look forward to seeing you at 14:00 Vietnam time (GMT+7).');
      status.focus({ preventScroll: false });
    } catch (error) {
      message('error', error.name === 'AbortError'
        ? 'The request took longer than expected. Please try again or contact the event team.'
        : error.message || 'Please try again or contact the event team.', true);
      status.focus({ preventScroll: false });
    } finally {
      clearTimeout(timeout);
      sending = false;
      button.disabled = false;
      button.textContent = submitLabel;
      form.removeAttribute('aria-busy');
    }
  });
})();
