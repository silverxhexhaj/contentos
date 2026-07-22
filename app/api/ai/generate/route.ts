import { NextResponse } from 'next/server';
import type { AiErrorResponse, GenerateRequest, GenerateResponse } from '@/lib/ai/types';
import { resolveModel } from '@/lib/ai/models';
import { withinBudget } from '@/lib/ai/client';
import { aiAvailable, structuredToolCall } from '@/lib/ai/service';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { composeBrandPrompt } from '@/lib/ai/composeBrandPrompt';
import { requireUser } from '@/lib/auth/requireUser';
import { getBusinessBySlug, businessRowToApp } from '@/lib/db/queries';
import { normalizeStructuredGenerate } from '@/lib/packages/structured';
import {
  completeGenerationRun,
  saveContentVersion,
  startGenerationRun,
  upsertContentPackage,
} from '@/lib/packages/queries';
import { snapshotFromGenerate } from '@/lib/packages/structured';
import type { PlatformId } from '@/lib/seed/types';

const EMIT_CONTENT_TOOL = {
  name: 'emit_content',
  description: 'Emit the final structured content-package output for the Create Studio.',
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
      },
      cta: { type: 'string' },
      altText: { type: 'string', description: 'Accessibility alt text for the primary visual.' },
      visualDirection: {
        type: 'string',
        description: 'Art direction brief for image generation.',
      },
      slides: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            index: { type: 'number' },
            headline: { type: 'string' },
            body: { type: 'string' },
            visualDirection: { type: 'string' },
          },
          required: ['headline', 'body'],
        },
      },
      frames: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            index: { type: 'number' },
            text: { type: 'string' },
            stickerHint: { type: 'string' },
            visualDirection: { type: 'string' },
          },
          required: ['text'],
        },
      },
      thread: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            index: { type: 'number' },
            text: { type: 'string' },
          },
          required: ['text'],
        },
      },
      video: {
        type: 'object',
        properties: {
          hook: { type: 'string' },
          valueBeats: { type: 'array', items: { type: 'string' } },
          cta: { type: 'string' },
          onScreenText: { type: 'array', items: { type: 'string' } },
          shotList: { type: 'array', items: { type: 'string' } },
          spokenScript: { type: 'string' },
        },
      },
      variants: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            platform: { type: 'string' },
            hook: { type: 'string' },
            caption: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            cta: { type: 'string' },
            altText: { type: 'string' },
          },
          required: ['platform', 'caption'],
        },
      },
    },
    required: ['hooks', 'captions', 'hashtags', 'cta'],
  },
};

