import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import type { AiErrorResponse } from '@/lib/ai/types';
import { resolveModel, hasAnthropicKey } from '@/lib/ai/models';
import { createClient, withinBudget, recordUsage } from '@/lib/ai/client';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';

interface BizOption {
  id: string;
  name: string;
  industry?: string;
}

interface TagMediaRequest {
  /** Base64-encoded image data (no data: prefix). Images only; omit for video. */
  imageBase64?: string;
  /** e.g. 'image/png', 'image/jpeg'. */
  mediaType?: string;
  /** Original filename, used for a sensible fallback title. */
  filename?: string;
  /** Business the asset was uploaded under (used as the default). */
  businessId?: string;
  /** The user's businesses, so tagging can file into any workspace. */
  businesses?: BizOption[];
}

interface TagMediaResponse {
  kind: string;
  tag: string;
  title: string;
  biz: string;
}

const VALID_KINDS = ['Image', 'Video', 'Product', 'Logo', 'Template', 'AI'];

// Anthropic vision accepts these image media types.
const SUPPORTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

function resolveBizOptions(businesses?: BizOption[]): BizOption[] {
  return (businesses ?? []).filter(
    (b): b is BizOption => !!b && typeof b.id === 'string' && !!b.id
  );
}

function isKnownBiz(id: string | undefined, options: BizOption[]): id is string {
  return !!id && options.some((b) => b.id === id);
}

/** Title derived from a filename when the AI doesn't supply one. */
function titleFromFilename(filename?: string): string {
  if (!filename) return 'Untitled asset';
  const base = filename.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : 'Untitled asset';
}

function emitTagsTool(options: BizOption[]): Anthropic.Tool {
  return {
    name: 'emit_tags',
    description: 'Emit structured tags for an uploaded media asset.',
    input_schema: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          description: 'The asset category.',
          enum: VALID_KINDS,
        },
        tag: {
          type: 'string',
          description:
            'A single short lowercase tag describing the asset (e.g. "packshot", "lifestyle", "brand", "b-roll").',
        },
        title: {
          type: 'string',
          description: 'A concise, human-readable title (max ~6 words).',
        },
        biz: {
          type: 'string',
          description: 'The best-fit business id for this asset.',
          enum: options.map((b) => b.id),
        },
      },
      required: ['kind', 'tag', 'title', 'biz'],
    },
  };
}

function composeSystemPrompt(options: BizOption[]): string {
  const businesses = options
    .map((b) => `- id: "${b.id}", name: "${b.name}"${b.industry ? `, industry: "${b.industry}"` : ''}`)
    .join('\n');

  return `You are a media librarian for a multi-brand content operation. Look at the uploaded asset and file it:
1. Categorize its kind (Image, Video, Product, Logo, Template, or AI-generated).
2. Assign ONE short lowercase tag.
3. Write a concise title.
4. Choose the best-fit business from the list below.

Businesses:
${businesses}

Call the emit_tags tool with your classification.`;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  try {
    const body = (await req.json()) as TagMediaRequest;
    const options = resolveBizOptions(body.businesses);
    if (!options.length) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse, { status: 400 });
    }

    const mediaType = body.mediaType ?? '';
    if (!hasAnthropicKey() || !withinBudget() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' } satisfies AiErrorResponse);
    }
    if (!body.imageBase64 || !SUPPORTED_IMAGE_TYPES.includes(mediaType)) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse, { status: 400 });
    }

    const client = createClient();
    const model = resolveModel('Claude Sonnet 4.5').modelId;

    const response = await client.messages.create({
      model,
      max_tokens: 300,
      system: composeSystemPrompt(options),
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                data: body.imageBase64 as string,
              },
            },
            { type: 'text', text: 'Tag this asset.' },
          ],
        },
      ],
      tools: [emitTagsTool(options)],
      tool_choice: { type: 'tool', name: 'emit_tags' },
    });

    const cost = recordUsage('tag-media', model, response.usage);
    await recordUserUsage(supabase, cost, user.id);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );
    if (!toolUse) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }

    const input = toolUse.input as Partial<TagMediaResponse> & Record<string, unknown>;
    const kind = typeof input.kind === 'string' ? input.kind : '';
    const tag = typeof input.tag === 'string' ? input.tag.trim().toLowerCase() : '';
    const title = typeof input.title === 'string' && input.title.trim()
      ? input.title.trim()
      : titleFromFilename(body.filename);
    const biz = typeof input.biz === 'string' ? input.biz : undefined;
    if (!VALID_KINDS.includes(kind) || !tag || !isKnownBiz(biz, options)) {
      return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
    }

    return NextResponse.json({ kind, tag, title, biz } satisfies TagMediaResponse);
  } catch {
    return NextResponse.json({ error: 'failed' } satisfies AiErrorResponse);
  }
}
