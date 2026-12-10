(() => {
  'use strict';
  const form = document.getElementById('attendee-form');
  if (!form) return;
  const locale = document.documentElement.lang === 'vi' ? 'vi' : 'en';
  const copy = locale === 'vi' ? {
    sessions: 'Vui lòng chọn trọn buổi hoặc ít nhất một phiên trình diễn.',
    emailLink: 'Gửi email đến partner@wistudi.com',
    submitting: 'Đang đăng ký…', pending: 'Đang gửi thông tin đăng ký…',
    failure: 'Chưa thể hoàn tất đăng ký. Vui lòng thử lại hoặc liên hệ đội ngũ sự kiện.',
    timeout: 'Yêu cầu mất nhiều thời gian hơn dự kiến. Vui lòng thử lại hoặc liên hệ đội ngũ sự kiện.',
    success: 'Cảm ơn bạn đã đăng ký Wistudi Demo Day 2026. Link tham gia sẽ được gửi qua email khi gần đến ngày 17/12. Hẹn gặp bạn lúc 14:00 giờ Việt Nam (GMT+7).',
    confirmationWarning: ' Đăng ký đã được lưu nhưng email xác nhận chưa thể gửi. Wistudi vẫn có thông tin đăng ký của bạn.',
    required: 'Vui lòng điền trường này.', email: 'Vui lòng nhập địa chỉ email hợp lệ.',
    consent: 'Vui lòng đồng ý để Wistudi liên hệ về sự kiện và nhu cầu đã chọn.'
  } : {
    sessions: 'Please select the full event or at least one demonstration.',
    emailLink: 'Email partner@wistudi.com',
    submitting: 'Registering…', pending: 'Sending your registration…',
    failure: 'We could not complete your registration. Please try again or contact the event team.',
    timeout: 'The request took longer than expected. Please try again or contact the event team.',
    success: 'Thank you for registering for Wistudi Demo Day 2026. Your joining link will be sent by email closer to 17 December. We look forward to seeing you at 14:00 Vietnam time (GMT+7).',
    confirmationWarning: ' Your registration is saved, but we could not send the confirmation email. Wistudi still has your registration.',
    required: 'Please complete this field.', email: 'Please enter a valid email address.',
    consent: 'Please agree that Wistudi may contact you about the event and your selected enquiry.'
  };
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');
  const submitLabel = button.textContent.trim();
  const sessionInputs = [...form.querySelectorAll('input[name="sessions"]')];
  const fullEvent = sessionInputs.find(input => input.value === 'full-event');
  let sending = false;

  function validateSessions() {
    sessionInputs[0].setCustomValidity(sessionInputs.some(input => input.checked)
      ? '' : copy.sessions);
  }
  sessionInputs.forEach(input => input.addEventListener('change', () => {
    if (input.checked && input === fullEvent) sessionInputs.forEach(other => { if (other !== fullEvent) other.checked = false; });
    else if (input.checked) fullEvent.checked = false;
    validateSessions();
  }));
  validateSessions();
  form.addEventListener('invalid', event => {
    const input = event.target;
    if (input.name === 'sessions') return;
    if (input.validity.valueMissing) input.setCustomValidity(input.name === 'consent' ? copy.consent : copy.required);
    else if (input.validity.typeMismatch && input.type === 'email') input.setCustomValidity(copy.email);
  }, true);
  const clearValidity = event => {
    if (event.target.name !== 'sessions' && typeof event.target.setCustomValidity === 'function') event.target.setCustomValidity('');
  };
  form.addEventListener('input', clearValidity);
  form.addEventListener('change', clearValidity);

  function message(state, text, withEmail = false) {
    status.dataset.state = state;
    status.replaceChildren(document.createTextNode(text));
    if (withEmail) {
      status.append(document.createElement('br'));
      const email = document.createElement('a');
      email.href = 'mailto:partner@wistudi.com';
      email.textContent = copy.emailLink;
      status.append(email);
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    validateSessions();
    if (sending || !form.reportValidity()) return;
    sending = true;
    button.disabled = true;
    button.textContent = copy.submitting;
    form.setAttribute('aria-busy', 'true');
    message('pending', copy.pending);
    const fields = new FormData(form);
    const payload = Object.fromEntries(fields.entries());
    payload.locale = locale;
    payload.sessions = fields.getAll('sessions');
    payload.interests = fields.getAll('interests');
    payload.follow_up = fields.get('follow_up') === 'on';
    payload.consent = fields.get('consent') === 'on';
    payload.analytics_visit = window.__WS_DEMO_ANALYTICS__?.visit() || '';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'Accept-Language': locale },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok !== true) throw new Error(data.error || copy.failure);
      form.reset();
      validateSessions();
      message('success', copy.success + (data.confirmation_email_accepted ? '' : copy.confirmationWarning));
      status.focus({ preventScroll: false });
    } catch (error) {
      message('error', error.name === 'AbortError'
        ? copy.timeout
        : error.message || copy.failure, true);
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
