// Gated email sender — Resend REST API via `fetch`, no SDK dependency.
// Degrades gracefully: unconfigured → skipped (no network call), any
// network/API failure is caught and returned, never thrown. Never logs
// `to`/`subject`/`html`/`text` (may contain PII / user content).

export function hasEmail(): boolean {
  return Boolean(process.env.RESEND_API_KEY) && Boolean(process.env.EMAIL_FROM);
}

export interface SendEmailArgs {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface SendEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Send an email via the Resend REST API. Returns `{ sent: false, skipped: true }`
 * without attempting a network call when `RESEND_API_KEY` / `EMAIL_FROM` aren't
 * both configured. Never throws — network/API errors are caught and reported
 * via `{ sent: false, error }`.
 */
export async function sendEmail(args: SendEmailArgs): Promise<SendEmailResult> {
  if (!hasEmail()) return { sent: false, skipped: true };

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: args.to,
        subject: args.subject,
        html: args.html,
        text: args.text,
      }),
    });

    if (!res.ok) {
      return { sent: false, error: `Resend API responded with ${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : 'Unknown email error' };
  }
}
