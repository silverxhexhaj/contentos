import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';

/** Minimal business descriptor the client sends so scoring can classify into
 *  the user's real workspaces (including ones created after seed), not just the
 *  four SEED businesses. */
interface BizOption {
  id: string;
  name: string;
  industry?: string;
}

interface ScoreIdeaRequest {
  text: string;
  businessId?: string;
  /** The user's current businesses; overrides the SEED list when present. */
  businesses?: BizOption[];
}

interface ScoreIdeaResponse {
  biz: string;
  score: number;
  fmt: string;
  angle: string;
}

const VALID_FORMATS = ['Post', 'Reel', 'Carousel', 'Story', 'Short', 'LinkedIn post', 'X thread'];

/** Resolve the business options to classify into: the client-supplied list when
 *  non-empty, otherwise the SEED businesses. */
function resolveBizOptions(businesses?: BizOption[]): BizOption[] {
  const fromClient = (businesses ?? []).filter(
    (b): b is BizOption => !!b && typeof b.id === 'string' && !!b.id
  );
  if (fromClient.length) return fromClient;
  return Object.values(SEED.businesses).map((b) => ({
    id: b.id,
    name: b.name,
    industry: b.industry,
  }));
}

function isKnownBiz(id: string | undefined, options: BizOption[]): id is string {
  return !!id && options.some((b) => b.id === id);
}

function isValidBizId(id: string | undefined): id is BizId {
  return !!id && Object.prototype.hasOwnProperty.call(SEED.businesses, id);
}

/** Best available default business id given the request context. */
function defaultBiz(businessId: string | undefined, options: BizOption[]): string {
  if (isKnownBiz(businessId, options)) return businessId;
  return options[0]?.id ?? (isValidBizId(businessId) ? businessId : 'vento');
}

function fallbackResponse(businessId: string | undefined, options: BizOption[]): ScoreIdeaResponse {
  return {
    biz: defaultBiz(businessId, options),
    score: 79,
    fmt: 'Post',
    angle: 'AI is scoring this idea…',
  };
}

function emitScoreTool(options: BizOption[]): Anthropic.Tool {
  return {
    name: 'emit_score',
    description: 'Emit the structured content-potential score for this idea.',
    input_schema: {
      type: 'object',
      properties: {
        biz: {
          type: 'string',
          description: 'The best-fit business id for this idea.',
          enum: options.map((b) => b.id),
        },
        score: {
          type: 'number',
          description: 'Content-potential score from 0 to 100.',
        },
        fmt: {
          type: 'string',
          description: 'The most suitable content format.',
          enum: VALID_FORMATS,
        },
        angle: {
          type: 'string',
          description: 'A short suggested angle for this idea (one line).',
        },
      },
      required: ['biz', 'score', 'fmt', 'angle'],
    },
  };
}

function composeSystemPrompt(options: BizOption[]): string {
  const businesses = options
    .map((b) => `- id: "${b.id}", name: "${b.name}"${b.industry ? `, industry: "${b.industry}"` : ''}`)
    .join('\n');

  return `You are a content strategist for a multi-brand content operation. Given a raw content idea, classify it:
1. Choose the best-fit business from the list below based on the idea's subject matter.
2. Score the idea's content potential from 0-100.
3. Suggest the most suitable content format.
4. Write a short, punchy one-line angle for how to execute the idea.

Businesses:
${businesses}

Call the emit_score tool with your classification.`;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: ScoreIdeaRequest | undefined;
  let options: BizOption[] = resolveBizOptions();

  try {
    body = (await req.json()) as ScoreIdeaRequest;
    options = resolveBizOptions(body.businesses);

    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json(fallbackResponse(body.businessId, options));
    }

    const client = createClient();
    const model = resolveModel('Claude Sonnet 4.5');

    const response = await client.messages.create({
      model,
      max_tokens: 512,
      system: composeSystemPrompt(options),
      messages: [
        {
          role: 'user',
          content: body.text?.trim() || 'A generic content idea.',
        },
      ],
      tools: [emitScoreTool(options)],
      tool_choice: { type: 'tool', name: 'emit_score' },
    });

    const cost = recordUsage('score-idea', model, response.usage);
    await recordUserUsage(supabase, cost);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) {
      return NextResponse.json(fallbackResponse(body.businessId, options));
    }

    const input = toolUse.input as Partial<ScoreIdeaResponse> & Record<string, unknown>;

    const biz = isKnownBiz(typeof input.biz === 'string' ? input.biz : undefined, options)
      ? (input.biz as string)
      : defaultBiz(body.businessId, options);

    const rawScore = typeof input.score === 'number' ? input.score : 79;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    const fmt = typeof input.fmt === 'string' && VALID_FORMATS.includes(input.fmt) ? input.fmt : 'Post';

    const angle =
      typeof input.angle === 'string' && input.angle.trim()
        ? input.angle.trim()
        : 'AI is scoring this idea…';

    return NextResponse.json({ biz, score, fmt, angle } satisfies ScoreIdeaResponse);
  } catch {
    return NextResponse.json(fallbackResponse(body?.businessId, options));
  }
}