async function refinePass(
  modelLabel: string,
  brandSystem: string,
  brief: string,
  draft: GenerateResponse
): Promise<{ refined: GenerateResponse; costUsd: number } | null> {
  const criticSystem =
    brandSystem +
    '\n\nROLE CHANGE — QUALITY EDITOR PASS:\n' +
    'You are now the senior editor reviewing a draft generation against everything above.\n' +
    '- Check each hook: distinct framework, scroll-stopping, on-voice.\n' +
    '- Check captions and variants: brand voice, banned words, platform/format rules, language, CTA.\n' +
    '- Check structured extras (slides/frames/thread/video) for completeness.\n' +
    '- Anything generic or off-voice: rewrite. Anything strong: keep EXACTLY.\n' +
    '- Return the full final payload via emit_content.';

  const result = await structuredToolCall({
    route: 'generate-refine',
    modelLabel,
    system: criticSystem,
    user: `BRIEF:\n${brief}\n\nDRAFT TO REVIEW:\n${JSON.stringify(draft, null, 2)}`,
    tool: EMIT_CONTENT_TOOL,
  });
  const refined = normalizeStructuredGenerate(result.input);
  if (!refined) return null;
  return { refined, costUsd: result.costUsd };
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
    const body = (await req.json()) as GenerateRequest;

    if (!aiAvailable() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
    }

    // Prefer authoritative DB brand over client snapshot.
    const dbBiz = body.businessId
      ? await getBusinessBySlug(supabase, body.businessId)
      : null;
    const brand = dbBiz ? businessRowToApp(dbBiz) : body.brand;
    if (!brand) {
      return NextResponse.json(
        { error: 'failed', message: 'Brand context required' } satisfies AiErrorResponse,
        { status: 400 }
      );
    }

    const request: GenerateRequest = { ...body, brand };
    const resolved = resolveModel(body.model);
    const system = composeBrandPrompt(request);
    const userMessage =
      body.prompt?.trim() ||
      'Generate on-brand content for this business based on the brief above.';

    try {
      runId = await startGenerationRun(supabase, user.id, {
        packageId: body.packageId,
        biz: body.businessId,
        route: 'generate',
        model: resolved.modelId,
        input: {
          prompt: body.prompt,
          format: body.format,
          platforms: body.platforms,
          skill: body.skill,
          provider: resolved.provider,
          uiModel: body.model,
        },
      });
    } catch {
      // generation_run table may not exist yet — continue without tracing
      runId = null;
    }

    let cost = 0;
    let toolInput: Record<string, unknown>;
    try {
      const first = await structuredToolCall({
        route: 'generate',
        resolved,
        system,
        user: userMessage,
        tool: EMIT_CONTENT_TOOL,
      });
      cost += first.costUsd;
      await recordUserUsage(supabase, first.costUsd, user.id);
      toolInput = first.input;
    } catch {
      if (runId) {
        await completeGenerationRun(supabase, runId, {
          status: 'failed',
          error: 'no tool output',
          costUsd: cost,
          latencyMs: Date.now() - started,
        }).catch(() => {});
      }
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }

    const initialResult = normalizeStructuredGenerate(toolInput);
    if (!initialResult) {
      if (runId) {
        await completeGenerationRun(supabase, runId, {
          status: 'failed',
          error: 'invalid structured output',
          costUsd: cost,
          latencyMs: Date.now() - started,
        }).catch(() => {});
      }
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }
    let result = initialResult;

    if (withinBudget() && (await withinUserDailyBudget(supabase, user.id))) {
      try {
        const refined = await refinePass(body.model || resolved.uiLabel, system, userMessage, result);
        if (refined) {
          await recordUserUsage(supabase, refined.costUsd, user.id);
          cost += refined.costUsd;
          result = refined.refined;
        }
      } catch {
        // keep first-pass
      }
    }

    const platforms = (body.platforms?.length ? body.platforms : ['ig']) as PlatformId[];
    const snapshot = snapshotFromGenerate(result, { platforms });

    let packageId = body.packageId ?? undefined;
    try {
      const saved = await upsertContentPackage(
        supabase,
        {
          id: packageId,
          biz: body.businessId,
          title: snapshot.hooks[0]?.slice(0, 64),
          brief: body.prompt,
          format: body.format,
          objective: body.objective,
          audience: body.audience,
          language: body.language,
          tone: body.tone,
          campaign: '',
          status: 'ready',
          skill: body.skill,
          platforms,
          snapshot,
        },
        user.id
      );
      packageId = saved.id;
      await saveContentVersion(supabase, saved.id, user.id, snapshot, 'generate');
    } catch (err) {
      console.warn('[ai:generate] package persist skipped', err);
    }

    if (runId) {
      await completeGenerationRun(supabase, runId, {
        status: 'completed',
        output: result as unknown as Record<string, unknown>,
        costUsd: cost,
        latencyMs: Date.now() - started,
      }).catch(() => {});
    }

    return NextResponse.json({
      ...result,
      packageId,
      generationRunId: runId ?? undefined,
    } satisfies GenerateResponse);
  } catch (err) {
    console.error('[ai:generate] failed', err);
    if (runId) {
      await completeGenerationRun(supabase, runId, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'failed',
        latencyMs: Date.now() - started,
      }).catch(() => {});
    }
    return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
  }
}
