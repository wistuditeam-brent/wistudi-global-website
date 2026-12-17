const EVENT = 'Wistudi Demo Day 2026';

export async function sendDemoDayEmail(env, { to, replyTo, subject, text, html, category, registration }) {
  const key = String(env.RESEND_API_KEY || '').trim();
  if (!key) return false;
  const bytes = new TextEncoder().encode(category + '\0' + JSON.stringify(registration));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `demo-day-2026-${category}-${fingerprint}`
      },
      body: JSON.stringify({
        from: env.EVENTS_FROM_EMAIL || env.CONTACT_FROM_EMAIL || 'Wistudi Events <events@send.wistudi.com>',
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject: `${EVENT} — ${subject}`,
        text,
        ...(html ? { html } : {}),
        tags: [{ name: 'category', value: category }]
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      console.error('Demo Day email API rejected', category, response.status);
      return false;
    }
    const result = await response.json().catch(() => ({}));
    return Boolean(result.id);
  } catch (error) {
    console.error('Demo Day email API unavailable', category, error?.name || 'error');
    return false;
  }
}
