import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ENV_KEYS = ['RESEND_API_KEY', 'EMAIL_FROM'] as const;

describe('notify/email', () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of ENV_KEYS) {
      saved[k] = process.env[k];
      delete process.env[k];
    }
    vi.resetModules();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
    vi.resetModules();
    vi.restoreAllMocks();
  });

  function configureAll() {
    process.env.RESEND_API_KEY = 're_test_key';
    process.env.EMAIL_FROM = 'noreply@example.com';
  }

  describe('hasEmail', () => {
    it('is false when both vars are unset', async () => {
      const { hasEmail } = await import('./email');
      expect(hasEmail()).toBe(false);
    });

    it('is false when only RESEND_API_KEY is set', async () => {
      process.env.RESEND_API_KEY = 're_test_key';
      const { hasEmail } = await import('./email');
      expect(hasEmail()).toBe(false);
    });

    it('is false when only EMAIL_FROM is set', async () => {
      process.env.EMAIL_FROM = 'noreply@example.com';
      const { hasEmail } = await import('./email');
      expect(hasEmail()).toBe(false);
    });

    it('is true when both vars are set', async () => {
      configureAll();
      const { hasEmail } = await import('./email');
      expect(hasEmail()).toBe(true);
    });
  });

  describe('sendEmail', () => {
    it('returns skipped (no fetch attempted) when unconfigured', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const { sendEmail } = await import('./email');

      const result = await sendEmail({
        to: 'user@example.com',
        subject: 'Hi',
        html: '<p>hi</p>',
      });

      expect(result).toEqual({ sent: false, skipped: true });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('returns sent:true on a successful Resend response', async () => {
      configureAll();
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ id: 'email-1' }), { status: 200 })
      );
      const { sendEmail } = await import('./email');

      const result = await sendEmail({
        to: 'user@example.com',
        subject: 'Hi',
        html: '<p>hi</p>',
      });

      expect(result).toEqual({ sent: true });
    });

    it('returns an error (never throws) on a non-OK Resend response', async () => {
      configureAll();
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response('bad request', { status: 400 })
      );
      const { sendEmail } = await import('./email');

      const result = await sendEmail({
        to: 'user@example.com',
        subject: 'Hi',
        html: '<p>hi</p>',
      });

      expect(result.sent).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('returns an error (never throws) when fetch rejects', async () => {
      configureAll();
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('network down'));
      const { sendEmail } = await import('./email');

      const result = await sendEmail({
        to: 'user@example.com',
        subject: 'Hi',
        html: '<p>hi</p>',
      });

      expect(result).toEqual({ sent: false, error: 'network down' });
    });
  });
});
