// Server-only helper: best-effort fetch of a business website and reduction to
// plain text, used to ground the AI brand-autofill in what's actually on the
// brand's site. Never throws — returns null when the site can't be read so the
// caller can fall back to name/industry-only inference.

const FETCH_TIMEOUT_MS = 8_000;
const DEFAULT_MAX_CHARS = 8_000;

/** Normalize a user-entered site ("ventocaffe.com", "https://x.al/") to a URL. */
export function normalizeSiteUrl(raw: string | undefined | null): string | null {
  const value = (raw ?? '').trim();
  if (!value) return null;
  const withProto = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withProto);
    // Reject obviously non-web hosts (localhost, bare words with no dot).
    if (!url.hostname.includes('.')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Extract the human-readable signal from an HTML document. */
function htmlToText(html: string, maxChars: number): string {
  const parts: string[] = [];

  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  if (title) parts.push(`TITLE: ${decodeEntities(title).trim()}`);

  const metaDesc = html.match(
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  if (metaDesc) parts.push(`DESCRIPTION: ${decodeEntities(metaDesc).trim()}`);

  const ogDesc = html.match(
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
  )?.[1];
  if (ogDesc && ogDesc !== metaDesc) parts.push(`OG: ${decodeEntities(ogDesc).trim()}`);

  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  parts.push(decodeEntities(body).replace(/\s+/g, ' ').trim());

  return parts.join('\n').slice(0, maxChars);
}

/** Decode the handful of HTML entities that survive tag stripping. */
function decodeEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

/**
 * Fetch a website and return its extracted text, or null if it can't be read
 * (bad URL, network error, timeout, non-HTML, non-2xx). Best-effort only.
 */
export async function fetchSiteText(
  rawUrl: string | undefined | null,
  maxChars = DEFAULT_MAX_CHARS
): Promise<string | null> {
  const url = normalizeSiteUrl(rawUrl);
  if (!url) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'user-agent': 'Mozilla/5.0 (compatible; ContentOS-BrandSetup/1.0)',
        accept: 'text/html,application/xhtml+xml',
      },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html') && !contentType.includes('text/plain')) {
      return null;
    }
    const html = await res.text();
    const text = htmlToText(html, maxChars);
    return text.length > 40 ? text : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
