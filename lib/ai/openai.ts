/**
 * OpenAI client helpers — text (Chat Completions + tools) and gpt-image-1.
 */

import OpenAI from 'openai';
import { OPENAI_IMAGE_MODEL } from '@/lib/ai/models';
import { recordTokenUsage } from '@/lib/ai/client';

const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_TIMEOUT_MS = 60_000;

export const OPENAI_IMAGE_COST_USD = 0.04;

export function createOpenAIClient(): OpenAI {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    maxRetries: DEFAULT_MAX_RETRIES,
    timeout: DEFAULT_TIMEOUT_MS,
  });
}

export interface OpenAIToolDef {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface OpenAIStructuredResult {
  input: Record<string, unknown>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  costUsd: number;
}

/** Force a single tool call and return parsed arguments. */
export async function openAIToolCall(params: {
  route: string;
  model: string;
  system: string;
  user: string;
  tool: OpenAIToolDef;
  maxTokens?: number;
}): Promise<OpenAIStructuredResult> {
  const client = createOpenAIClient();
  const completion = await client.chat.completions.create({
    model: params.model,
    max_completion_tokens: params.maxTokens ?? 4096,
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user },
    ],
    tools: [
      {
        type: 'function',
        function: {
          name: params.tool.name,
          description: params.tool.description,
          parameters: params.tool.parameters,
        },
      },
    ],
    tool_choice: { type: 'function', function: { name: params.tool.name } },
  });

  const costUsd = recordTokenUsage(params.route, params.model, completion.usage ?? undefined);
  const call = completion.choices[0]?.message?.tool_calls?.find(
    (t) => t.type === 'function' && t.function.name === params.tool.name
  );
  if (!call || call.type !== 'function') {
    throw new Error('OpenAI returned no tool output');
  }

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(call.function.arguments) as Record<string, unknown>;
  } catch {
    throw new Error('OpenAI tool arguments were not valid JSON');
  }

  return {
    input,
    usage: completion.usage ?? undefined,
    costUsd,
  };
}

/** Simple text completion (JSON or free text). */
export async function openAIText(params: {
  route: string;
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<{ text: string; costUsd: number }> {
  const client = createOpenAIClient();
  const completion = await client.chat.completions.create({
    model: params.model,
    max_completion_tokens: params.maxTokens ?? 1024,
    messages: [
      { role: 'system', content: params.system },
      { role: 'user', content: params.user },
    ],
  });
  const costUsd = recordTokenUsage(params.route, params.model, completion.usage ?? undefined);
  const text = completion.choices[0]?.message?.content?.trim() ?? '';
  return { text, costUsd };
}

const OPENAI_SIZE: Record<string, '1024x1024' | '1024x1536' | '1536x1024'> = {
  '1:1': '1024x1024',
  '4:5': '1024x1536',
  '9:16': '1024x1536',
  '16:9': '1536x1024',
};

export async function openAIGenerateImage(params: {
  prompt: string;
  ratio: string;
  concept?: string;
}): Promise<{ base64: string; mimeType: string; concept?: string }> {
  const client = createOpenAIClient();
  const size = OPENAI_SIZE[params.ratio] ?? '1024x1024';

  const response = await client.images.generate({
    model: OPENAI_IMAGE_MODEL,
    prompt: params.prompt,
    size,
    quality: 'high',
    n: 1,
  });

  const first = response.data?.[0];
  const b64 = first?.b64_json;
  if (!b64) {
    throw new Error('No image returned from OpenAI');
  }

  return {
    base64: b64,
    mimeType: 'image/png',
    concept: params.concept,
  };
}
