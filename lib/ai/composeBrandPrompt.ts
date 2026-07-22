import type { GenerateRequest } from '@/lib/ai/types';
import { formatGuidance } from '@/lib/ai/formatRules';
import {
  formatNeedsFrames,
  formatNeedsSlides,
  formatNeedsThread,
  formatNeedsVideo,
} from '@/lib/packages/structured';

function languageInstruction(language: string): string {
  const lang = (language || '').trim();
  if (lang === 'SQ') return 'LANGUAGE: Write entirely in Albanian (SQ).';
  if (lang === 'EN') return 'LANGUAGE: Write entirely in English (EN).';
  if (lang === 'SQ + EN' || lang.toLowerCase() === 'sq + en') {
    return 'LANGUAGE: Write Albanian-first, and weave in one natural English moment (a phrase or line) — do not fully translate, just a deliberate bilingual touch.';
  }
  return lang ? `LANGUAGE: ${lang}.` : "LANGUAGE: Write in the brand's default language.";
}

function creativityInstruction(creativity: number): string {
  const c = Number.isFinite(creativity) ? creativity : 50;
  if (c <= 33) {
    return 'CREATIVITY: Low — stay close to proven, safe angles. Prioritize clarity over surprise; no experimental structures.';
  }
  if (c <= 66) {
    return 'CREATIVITY: Balanced — solid proven angles with one fresh twist. Familiar structure, an unexpected detail or framing.';
  }
  return 'CREATIVITY: High — take real swings. Unexpected angles, bold openings, pattern breaks. Still on-brand, never generic.';
}

const HOOK_FRAMEWORKS =
  'HOOK FRAMEWORKS (pick 3 DIFFERENT ones — one per hook):\n' +
  '- Curiosity gap: open a loop the reader must resolve ("The one step everyone skips…").\n' +
  '- Contrarian: challenge a common belief the audience holds ("You don\'t need X to…").\n' +
  '- Specific result / stat-shock: lead with a concrete number or outcome ("90 minutes a day. 3 brands.").\n' +
  '- Story-open: drop into a scene mid-action ("Saturday, 7:40am. First cup from Thursday\'s roast.").\n' +
  '- Direct value / listicle: promise a concrete payoff ("3 steps to a better morning brew.").\n' +
  '- Pain-point mirror: name the exact frustration in the reader\'s words ("Still waiting 15 minutes for the iron to heat up?").';

/** Skill-specific instruction overlays keyed by skill name. */
export function skillInstruction(skill?: string | null): string | null {
  if (!skill?.trim()) return null;
  const name = skill.trim().toLowerCase();
  const map: Record<string, string> = {
    'viral hook writer':
      'SKILL FOCUS — Viral Hook Writer: prioritize scroll-stopping first lines. Hooks must be specific, tension-rich, and platform-native. Captions exist to pay off the hook.',
    'instagram caption writer':
      'SKILL FOCUS — Instagram Caption Writer: Instagram-native structure (hook line, short body beats, soft CTA). Include altText. Hashtags at the end (6–10).',
    'linkedin thought leadership':
      'SKILL FOCUS — LinkedIn Thought Leadership: first-person insight, generous whitespace, substance over cleverness, discussion CTA. 0–3 hashtags max.',
    'x thread generator':
      'SKILL FOCUS — X Thread Generator: emit a numbered thread[] (6–10 posts), each under 280 chars. Post 1 must work standalone.',
    'carousel creator':
      'SKILL FOCUS — Carousel Creator: emit slides[] with cover hook, 4–6 content slides, final CTA slide. Each slide has headline + body.',
    'story sequence creator':
      'SKILL FOCUS — Story Sequence Creator: emit frames[] (3–6), one line each, with stickerHint where useful.',
    'short-form video script writer':
      'SKILL FOCUS — Short-Form Video Script: emit video{} with hook, valueBeats, cta, onScreenText, shotList, spokenScript.',
    'video storyboard creator':
      'SKILL FOCUS — Video Storyboard: emit video{} with detailed shotList and onScreenText for every beat.',
    'content repurposer':
      'SKILL FOCUS — Content Repurposer: produce genuinely different variants[] per selected platform — not the same caption pasted everywhere.',
    'hashtag researcher':
      'SKILL FOCUS — Hashtag Researcher: prioritize a strong, tiered hashtag set (reach + niche + brand).',
    'cta optimizer':
      'SKILL FOCUS — CTA Optimizer: make the cta field exceptionally strong and objective-aligned; captions should land on it cleanly.',
    'tone rewriter':
      'SKILL FOCUS — Tone Rewriter: lean hard into the requested tone while staying on-brand.',
    'grammar & clarity editor':
      'SKILL FOCUS — Grammar & Clarity: prioritize clarity, rhythm, and correctness in the requested language.',
    'educational content creator':
      'SKILL FOCUS — Educational: teach one clear idea with concrete steps or myths vs truth.',
    'personal brand storyteller':
      'SKILL FOCUS — Personal Brand Storyteller: narrative voice, vulnerable specificity, lesson at the end.',
    'business promo writer':
      'SKILL FOCUS — Business Promo: value-first promotion that never reads like a hard ad.',
    'offer promotion post generator':
      'SKILL FOCUS — Offer Promo: urgency + clarity for a live offer without spam energy.',
    'product launch post creator':
      'SKILL FOCUS — Product Launch: teaser energy, clear product value, soft launch CTA.',
    'testimonial post generator':
      'SKILL FOCUS — Testimonial: social-proof framing; quote energy without fabricating claims.',
    'image prompt generator':
      'SKILL FOCUS — Image Prompt Generator: fill visualDirection with a rich art-direction brief matching brand colors/style; still emit full copy.',
  };

  // Fuzzy match by included skill name
  for (const [key, value] of Object.entries(map)) {
    if (name.includes(key) || key.includes(name)) return value;
  }
  return `SKILL FOCUS — ${skill}: apply this skill's specialty while still returning the full structured payload.`;
}

