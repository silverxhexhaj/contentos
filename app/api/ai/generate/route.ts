import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SEED } from '@/lib/seed';
import type { GenerateRequest, GenerateResponse } from '@/lib/ai/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { composeBrandPrompt } from '@/lib/ai/composeBrandPrompt';
import { requireUser } from '@/lib/auth/requireUser';

function firstLine(text: string): string {
  if (!text) return '';
  const line = text.split('\n')[0]?.trim();
  return line || text.trim();
}

function fallbackResponse(businessId: string): GenerateResponse {
  const generations = SEED.generations as Record<string, (typeof SEED.generations)['vento']>;
  const g = generations[businessId] ?? generations.vento;
  return {
    hooks: [g.hook, firstLine(g.v2), firstLine(g.v3)],
    captions: { v1: g.cap, v2: g.v2, v3: g.v3 },
    hashtags: g.tags,
    cta: g.cta,
  };
}

function normalizeGenerateResponse(input: unknown, businessId: string): GenerateResponse {
  const fallback = fallbackResponse(businessId);
  if (!input || typeof input !== 'object') return fallback;

  const obj = input as Partial<GenerateResponse> & Record<string, unknown>;

  let hooks = Array.isArray(obj.hooks) ? obj.hooks.filter((h): h is string => typeof h === 'string') : [];
  if (hooks.length < 3) {
    hooks = [...hooks, ...fallback.hooks].slice(0, 3);
  } else if (hooks.length > 3) {
    hooks = hooks.slice(0, 3);
  }

  const captionsInput = (obj.captions ?? {}) as Partial<GenerateResponse['captions']>;
  const captions = {
    v1: typeof captionsInput.v1 === 'string' && captionsInput.v1 ? captionsInput.v1 : fallback.captions.v1,
    v2: typeof captionsInput.v2 === 'string' && captionsInput.v2 ? captionsInput.v2 : fallback.captions.v2,
    v3: typeof captionsInput.v3 === 'string' && captionsInput.v3 ? captionsInput.v3 : fallback.captions.v3,
  };

  const hashtags = Array.isArray(obj.hashtags)
    ? obj.hashtags.filter((h): h is string => typeof h === 'string')
    : fallback.hashtags;

  const cta = typeof obj.cta === 'string' && obj.cta ? obj.cta : fallback.cta;

  return { hooks, captions, hashtags, cta };
}

const EMIT_CONTENT_TOOL: Anthropic.Tool = {
  name: 'emit_content',
  description: 'Emit the final structured generation output for the Create Studio.',
  input_schema: {
    type: 'object',
    properties: {
      hooks: {
        type: 'array',
        items: { type: 'string' },
        minItems: 3,
        maxItems: 3,
        description: 'Exactly 3 distinct hook lines, different angles.',
      },
      captions: {
        type: 'object',
        properties: {
          v1: { type: 'string' },
          v2: { type: 'string' },
          v3: { type: 'string' },
        },
        required: ['v1', 'v2', 'v3'],
      },
      hashtags: {
        type: 'array',
        items: { type: 'string' },
        description: 'Relevant hashtag set for this post.',
      },
      cta: { type: 'string', description: 'One CTA line.' },
    },
    required: ['hooks', 'captions', 'hashtags', 'cta'],
  },
};

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: GenerateRequest | undefined;

  try {
    body = (await req.json()) as GenerateRequest;

    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json(normalizeGenerateResponse(undefined, body.businessId));
    }

    const client = createClient();
    const model = resolveModel(body.model);
    const system = composeBrandPrompt(body);
    const userMessage =
      body.prompt && body.prompt.trim()
        ? body.prompt
        : 'Generate on-brand content for this business based on the brief above.';

    // NOTE: the current Claude models (Sonnet 5, Opus 4.8) no longer accept the
    // `temperature` parameter — passing it returns a 400. The creativity slider
    // is retained in the UI but not sent as temperature.
    const response = await client.messages.create({
      model,
      max_tokens: 2048,
      system,
      messages: [{ role: 'user', content: userMessage }],
      tools: [EMIT_CONTENT_TOOL],
      tool_choice: { type: 'tool', name: 'emit_content' },
    });

    const cost = recordUsage('generate', model, response.usage);
    await recordUserUsage(supabase, cost);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) {
      return NextResponse.json(normalizeGenerateResponse(undefined, body.businessId));
    }

    return NextResponse.json(normalizeGenerateResponse(toolUse.input, body.businessId));
  } catch {
    return NextResponse.json(normalizeGenerateResponse(undefined, body?.businessId ?? 'vento'));
  }
}
