import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { SeedBusiness } from '@/lib/seed/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';
import { getBusinessBySlug, businessRowToApp } from '@/lib/db/queries';

/**
 * AI weekly planner: turns a business's brand strategy (pillars %, offers,
 * platforms, voice) into a ready-to-review week of draft posts for the
 * calendar. One call plans and writes all posts.
 */

export interface PlanWeekRequest {
  businessId: string;
  /** @deprecated Prefer loading from DB via businessId — kept for older clients. */
  brand?: SeedBusiness;
  /** Extra direction from the user, e.g. "focus on the July roast drop". */
  focus?: string;
  language?: string;
}

export interface PlannedPost {
  title: string;
  hook: string;
  caption: string;
  hashtags: string[];
  cta: string;
  /** Platform id: ig | li | x | tt | fb | yt */
  platform: string;
  /** Post | Carousel | Story | Reel | Thread */
  type: string;
  /** 0 = tomorrow, up to 6 */
  dayOffset: number;
  /** HH:MM 24h */
  time: string;
  /** Which content pillar this serves. */
  pillar: string;
}

export interface PlanWeekResponse {
  posts: PlannedPost[];
  error?: 'unavailable' | 'failed';
}

const EMIT_PLAN_TOOL: Anthropic.Tool = {
  name: 'emit_week_plan',
  description: 'Emit the planned week of posts.',
  input_schema: {
    type: 'object',
    properties: {
      posts: {
        type: 'array',
        minItems: 5,
        maxItems: 7,
        items: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'Short internal title (max ~8 words).' },
            hook: { type: 'string' },
            caption: { type: 'string', description: 'The complete, ready-to-edit caption.' },
            hashtags: { type: 'array', items: { type: 'string' } },
            cta: { type: 'string' },
            platform: { type: 'string', enum: ['ig', 'li', 'x', 'tt', 'fb', 'yt'] },
            type: { type: 'string', enum: ['Post', 'Carousel', 'Story', 'Reel', 'Thread'] },
            dayOffset: { type: 'number', minimum: 0, maximum: 6 },
            time: { type: 'string', description: 'HH:MM 24h posting time.' },
            pillar: { type: 'string' },
          },
          required: [
            'title',
            'hook',
            'caption',
            'hashtags',
            'cta',
            'platform',
            'type',
            'dayOffset',
            'time',
            'pillar',
          ],
        },
      },
    },
    required: ['posts'],
  },
};

function plannerPrompt(biz: SeedBusiness, focus?: string, language?: string): string {
  const lines: string[] = [];
  lines.push(
    'You are the content strategist inside ContentOS. Plan ONE WEEK of social content for this brand — a mix a top agency would ship: varied platforms, varied formats, angles drawn from the pillar percentages.'
  );
  lines.push('');
  lines.push(`BRAND: ${biz.name} — ${biz.industry}`);
  if (biz.summary) lines.push(`Summary: ${biz.summary}`);
  if (biz.mission) lines.push(`Mission: ${biz.mission}`);
  if (biz.style) lines.push(`Voice: ${biz.style}`);
  if (biz.tones?.length) lines.push(`Tones: ${biz.tones.join(', ')}`);
  if (biz.kw?.length) lines.push(`Favor: ${biz.kw.join(', ')}`);
  if (biz.avoid?.length) lines.push(`Never use: ${biz.avoid.join(', ')}`);

  const examples = (biz.examples ?? []).filter((e) => e.trim()).slice(0, 2);
  if (examples.length) {
    lines.push('');
    lines.push('VOICE EXAMPLES (match this voice, never copy content):');
    examples.forEach((ex, i) => lines.push(`--- Example ${i + 1} ---\n${ex.trim()}`));
  }

  if (biz.pillars?.length) {
    lines.push('');
    lines.push('CONTENT PILLARS — the week MUST roughly respect this mix:');
    for (const p of biz.pillars) lines.push(`- ${p.n}: ${p.pct}%`);
  }

  const live = (biz.offers ?? []).filter((o) => o.s === 'Live');
  if (live.length) {
    lines.push('');
    lines.push('ACTIVE OFFERS (weave 1-2 in naturally across the week):');
    for (const o of live) lines.push(`- ${o.n} — ${o.d}`);
  }

  const platforms = (biz.accounts ?? []).map((a) => a.pl);
  lines.push('');
  lines.push(
    `PLATFORMS: plan only for ${platforms.length ? platforms.join(', ') : 'ig'} (the accounts this brand actually has). Vary them across the week.`
  );
  if (biz.aud?.length) {
    lines.push('');
    lines.push('AUDIENCE:');
    for (const a of biz.aud) lines.push(`- ${a.n}: ${a.d}`);
  }
  lines.push('');
  lines.push(
    `LANGUAGE: ${language || "the brand's default language (see voice/style above)"}.`
  );
  if (focus?.trim()) {
    lines.push('');
    lines.push(`THIS WEEK'S FOCUS (from the user): ${focus.trim()}`);
  }
  lines.push('');
  lines.push(
    'RULES: 5-7 posts. Each on a different day (dayOffset 0-6, 0 = tomorrow). Vary formats and posting times sensibly per platform. Every caption must be complete and publish-ready in the brand voice — hook first line, short supporting lines, CTA. Return ONLY via the emit_week_plan tool.'
  );
  return lines.join('\n');
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  try {
    const body = (await req.json()) as PlanWeekRequest;
    if (!body?.businessId) {
      return NextResponse.json({ posts: [], error: 'failed' } satisfies PlanWeekResponse);
    }

    // Prefer the DB brand (authoritative) over any client-sent snapshot.
    const dbBiz = await getBusinessBySlug(supabase, body.businessId);
    const biz = dbBiz ? businessRowToApp(dbBiz) : body.brand;
    if (!biz) {
      return NextResponse.json({ posts: [], error: 'failed' } satisfies PlanWeekResponse);
    }

    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ posts: [], error: 'unavailable' } satisfies PlanWeekResponse);
    }

    const client = createClient();
    const model = resolveModel('').modelId;

    const response = await client.messages.create({
      model,
      max_tokens: 4096,
      system: plannerPrompt(biz, body.focus, body.language),
      messages: [{ role: 'user', content: 'Plan this week of content now.' }],
      tools: [EMIT_PLAN_TOOL],
      tool_choice: { type: 'tool', name: 'emit_week_plan' },
    });

    const cost = recordUsage('plan-week', model, response.usage);
    await recordUserUsage(supabase, cost, user.id);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );
    const posts = (toolUse?.input as { posts?: PlannedPost[] } | undefined)?.posts;

    if (!Array.isArray(posts) || posts.length === 0) {
      return NextResponse.json({ posts: [], error: 'failed' } satisfies PlanWeekResponse);
    }

    return NextResponse.json({ posts } satisfies PlanWeekResponse);
  } catch {
    return NextResponse.json({ posts: [], error: 'failed' } satisfies PlanWeekResponse);
  }
}
