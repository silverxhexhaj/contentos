import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { buildCheckoutParams, hasStripe, verifyStripeSignature } from '@/lib/billing/stripe';

const ORIGINAL_ENV = { ...process.env };

function resetEnv() {
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_PRICE_ID;
  delete process.env.STRIPE_WEBHOOK_SECRET;
  delete process.env.APP_URL;
}

beforeEach(resetEnv);
afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe('hasStripe', () => {
  it('is false when neither key is set', () => {
    expect(hasStripe()).toBe(false);
  });

  it('is false when only the secret key is set', () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    expect(hasStripe()).toBe(false);
  });

  it('is false when only the price id is set', () => {
    process.env.STRIPE_PRICE_ID = 'price_123';
    expect(hasStripe()).toBe(false);
  });

  it('is true when both are set', () => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    process.env.STRIPE_PRICE_ID = 'price_123';
    expect(hasStripe()).toBe(true);
  });
});

describe('buildCheckoutParams', () => {
  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    process.env.STRIPE_PRICE_ID = 'price_abc';
    process.env.APP_URL = 'https://app.example.com';
  });

  it('encodes subscription mode, price, quantity and client_reference_id', () => {
    const params = buildCheckoutParams({ userId: 'user-1' });
    expect(params.get('mode')).toBe('subscription');
    expect(params.get('line_items[0][price]')).toBe('price_abc');
    expect(params.get('line_items[0][quantity]')).toBe('1');
    expect(params.get('client_reference_id')).toBe('user-1');
  });

  it('includes success and cancel URLs derived from APP_URL', () => {
    const params = buildCheckoutParams({ userId: 'user-1' });
    expect(params.get('success_url')).toContain('https://app.example.com');
    expect(params.get('cancel_url')).toContain('https://app.example.com');
  });

  it('includes customer_email only when an email is supplied', () => {
    expect(buildCheckoutParams({ userId: 'u' }).has('customer_email')).toBe(false);
    const withEmail = buildCheckoutParams({ userId: 'u', email: 'a@b.com' });
    expect(withEmail.get('customer_email')).toBe('a@b.com');
  });
});

describe('verifyStripeSignature', () => {
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify({ id: 'evt_1', type: 'checkout.session.completed' });
  const timestamp = '1700000000';

  function signedHeader(ts: string, body: string): string {
    const sig = createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex');
    return `t=${ts},v1=${sig}`;
  }

  it('returns true for a correctly computed signature (real HMAC vector)', () => {
    const header = signedHeader(timestamp, payload);
    expect(verifyStripeSignature(payload, header, secret)).toBe(true);
  });

  it('returns false when the signature is tampered', () => {
    const good = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
    const tampered = good.slice(0, -1) + (good.endsWith('0') ? '1' : '0');
    const header = `t=${timestamp},v1=${tampered}`;
    expect(verifyStripeSignature(payload, header, secret)).toBe(false);
  });

  it('returns false when the payload has been altered', () => {
    const header = signedHeader(timestamp, payload);
    expect(verifyStripeSignature(payload + ' ', header, secret)).toBe(false);
  });

  it('returns false when signed with a different secret', () => {
    const header = signedHeader(timestamp, payload);
    expect(verifyStripeSignature(payload, header, 'whsec_other')).toBe(false);
  });

  it('returns false for a malformed header (missing v1)', () => {
    expect(verifyStripeSignature(payload, `t=${timestamp}`, secret)).toBe(false);
  });

  it('returns false for a malformed header (missing t)', () => {
    const sig = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
    expect(verifyStripeSignature(payload, `v1=${sig}`, secret)).toBe(false);
  });

  it('returns false for an empty header', () => {
    expect(verifyStripeSignature(payload, '', secret)).toBe(false);
  });

  it('returns false when v1 is not valid hex of the right length', () => {
    expect(verifyStripeSignature(payload, `t=${timestamp},v1=nothex`, secret)).toBe(false);
  });
});
