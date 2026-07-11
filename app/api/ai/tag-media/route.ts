import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { SEED } from '@/lib/seed';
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
  const fromClient = (businesses ?? []).filter(
    (b): b is BizOption => !!b && typeof b.id === 'string' && !!b.id
  );
  if (fromClient.length) return fromClient;
  return Object.values(SEED.businesses).map((b) => ({ id: b.id, name: b.name, industry: b.industry }));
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

function fallbackResponse(body: TagMediaRequest | undefined, options: BizOption[]): TagMediaResponse {
  const isVideo = (body?.mediaType ?? '').startsWith('video/');
  return {
    kind: isVideo ? 'Video' : 'Image',
    tag: 'asset',
    title: titleFromFilename(body?.filename),
    biz: isKnownBiz(body?.businessId, options) ? (body!.businessId as string) : options[0]?.id ?? 'vento',
  };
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

  let body: TagMediaRequest | undefined;
  let options: BizOption[] = resolveBizOptions();

  try {
    body = (await req.json()) as TagMediaRequest;
    options = resolveBizOptions(body.businesses);

    const mediaType = body.mediaType ?? '';
    const canUseVision =
      hasAnthropicKey() &&
      withinBudget() &&
      (await withinUserDailyBudget(supabase, user.id)) &&
      !!body.imageBase64 &&
      SUPPORTED_IMAGE_TYPES.includes(mediaType);

    if (!canUseVision) {
      return NextResponse.json(fallbackResponse(body, options));
    }

    const client = createClient();
    const model = resolveModel('Claude Sonnet 4.5');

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
    await recordUserUsage(supabase, cost);

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === 'tool_use'
    );
    if (!toolUse) {
      return NextResponse.json(fallbackResponse(body, options));
    }

    const input = toolUse.input as Partial<TagMediaResponse> & Record<string, unknown>;
    const fallback = fallbackResponse(body, options);

    const kind =
      typeof input.kind === 'string' && VALID_KINDS.includes(input.kind) ? input.kind : fallback.kind;
    const tag =
      typeof input.tag === 'string' && input.tag.trim() ? input.tag.trim().toLowerCase() : fallback.tag;
    const title = typeof input.title === 'string' && input.title.trim() ? input.title.trim() : fallback.title;
    const biz = isKnownBiz(typeof input.biz === 'string' ? input.biz : undefined, options)
      ? (input.biz as string)
      : fallback.biz;

    return NextResponse.json({ kind, tag, title, biz } satisfies TagMediaResponse);
  } catch {
    return NextResponse.json(fallbackResponse(body, options));
  }
}
