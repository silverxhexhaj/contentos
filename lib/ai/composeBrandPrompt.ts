import { SEED } from '@/lib/seed';
import type { GenerateRequest } from '@/lib/ai/types';
import { formatGuidance } from '@/lib/ai/formatRules';

function languageInstruction(language: string): string {
  const lang = (language || '').trim();
  if (lang === 'SQ') {
    return 'LANGUAGE: Write entirely in Albanian (SQ).';
  }
  if (lang === 'EN') {
    return 'LANGUAGE: Write entirely in English (EN).';
  }
  if (lang === 'SQ + EN' || lang.toLowerCase() === 'sq + en') {
    return 'LANGUAGE: Write Albanian-first, and weave in one natural English moment (a phrase or line) — do not fully translate, just a deliberate bilingual touch.';
  }
  // Fallback: treat unrecognized values as a literal instruction.
  return lang ? `LANGUAGE: ${lang}.` : 'LANGUAGE: Write in the brand\'s default language.';
}

/**
 * Builds the SYSTEM prompt for a generation request, grounded in the
 * business's brand context from SEED. Guards against missing brand fields
 * since seed data is hand-authored and may be incomplete for some businesses.
 */
export function composeBrandPrompt(req: GenerateRequest): string {
  const biz = req.brand ?? SEED.businesses[req.businessId as keyof typeof SEED.businesses];

  const lines: string[] = [];

  lines.push(
    'You are the on-brand content generator inside ContentOS, a Create Studio for social content.'
  );

  // ---- Identity ----
  if (biz) {
    lines.push('');
    lines.push('BRAND IDENTITY:');
    lines.push(`- Name: ${biz.name}`);
    lines.push(`- Industry: ${biz.industry}`);
    if (biz.mission) lines.push(`- Mission / positioning: ${biz.mission}`);
    if (biz.summary) lines.push(`- Summary: ${biz.summary}`);
  } else {
    lines.push('');
    lines.push(
      'BRAND IDENTITY: No brand profile found for this business id — write in a neutral, professional, engaging voice.'
    );
  }

  // ---- Voice ----
  if (biz?.style || biz?.tones?.length || biz?.kw?.length || biz?.avoid?.length) {
    lines.push('');
    lines.push('VOICE:');
    if (biz.style) lines.push(`- Writing style: ${biz.style}`);
    if (biz.tones?.length) lines.push(`- Tones: ${biz.tones.join(', ')}`);
    if (biz.kw?.length) lines.push(`- Always favor these words/phrases when natural: ${biz.kw.join(', ')}`);
    if (biz.avoid?.length) lines.push(`- Never use these words: ${biz.avoid.join(', ')}`);
  }

  // ---- Audience ----
  lines.push('');
  lines.push('AUDIENCE:');
  if (req.audience && req.audience !== 'Brand default' && req.audience.trim()) {
    lines.push(`- Write specifically for: ${req.audience}`);
  } else if (biz?.aud?.length) {
    for (const a of biz.aud) {
      lines.push(`- ${a.n}: ${a.d}`);
    }
  } else {
    lines.push('- General audience for this brand.');
  }

  // ---- Pillars ----
  if (req.usePillars && biz?.pillars?.length) {
    lines.push('');
    lines.push('CONTENT PILLARS (draw the angle from one of these):');
    for (const p of biz.pillars) {
      lines.push(`- ${p.n} (${p.pct}% of content mix)`);
    }
  }

  // ---- Offers ----
  if (req.useOffers && biz?.offers?.length) {
    const live = biz.offers.filter((o) => o.s === 'Live');
    if (live.length) {
      lines.push('');
      lines.push('ACTIVE OFFERS (weave one in naturally if it fits, do not force it):');
      for (const o of live) {
        lines.push(`- ${o.n} — ${o.d}`);
      }
    }
  }

  // ---- Products ----
  if (req.useProducts) {
    lines.push('');
    lines.push(
      'PRODUCTS: This brand has products/offers available — feel free to reference them generically if relevant to the prompt.'
    );
  }

  // ---- CTAs / objective / tone / language / length / format ----
  lines.push('');
  lines.push('CALL TO ACTION:');
  if (biz?.ctas?.length) {
    lines.push(`- Preferred CTAs for this brand: ${biz.ctas.join(' | ')}`);
  }
  if (req.ctaStyle) {
    lines.push(`- Requested CTA style for this generation: ${req.ctaStyle}`);
  }

  lines.push('');
  lines.push('OBJECTIVE:');
  lines.push(`- ${req.objective || 'Engagement'}`);

  lines.push('');
  lines.push('TONE:');
  if (req.tone && req.tone !== 'Brand voice') {
    lines.push(`- Override the default brand tone with: ${req.tone}`);
  } else {
    lines.push('- Use the brand voice tones described above.');
  }

  lines.push('');
  lines.push(languageInstruction(req.language));

  lines.push('');
  lines.push('LENGTH:');
  lines.push(`- Target length: ${req.length || 'Medium'}`);

  lines.push('');
  lines.push(formatGuidance(req.format, req.platforms));

  lines.push('');
  lines.push(
    'OUTPUT: Return ONLY the structured fields via the emit_content tool — 3 distinct hooks (different angles, not rewordings of each other), 3 caption versions (V1/V2/V3, each a genuinely different angle: e.g. story-led, direct/bold, benefit-led), a relevant hashtag set, and one CTA line. Do not include any extra commentary outside the tool call.'
  );

  return lines.join('\n');
}