function structuredOutputRequirements(format: string, platforms: string[]): string {
  const lines: string[] = [
    'STRUCTURED OUTPUT REQUIREMENTS:',
    '- Always emit hooks (exactly 3), captions (v1/v2/v3), hashtags, cta, altText, visualDirection via the emit_content tool.',
  ];

  if (formatNeedsSlides(format)) {
    lines.push(
      '- Also emit slides[] (cover + 4–6 content slides + CTA slide). Each item: { index, headline, body, visualDirection }.'
    );
  }
  if (formatNeedsFrames(format)) {
    lines.push(
      '- Also emit frames[] (3–6). Each item: { index, text, stickerHint?, visualDirection? }.'
    );
  }
  if (formatNeedsThread(format)) {
    lines.push(
      '- Also emit thread[] (6–10). Each item: { index, text } with text under 280 characters.'
    );
  }
  if (formatNeedsVideo(format)) {
    lines.push(
      '- Also emit video: { hook, valueBeats[], cta, onScreenText[], shotList[], spokenScript }.'
    );
  }

  if (platforms.length > 1) {
    lines.push(
      `- Emit variants[] with one object per platform (${platforms.join(', ')}). Each variant must be genuinely adapted (not identical copy): { platform, hook, caption, hashtags, cta, altText }. Include slides/frames/thread/video on the variant when the format needs them.`
    );
  } else if (platforms.length === 1) {
    lines.push(
      `- Emit variants[] with a single object for platform "${platforms[0]}" matching the primary caption.`
    );
  }

  return lines.join('\n');
}

/**
 * Builds the SYSTEM prompt for a generation request, grounded in the
 * business's brand context supplied with the request (preferably from DB).
 */
