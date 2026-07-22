import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * Token cipher — AES-256-GCM encryption at rest for platform access tokens.
 *
 * Stored format (encrypted):  "v1:<iv_b64>:<ct_b64>:<tag_b64>"
 * Stored format (dev, no key): "plain:<token>"
 * Legacy rows (bare value):    returned as-is by decryptToken.
 *
 * Never log the plaintext token or the key material.
 */

const VERSION = 'v1';
const IV_BYTES = 12; // GCM standard nonce length
const KEY_BYTES = 32; // AES-256

let warnedNoKey = false;

/** Parse the TOKEN_ENC_KEY env var. Accepts base64 or hex; must decode to 32 bytes. */
function readKey(): Buffer | null {
  const raw = process.env.TOKEN_ENC_KEY?.trim();
  if (!raw) return null;

  // Try hex first when it looks like hex (64 chars, hex alphabet).
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    const buf = Buffer.from(raw, 'hex');
    if (buf.length === KEY_BYTES) return buf;
  }

  // Otherwise treat as base64 (standard or url-safe).
  const b64 = Buffer.from(raw, 'base64');
  if (b64.length === KEY_BYTES) return b64;

  throw new Error(
    `TOKEN_ENC_KEY must decode to ${KEY_BYTES} bytes (base64 or hex). Got ${b64.length} bytes.`
  );
}

export function hasTokenKey(): boolean {
  return readKey() !== null;
}

export function encryptToken(plain: string): string {
  const key = readKey();
  if (!key) {
    if (!warnedNoKey) {
      warnedNoKey = true;
      console.warn(
        '[tokenCipher] TOKEN_ENC_KEY is unset — platform tokens are stored UNENCRYPTED (plain:). Set TOKEN_ENC_KEY for encryption at rest.'
      );
    }
    return `plain:${plain}`;
  }

  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    VERSION,
    iv.toString('base64'),
    ct.toString('base64'),
    tag.toString('base64'),
  ].join(':');
}

export function decryptToken(stored: string): string {
  if (stored.startsWith(`${VERSION}:`)) {
    const key = readKey();
    if (!key) {
      throw new Error('[tokenCipher] cannot decrypt v1 token — TOKEN_ENC_KEY is unset.');
    }
    const [, ivB64, ctB64, tagB64] = stored.split(':');
    if (!ivB64 || !ctB64 || !tagB64) {
      throw new Error('[tokenCipher] malformed v1 token.');
    }
    const iv = Buffer.from(ivB64, 'base64');
    const ct = Buffer.from(ctB64, 'base64');
    const tag = Buffer.from(tagB64, 'base64');

    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(ct), decipher.final()]);
    return plain.toString('utf8');
  }

  if (stored.startsWith('plain:')) {
    return stored.slice('plain:'.length);
  }

  // Legacy plaintext row written before encryption was added.
  return stored;
}
