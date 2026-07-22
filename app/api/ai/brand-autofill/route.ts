import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type {
  BrandAutofillRequest,
  BrandAutofillResponse,
  BrandProfileDraft,
} from '@/lib/ai/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';
import { fetchSiteText } from '@/lib/ai/siteFetch';

const EMPTY_PROFILE: BrandProfileDraft = {
  summary: '',
  mission: '',
  style: '',
  tones: [],
  colors: [],
  font: '',
  aud: [],
  kw: [],
  avoid: [],
  ctas: [],
  tagGroups: [],
  prompts: [],
  pillars: [],
  offers: [],
};

const EMIT_BRAND_TOOL: Anthropic.Tool = {
  name: 'emit_brand_profile',
  description:
    'Emit the drafted brand profile that ContentOS will use as the AI context for every future generation for this business.',
  input_schema: {
    type: 'object',
    properties: {
      summary: {
        type: 'string',
        description: 'One or two sentences: what the business is and does.',
      },
      mission: {
        type: 'string',
        description: 'Mission / positioning line — the belief behind the brand.',
      },
      style: {
        type: 'string',
        description:
          'Writing-style guidance in 1–2 sentences (rhythm, sentence length, language, formality).',
      },
      tones: {
        type: 'array',
        items: { type: 'string' },
        description: '3–4 single-word voice tones, e.g. "Warm", "Direct".',
      },
      colors: {
        type: 'array',
        items: { type: 'string' },
        description:
          '3–4 brand colors as hex strings (e.g. "#7c5c3e"). Infer from the site if visible, else pick a fitting palette.',
      },
      font: { type: 'string', description: 'Typography suggestion, e.g. "Geist" or "Canela · Geist".' },
      aud: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'string', description: 'Segment name' },
            d: { type: 'string', description: 'One-line description of who they are' },
          },
          required: ['n', 'd'],
        },
        description: '2–3 audience segments.',
      },
      kw: {
        type: 'array',
        items: { type: 'string' },
        description: 'Words/phrases to favor (ALWAYS list). 4–6 items.',
      },
      avoid: {
        type: 'array',
        items: { type: 'string' },
        description: 'Words/phrases to never use (NEVER list). 3–5 items.',
      },
      ctas: {
        type: 'array',
        items: { type: 'string' },
        description: '3 preferred calls-to-action, in the brand\'s language.',
      },
      tagGroups: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'string', description: 'Group name, e.g. "Core"' },
            tags: { type: 'string', description: 'Space-separated hashtags, e.g. "#coffee #tirana"' },
          },
          required: ['n', 'tags'],
        },
        description: '1–2 hashtag groups.',
      },
      prompts: {
        type: 'array',
        items: { type: 'string' },
        description: '3 reusable content prompt ideas tailored to this brand.',
      },
      pillars: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'string', description: 'Pillar name' },
            pct: { type: 'number', description: 'Share of content mix (integer). All pillars sum to 100.' },
          },
          required: ['n', 'pct'],
        },
        description: '3–4 content pillars whose pct values sum to 100.',
      },
      offers: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            n: { type: 'string', description: 'Offer/product name' },
            d: { type: 'string', description: 'Short description incl. price if known' },
            s: { type: 'string', enum: ['Live', 'Draft'], description: 'Status' },
          },
          required: ['n', 'd', 's'],
        },
        description:
          'Up to 3 plausible offers/products. Use ones actually found on the site; otherwise mark realistic drafts as "Draft".',
      },
    },
    required: [
      'summary',
      'mission',
      'style',
      'tones',
      'colors',
      'font',
      'aud',
      'kw',
      'avoid',
      'ctas',
      'tagGroups',
      'prompts',
      'pillars',
      'offers',
    ],
  },
};

function buildSystemPrompt(req: BrandAutofillRequest, siteText: string | null): string {
  const lines: string[] = [
    'You are a senior brand strategist setting up a new brand inside ContentOS, a social-content studio.',
    'Your job: produce a complete, specific, immediately-usable brand profile that the AI will use as context on EVERY future content generation for this business.',
    '',
    'RULES:',
    '- Be concrete and specific to THIS business — never generic filler that could apply to any brand.',
    '- If website content is provided, ground every field in it (real products, real positioning, the language it is written in).',
    '- Match the brand\'s own language for ctas, kw, avoid, tagGroups and prompts (e.g. if the site is Albanian, write those in Albanian).',
    '- pillars pct values MUST sum to exactly 100.',
    '- colors must be valid hex codes.',
    '- Only emit the emit_brand_profile tool call. No prose.',
    '',
    'BUSINESS:',
    `- Name: ${req.name}`,
    `- Industry: ${req.industry}`,
  ];
  if (req.website) lines.push(`- Website: ${req.website}`);
  if (req.description?.trim()) lines.push(`- Notes from the founder: ${req.description.trim()}`);

  if (siteText) {
    lines.push('');
    lines.push('WEBSITE CONTENT (extracted text — use as the primary source of truth):');
    lines.push('"""');
    lines.push(siteText);
    lines.push('"""');
  } else if (req.website) {
    lines.push('');
    lines.push(
      'NOTE: The website could not be read. Infer a realistic profile from the name, industry and notes.'
    );
  }

  return lines.join('\n');
}

