import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { AiErrorResponse, TransformRequest, TransformResponse, TransformKind } from '@/lib/ai/types';
import {
  resolveModel,
  hasAnthropicKey,
  hasOpenAIKey,
  hasTextProvider,
} from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';
import { getBusinessBySlug, businessRowToApp } from '@/lib/db/queries';
import { formatGuidance } from '@/lib/ai/formatRules';
import { completeGenerationRun, startGenerationRun } from '@/lib/packages/queries';
import { createServiceClient } from '@/lib/db/supabase';
import { openAIText } from '@/lib/ai/openai';

function brandVoiceBlock(brand: NonNullable<TransformRequest['brand']>): string {
  const lines = [`Brand: ${brand.name}.`];
  if (brand.style) lines.push(`Voice: ${brand.style}`);
  if (brand.tones?.length) lines.push(`Tones: ${brand.tones.join(', ')}`);
  if (brand.kw?.length) lines.push(`Favor: ${brand.kw.join(', ')}`);
  if (brand.avoid?.length) lines.push(`Never use: ${brand.avoid.join(', ')}`);
  const examples = (brand.examples ?? []).filter((e) => e.trim()).slice(0, 2);
  if (examples.length) {
    lines.push('Voice examples (match rhythm, never copy):');
    examples.forEach((ex, i) => lines.push(`--- ${i + 1} ---\n${ex.trim()}`));
  }
  return lines.join('\n');
}

function systemInstructionFor(
  kind: TransformKind,
  language: string,
  brand?: TransformRequest['brand'],
  platform?: string,
  format?: string
): string {
  const brandBlock = brand ? `\n\n${brandVoiceBlock(brand)}` : '';
  const base =
    'You are an on-brand caption editor for ContentOS. Stay in the brand voice. Return ONLY the requested fields as JSON — no markdown fences, no commentary.';

  switch (kind) {
    case 'rewrite':
      return `${base}${brandBlock}\nRewrite the caption from a different angle. Keep length similar. Return {"caption":"..."}`;
    case 'shorten':
      return `${base}${brandBlock}\nShorten significantly while preserving core message and CTA. Return {"caption":"..."}`;
    case 'expand':
      return `${base}${brandBlock}\nExpand with more detail and a P.S. line. Return {"caption":"..."}`;
    case 'bold':
      return `${base}${brandBlock}\nRewrite punchier and more confident. Return {"caption":"..."}`;
    case 'translate':
      return `${base}${brandBlock}\nTranslate between Albanian and English based on the source. Language context: ${language || 'auto'}. Return {"caption":"..."}`;
    case 'improveCta':
      return `${base}${brandBlock}\nKeep the body; sharpen the CTA. Return {"caption":"..."}`;
    case 'hashtags':
      return `${base}${brandBlock}\nKeep caption; append a strong hashtag set. Return {"caption":"...","hashtags":["#..."]}`;
    case 'adaptPlatform':
      return `${base}${brandBlock}\n${formatGuidance(format || 'Social post', platform ? [platform] : [])}\nAdapt the caption for platform "${platform || 'ig'}". Return {"caption":"...","hook":"...","hashtags":["#..."]}`;
    case 'regenHook':
      return `${base}${brandBlock}\nWrite one new scroll-stopping hook for this caption. Return {"hook":"...","caption":"<unchanged caption>"}`;
    default:
      return `${base}${brandBlock}\nReturn {"caption":"..."}`;
  }
}

function parseJsonPayload(raw: string): {
  caption?: string;
  hook?: string;
  hashtags?: string[];
} | null {
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    return JSON.parse(cleaned) as { caption?: string; hook?: string; hashtags?: string[] };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;
  let runId: string | null = null;
  const started = Date.now();

  try {
    const body = (await req.json()) as TransformRequest;

    if (!hasTextProvider() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
    }

    const dbBiz = body.businessId
      ? await getBusinessBySlug(supabase, body.businessId)
      : null;
    const brand = dbBiz ? businessRowToApp(dbBiz) : body.brand;

    // Prefer Anthropic for transforms when available; otherwise OpenAI.
    const resolved = resolveModel(
      hasAnthropicKey() ? 'Claude Sonnet 4.5' : 'GPT-5.4'
    );
    const system = systemInstructionFor(
      body.kind,
      body.language,
      brand,
      body.platform,
      body.format
    );

    try {
      runId = await startGenerationRun(createServiceClient(), user.id, {
        biz: body.businessId,
        route: `transform:${body.kind}`,
        model: resolved.modelId,
        input: {
          kind: body.kind,
          platform: body.platform,
          format: body.format,
          provider: resolved.provider,
        },
      });
    } catch {
      /* optional */
    }

    const userContent =
      body.kind === 'regenHook'
        ? `Current hook: ${body.hook || '(none)'}\n\nCaption:\n${body.caption}`
        : body.caption;

    let raw = '';
    let cost = 0;

    if (resolved.provider === 'openai') {
      if (!hasOpenAIKey()) {
        return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
      }
      const result = await openAIText({
        route: 'transform',
        model: resolved.modelId,
        system,
        user: userContent,
        maxTokens: 1024,
      });
      raw = result.text;
      cost = result.costUsd;
    } else {
      const client = createClient();
      const response = await client.messages.create({
        model: resolved.modelId,
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: userContent }],
      });
      cost = recordUsage('transform', resolved.modelId, response.usage);
      const textBlock = response.content.find(
        (block): block is Anthropic.TextBlock => block.type === 'text'
      );
      raw = textBlock?.text?.trim() ?? '';
    }

    await recordUserUsage(supabase, cost, user.id);

    if (!raw) {
      if (runId) {
        await completeGenerationRun(createServiceClient(), runId, {
          status: 'failed',
          error: 'empty',
          latencyMs: Date.now() - started,
        }).catch(() => undefined);
      }
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }

    const parsed = parseJsonPayload(raw);
    const payload = parsed
      ? ({
          caption: parsed.caption || body.caption,
          hook: parsed.hook,
          hashtags: parsed.hashtags,
        } satisfies TransformResponse)
      : ({ caption: raw } satisfies TransformResponse);

    if (runId) {
      await completeGenerationRun(createServiceClient(), runId, {
        status: 'completed',
        output: payload as unknown as Record<string, unknown>,
        costUsd: cost,
        latencyMs: Date.now() - started,
      }).catch(() => undefined);
    }

    return NextResponse.json(payload);
  } catch {
    if (runId) {
      await completeGenerationRun(createServiceClient(), runId, {
        status: 'failed',
        error: 'failed',
        latencyMs: Date.now() - started,
      }).catch(() => undefined);
    }
    return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
  }
}