export function composeBrandPrompt(req: GenerateRequest): string {
  const biz = req.brand;
  if (!biz) {
    throw new Error('Brand context is required to generate content.');
  }

  const lines: string[] = [];

  lines.push(
    'You are the on-brand content generator inside ContentOS. Produce a complete content package — not a generic caption.'
  );

  const instructions = (biz.instructions ?? [])
    .map((r) => r.trim())
    .filter((r) => r.length > 0)
    .slice(0, 15);
  if (instructions.length) {
    lines.push('');
    lines.push(
      'NON-NEGOTIABLE STANDING RULES (the brand set these — follow every one, on every generation):'
    );
    for (const rule of instructions) lines.push(`- ${rule}`);
  }

  lines.push('');
  lines.push('BRAND IDENTITY:');
  lines.push(`- Name: ${biz.name}`);
  lines.push(`- Industry: ${biz.industry}`);
  if (biz.mission) lines.push(`- Mission / positioning: ${biz.mission}`);
  if (biz.summary) lines.push(`- Summary: ${biz.summary}`);

  if (biz.style || biz.tones?.length || biz.kw?.length || biz.avoid?.length) {
    lines.push('');
    lines.push('VOICE:');
    if (biz.style) lines.push(`- Writing style: ${biz.style}`);
    if (biz.tones?.length) lines.push(`- Tones: ${biz.tones.join(', ')}`);
    if (biz.kw?.length) lines.push(`- Always favor these words/phrases when natural: ${biz.kw.join(', ')}`);
    if (biz.avoid?.length) lines.push(`- Never use these words: ${biz.avoid.join(', ')}`);
  }

  const examples = (biz.examples ?? []).filter((e) => e && e.trim()).slice(0, 3);
  if (examples.length) {
    lines.push('');
    lines.push(
      'VOICE EXAMPLES — real posts this brand loved. Study their rhythm, sentence length, formatting, emoji use and energy, then write NEW content that sounds like the same person wrote it. Never copy phrases or reuse their topics:'
    );
    examples.forEach((ex, i) => {
      lines.push(`--- Example ${i + 1} ---`);
      lines.push(ex.trim());
    });
    lines.push('--- End of examples ---');
  }

  const contextNotes = biz.contextNotes?.trim();
  if (contextNotes) {
    lines.push('');
    lines.push('BRAND CONTEXT (everything the brand told us about themselves):');
    lines.push(contextNotes);
  }

  lines.push('');
  lines.push('AUDIENCE:');
  if (req.audience && req.audience !== 'Brand default' && req.audience.trim()) {
    lines.push(`- Write specifically for: ${req.audience}`);
  } else if (biz.aud?.length) {
    for (const a of biz.aud) lines.push(`- ${a.n}: ${a.d}`);
  } else {
    lines.push('- General audience for this brand.');
  }

  if (req.usePillars && biz.pillars?.length) {
    lines.push('');
    lines.push('CONTENT PILLARS (draw the angle from one of these):');
    for (const p of biz.pillars) lines.push(`- ${p.n} (${p.pct}% of content mix)`);
  }

  if (req.useOffers && biz.offers?.length) {
    const live = biz.offers.filter((o) => o.s === 'Live');
    if (live.length) {
      lines.push('');
      lines.push('ACTIVE OFFERS (weave one in naturally if it fits, do not force it):');
      for (const o of live) lines.push(`- ${o.n} — ${o.d}`);
    }
  }

  if (req.useProducts) {
    lines.push('');
    lines.push(
      'PRODUCTS: This brand has products/offers available — feel free to reference them generically if relevant to the prompt.'
    );
  }

  if (req.attachments?.length) {
    lines.push('');
    lines.push('ATTACHMENTS / REFERENCES (ground the package in these):');
    for (const a of req.attachments) {
      lines.push(`- ${a.kind}${a.note ? `: ${a.note}` : ''}${a.url ? ` (${a.url})` : ''}`);
    }
  }

  if (req.clientFeedback?.trim()) {
    lines.push('');
    lines.push('CLIENT FEEDBACK TO ADDRESS IN THIS REVISION:');
    lines.push(req.clientFeedback.trim());
  }

  const skillLine = skillInstruction(req.skill);
  if (skillLine) {
    lines.push('');
    lines.push(skillLine);
  }

  lines.push('');
  lines.push('CALL TO ACTION:');
  if (biz.ctas?.length) lines.push(`- Preferred CTAs for this brand: ${biz.ctas.join(' | ')}`);
  if (req.ctaStyle) lines.push(`- Requested CTA style for this generation: ${req.ctaStyle}`);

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
  lines.push(creativityInstruction(req.creativity));

  lines.push('');
  lines.push(HOOK_FRAMEWORKS);

  lines.push('');
  lines.push(formatGuidance(req.format, req.platforms));

  lines.push('');
  lines.push(structuredOutputRequirements(req.format, req.platforms));

  lines.push('');
  lines.push(
    'QUALITY BAR: Specific > generic. Sound like the brand examples. No AI-sounding filler. Platform rules are non-negotiable. Return ONLY via the emit_content tool.'
  );

  return lines.join('\n');
}