function asStringArray(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim())
    .slice(0, max);
}

function normalizeProfile(input: unknown): BrandProfileDraft {
  if (!input || typeof input !== 'object') return EMPTY_PROFILE;
  const o = input as Record<string, unknown>;

  const aud = Array.isArray(o.aud)
    ? o.aud
        .filter((a): a is { n: unknown; d: unknown } => !!a && typeof a === 'object')
        .map((a) => ({ n: String(a.n ?? '').trim(), d: String(a.d ?? '').trim() }))
        .filter((a) => a.n)
        .slice(0, 4)
    : [];

  const tagGroups = Array.isArray(o.tagGroups)
    ? o.tagGroups
        .filter((g): g is { n: unknown; tags: unknown } => !!g && typeof g === 'object')
        .map((g) => ({ n: String(g.n ?? '').trim(), tags: String(g.tags ?? '').trim() }))
        .filter((g) => g.n && g.tags)
        .slice(0, 3)
    : [];

  let pillars = Array.isArray(o.pillars)
    ? o.pillars
        .filter((p): p is { n: unknown; pct: unknown } => !!p && typeof p === 'object')
        .map((p) => ({ n: String(p.n ?? '').trim(), pct: Number(p.pct) }))
        .filter((p) => p.n && Number.isFinite(p.pct) && p.pct > 0)
        .slice(0, 5)
    : [];
  // Re-normalize pct to sum to 100 (model can drift).
  const pctTotal = pillars.reduce((sum, p) => sum + p.pct, 0);
  if (pillars.length && pctTotal > 0 && Math.abs(pctTotal - 100) > 1) {
    pillars = pillars.map((p) => ({ ...p, pct: Math.round((p.pct / pctTotal) * 100) }));
  }

  const offers = Array.isArray(o.offers)
    ? o.offers
        .filter((x): x is { n: unknown; d: unknown; s: unknown } => !!x && typeof x === 'object')
        .map((x) => ({
          n: String(x.n ?? '').trim(),
          d: String(x.d ?? '').trim(),
          s: x.s === 'Live' ? 'Live' : 'Draft',
        }))
        .filter((x) => x.n)
        .slice(0, 4)
    : [];

  const colors = asStringArray(o.colors, 5).filter((c) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(c));

  return {
    summary: typeof o.summary === 'string' ? o.summary.trim() : '',
    mission: typeof o.mission === 'string' ? o.mission.trim() : '',
    style: typeof o.style === 'string' ? o.style.trim() : '',
    tones: asStringArray(o.tones, 5),
    colors,
    font: typeof o.font === 'string' ? o.font.trim() : '',
    aud,
    kw: asStringArray(o.kw, 8),
    avoid: asStringArray(o.avoid, 6),
    ctas: asStringArray(o.ctas, 5),
    tagGroups,
    prompts: asStringArray(o.prompts, 5),
    pillars,
    offers,
  };
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: BrandAutofillRequest | undefined;
  try {
    body = (await req.json()) as BrandAutofillRequest;

    if (!body?.name?.trim() || !body?.industry?.trim()) {
      return NextResponse.json({ error: 'name and industry are required' }, { status: 400 });
    }

    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      const res: BrandAutofillResponse = { profile: EMPTY_PROFILE, sourced: false, error: 'unavailable' };
      return NextResponse.json(res);
    }

    const siteText = body.website ? await fetchSiteText(body.website) : null;

    const client = createClient();
    const model = resolveModel('').modelId; // default model — this is a setup task, not user-selected
    const system = buildSystemPrompt(body, siteText);

    const response = await client.messages.create({
      model,
      max_tokens: 2048,
      system,
      messages: [
        {
          role: 'user',
          content:
            'Draft the complete brand profile for this business and emit it via emit_brand_profile.',
        },
      ],
      tools: [EMIT_BRAND_TOOL],
      tool_choice: { type: 'tool', name: 'emit_brand_profile' },
    });

    const cost = recordUsage('brand-autofill', model, response.usage);
    await recordUserUsage(supabase, cost, user.id);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) {
      const res: BrandAutofillResponse = { profile: EMPTY_PROFILE, sourced: false, error: 'failed' };
      return NextResponse.json(res);
    }

    const res: BrandAutofillResponse = {
      profile: normalizeProfile(toolUse.input),
      sourced: Boolean(siteText),
    };
    return NextResponse.json(res);
  } catch {
    const res: BrandAutofillResponse = { profile: EMPTY_PROFILE, sourced: false, error: 'failed' };
    return NextResponse.json(res);
  }
}
