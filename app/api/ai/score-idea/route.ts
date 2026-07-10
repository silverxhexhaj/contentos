import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';

interface ScoreIdeaRequest {
  text: string;
  businessId?: string;
}

interface ScoreIdeaResponse {
  biz: string;
  score: number;
  fmt: string;
  angle: string;
}

const VALID_FORMATS = ['Post', 'Reel', 'Carousel', 'Story', 'Short', 'LinkedIn post', 'X thread'];

function isValidBizId(id: string | undefined): id is BizId {
  return !!id && Object.prototype.hasOwnProperty.call(SEED.businesses, id);
}

function fallbackResponse(businessId?: string): ScoreIdeaResponse {
  return {
    biz: isValidBizId(businessId) ? businessId : 'vento',
    score: 79,
    fmt: 'Post',
    angle: 'AI is scoring this idea…',
  };
}

const EMIT_SCORE_TOOL: Anthropic.Tool = {
  name: 'emit_score',
  description: 'Emit the structured content-potential score for this idea.',
  input_schema: {
    type: 'object',
    properties: {
      biz: {
        type: 'string',
        description: 'The best-fit business id for this idea.',
        enum: Object.keys(SEED.businesses),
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

function composeSystemPrompt(): string {
  const businesses = Object.values(SEED.businesses)
    .map((b) => `- id: "${b.id}", name: "${b.name}", industry: "${b.industry}"`)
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
  let body: ScoreIdeaRequest | undefined;

  try {
    body = (await req.json()) as ScoreIdeaRequest;

    if (!hasAnthropicKey()) {
      return NextResponse.json(fallbackResponse(body.businessId));
    }

    const client = new Anthropic();

    const response = await client.messages.create({
      model: resolveModel('Claude Sonnet 4.5'),
      max_tokens: 512,
      system: composeSystemPrompt(),
      messages: [
        {
          role: 'user',
          content: body.text?.trim() || 'A generic content idea.',
        },
      ],
      tools: [EMIT_SCORE_TOOL],
      tool_choice: { type: 'tool', name: 'emit_score' },
    });

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );

    if (!toolUse) {
      return NextResponse.json(fallbackResponse(body.businessId));
    }

    const input = toolUse.input as Partial<ScoreIdeaResponse> & Record<string, unknown>;

    const biz = isValidBizId(typeof input.biz === 'string' ? input.biz : undefined)
      ? (input.biz as string)
      : isValidBizId(body.businessId)
        ? (body.businessId as string)
        : 'vento';

    const rawScore = typeof input.score === 'number' ? input.score : 79;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    const fmt = typeof input.fmt === 'string' && VALID_FORMATS.includes(input.fmt) ? input.fmt : 'Post';

    const angle =
      typeof input.angle === 'string' && input.angle.trim()
        ? input.angle.trim()
        : 'AI is scoring this idea…';

    return NextResponse.json({ biz, score, fmt, angle } satisfies ScoreIdeaResponse);
  } catch {
    return NextResponse.json(fallbackResponse(body?.businessId));
  }
}
