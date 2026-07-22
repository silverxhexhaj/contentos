import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { AiErrorResponse, AssistantRequest, AssistantResponse } from '@/lib/ai/types';
import { resolveModel, hasAnthropicKey, hasOpenAIKey, hasTextProvider } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';
import { getBusinessBySlug, businessRowToApp } from '@/lib/db/queries';
import { buildAssistantSystemPrompt } from '@/lib/ai/assistantPrompt';
import { completeGenerationRun, startGenerationRun } from '@/lib/packages/queries';
import { createServiceClient } from '@/lib/db/supabase';
import { openAIText } from '@/lib/ai/openai';

/** Isolated endpoint for the Studio "Review with AI" chat rail — freeform,
 *  conversational, and separate from the fixed-kind /api/ai/transform route.
 *  Mirrors transform/route.ts's auth + budget guards and provider fallback. */
function parseAssistantPayload(raw: string): { reply?: string; caption?: string } | null {
  try {
    const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    return JSON.parse(cleaned) as { reply?: string; caption?: string };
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
    const body = (await req.json()) as AssistantRequest;

    if (!hasTextProvider() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
    }

    const dbBiz = body.businessId ? await getBusinessBySlug(supabase, body.businessId) : null;
    if (!dbBiz) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse, { status: 400 });
    }
    const brand = businessRowToApp(dbBiz);

    // Prefer Anthropic when available; otherwise OpenAI — same fallback as transform.
    const resolved = resolveModel(hasAnthropicKey() ? 'Claude Sonnet 4.5' : 'GPT-5.4');
    const system = buildAssistantSystemPrompt(brand, {
      instruction: body.instruction,
      caption: body.caption,
      hook: body.hook,
      platform: body.platform,
      language: body.language,
    });

    try {
      runId = await startGenerationRun(createServiceClient(), user.id, {
        biz: body.businessId,
        route: 'assistant',
        model: resolved.modelId,
        input: {
          instruction: body.instruction,
          platform: body.platform,
          provider: resolved.provider,
        },
      });
    } catch {
      /* optional */
    }

    let raw = '';
    let cost = 0;

    if (resolved.provider === 'openai') {
      if (!hasOpenAIKey()) {
        return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
      }
      const result = await openAIText({
        route: 'assistant',
        model: resolved.modelId,
        system,
        user: body.instruction,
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
        messages: [{ role: 'user', content: body.instruction }],
      });
      cost = recordUsage('assistant', resolved.modelId, response.usage);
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

    const parsed = parseAssistantPayload(raw);
    const payload: AssistantResponse =
      parsed && typeof parsed.reply === 'string' && parsed.reply
        ? { reply: parsed.reply, caption: parsed.caption || undefined }
        : { reply: raw };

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
