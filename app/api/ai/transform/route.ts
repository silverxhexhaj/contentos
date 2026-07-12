import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { AiErrorResponse, TransformRequest, TransformResponse, TransformKind } from '@/lib/ai/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';

function systemInstructionFor(kind: TransformKind, language: string): string {
  const base = 'You are an on-brand caption editor for the ContentOS Create Studio. Operate ONLY on the caption provided by the user — return just the transformed caption text, no commentary, no quotes around it.';

  switch (kind) {
    case 'rewrite':
      return `${base} Rewrite the caption to carry the same core message from a different angle. Keep length roughly similar.`;
    case 'shorten':
      return `${base} Shorten the caption significantly while preserving the core message and CTA.`;
    case 'expand':
      return `${base} Expand the caption with more detail and a P.S. line at the end, while keeping the voice consistent.`;
    case 'bold':
      return `${base} Rewrite the caption in a punchier, bolder, more confident tone.`;
    case 'translate':
      return `${base} Translate the caption between Albanian and English: if it's mostly Albanian, translate to English; if it's mostly English, translate to Albanian. Target language context: ${language || 'auto-detect'}.`;
    case 'improveCta':
      return `${base} Keep the caption body as-is but sharpen and strengthen the call-to-action at the end.`;
    case 'hashtags':
      return `${base} Keep the caption as-is and append a short, relevant hashtag set at the end.`;
    default:
      return base;
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: TransformRequest | undefined;

  try {
    body = (await req.json()) as TransformRequest;

    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
    }

    const client = createClient();
    const model = resolveModel('Claude Sonnet 4.5');
    const system = systemInstructionFor(body.kind, body.language);

    const response = await client.messages.create({
      model,
      max_tokens: 1024,
      system,
      messages: [{ role: 'user', content: body.caption }],
    });

    const cost = recordUsage('transform', model, response.usage);
    await recordUserUsage(supabase, cost, user.id);

    const textBlock = response.content.find(
      (block): block is Anthropic.TextBlock => block.type === 'text'
    );

    const caption = textBlock?.text?.trim();
    if (!caption) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }

    return NextResponse.json({ caption } satisfies TransformResponse);
  } catch {
    return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
  }
}
