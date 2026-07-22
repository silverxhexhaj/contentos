import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { randomBytes } from 'node:crypto';

// A valid 32-byte key (base64) used for the "key configured" tests.
const KEY_B64 = randomBytes(32).toString('base64');

describe('tokenCipher', () => {
  const original = process.env.TOKEN_ENC_KEY;

  afterEach(() => {
    if (original === undefined) delete process.env.TOKEN_ENC_KEY;
    else process.env.TOKEN_ENC_KEY = original;
    vi.resetModules();
    vi.restoreAllMocks();
  });

  describe('with TOKEN_ENC_KEY configured', () => {
    beforeEach(() => {
      process.env.TOKEN_ENC_KEY = KEY_B64;
      vi.resetModules();
    });

    it('hasTokenKey() is true', async () => {
      const { hasTokenKey } = await import('./tokenCipher');
      expect(hasTokenKey()).toBe(true);
    });

    it('round-trips a token', async () => {
      const { encryptToken, decryptToken } = await import('./tokenCipher');
      const plain = 'super-secret-linkedin-token-12345';
      const stored = encryptToken(plain);
      expect(decryptToken(stored)).toBe(plain);
    });

    it('v1: output does not equal or contain the plaintext', async () => {
      const { encryptToken } = await import('./tokenCipher');
      const plain = 'a-recognizable-plaintext-value';
      const stored = encryptToken(plain);
      expect(stored.startsWith('v1:')).toBe(true);
      expect(stored).not.toBe(plain);
      expect(stored.includes(plain)).toBe(false);
    });

    it('produces a fresh IV each call (distinct ciphertexts)', async () => {
      const { encryptToken } = await import('./tokenCipher');
      expect(encryptToken('same')).not.toBe(encryptToken('same'));
    });

    it('throws on a tampered ciphertext', async () => {
      const { encryptToken, decryptToken } = await import('./tokenCipher');
      const stored = encryptToken('tamper-me');
      const parts = stored.split(':');
      // Flip a character in the ciphertext segment.
      const ct = parts[2];
      parts[2] = ct[0] === 'A' ? 'B' + ct.slice(1) : 'A' + ct.slice(1);
      expect(() => decryptToken(parts.join(':'))).toThrow();
    });

    it('passes a bare legacy value through unchanged', async () => {
      const { decryptToken } = await import('./tokenCipher');
      const legacy = 'legacy-plaintext-token-no-prefix';
      expect(decryptToken(legacy)).toBe(legacy);
    });

    it('throws when decrypting under a different key', async () => {
      const { encryptToken, decryptToken } = await import('./tokenCipher');
      const stored = encryptToken('secret-under-key-A');

      // Swap in an independent 32-byte key; readKey() reads env per call, so the
      // GCM auth tag no longer verifies and decryption must fail.
      const otherKey = randomBytes(32).toString('base64');
      expect(otherKey).not.toBe(KEY_B64);
      process.env.TOKEN_ENC_KEY = otherKey;

      expect(() => decryptToken(stored)).toThrow();
    });
  });

  describe('with TOKEN_ENC_KEY unset', () => {
    beforeEach(() => {
      delete process.env.TOKEN_ENC_KEY;
      vi.resetModules();
    });

    it('hasTokenKey() is false', async () => {
      const { hasTokenKey } = await import('./tokenCipher');
      expect(hasTokenKey()).toBe(false);
    });

    it('encryptToken returns a plain:-prefixed value and warns once', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { encryptToken } = await import('./tokenCipher');
      const stored = encryptToken('dev-token');
      expect(stored).toBe('plain:dev-token');
      encryptToken('another'); // should not warn again
      expect(warn).toHaveBeenCalledTimes(1);
    });

    it('decryptToken strips the plain: prefix', async () => {
      const { decryptToken } = await import('./tokenCipher');
      expect(decryptToken('plain:dev-token')).toBe('dev-token');
    });
  });
});
