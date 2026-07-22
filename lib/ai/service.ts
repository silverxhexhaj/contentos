/**
 * Provider-neutral AI service facade.
 * Routes call these helpers instead of provider SDKs directly so retries,
 * timeouts, structured schemas, and usage tracing stay consistent.
 */

import {
  createClient,
  estimateCostUsd,
  recordUsage,
  withinBudget,
} from '@/lib/ai/client';
import {
  hasAnthropicKey,
  hasOpenAIKey,
  hasTextProvider,
  resolveModel,
  type ResolvedModel,
} from '@/lib/ai/models';
import { openAIToolCall, type OpenAIToolDef } from '@/lib/ai/openai';
import type Anthropic from '@anthropic-ai/sdk';

export type AiProvider = 'anthropic' | 'openai' | 'gemini';

export interface TextGenerateParams {
  route: string;
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
  tools?: Anthropic.Tool[];
  toolChoice?: Anthropic.MessageCreateParams['tool_choice'];
  temperature?: number;
}

export interface TextGenerateResult {
  message: Anthropic.Message;
  costUsd: number;
  provider: AiProvider;
  model: string;
}

export function aiAvailable(): boolean {
  return hasTextProvider() && withinBudget();
}

/** Run a single Anthropic Messages call with shared client config + usage logging. */
export async function generateText(
  params: TextGenerateParams
): Promise<TextGenerateResult> {
  if (!hasAnthropicKey() || !withinBudget()) {
    throw new Error('AI_UNAVAILABLE');
  }

  const client = createClient();
  const message = await client.messages.create({
    model: params.model,
    max_tokens: params.maxTokens ?? 4096,
    system: params.system,
    messages: [{ role: 'user', content: params.user }],
    ...(params.tools ? { tools: params.tools } : {}),
    ...(params.toolChoice ? { tool_choice: params.toolChoice } : {}),
    ...(typeof params.temperature === 'number' ? { temperature: params.temperature } : {}),
  });

  const costUsd = recordUsage(params.route, params.model, message.usage);
  return {
    message,
    costUsd,
    provider: 'anthropic',
    model: params.model,
  };
}

export function toolInputFromMessage(
  message: Anthropic.Message,
  toolName?: string
): Record<string, unknown> | null {
  for (const block of message.content) {
    if (block.type === 'tool_use' && (!toolName || block.name === toolName)) {
      return block.input as Record<string, unknown>;
    }
  }
  return null;
}

export interface StructuredToolCallParams {
  route: string;
  /** UI label or already-resolved model. */
  modelLabel?: string;
  resolved?: ResolvedModel;
  system: string;
  user: string;
  tool: {
    name: string;
    description: string;
    /** JSON Schema object (Anthropic input_schema / OpenAI parameters). */
    input_schema: Record<string, unknown>;
  };
  maxTokens?: number;
}

export interface StructuredToolCallResult {
  input: Record<string, unknown>;
  costUsd: number;
  provider: 'anthropic' | 'openai';
  modelId: string;
  /** Anthropic usage when provider is anthropic (for refine-pass chaining). */
  anthropicUsage?: Anthropic.Usage;
}

/**
 * Provider-routed structured tool call (emit_content style).
 * Uses Anthropic or OpenAI based on the selected model label / resolved model.
 */
export async function structuredToolCall(
  params: StructuredToolCallParams
): Promise<StructuredToolCallResult> {
  if (!aiAvailable()) throw new Error('AI_UNAVAILABLE');

  const resolved = params.resolved ?? resolveModel(params.modelLabel ?? '');

  if (resolved.provider === 'openai') {
    if (!hasOpenAIKey()) throw new Error('AI_UNAVAILABLE');
    const tool: OpenAIToolDef = {
      name: params.tool.name,
      description: params.tool.description,
      parameters: params.tool.input_schema,
    };
    const result = await openAIToolCall({
      route: params.route,
      model: resolved.modelId,
      system: params.system,
      user: params.user,
      tool,
      maxTokens: params.maxTokens,
    });
    return {
      input: result.input,
      costUsd: result.costUsd,
      provider: 'openai',
      modelId: resolved.modelId,
    };
  }

  if (!hasAnthropicKey()) throw new Error('AI_UNAVAILABLE');
  const client = createClient();
  const message = await client.messages.create({
    model: resolved.modelId,
    max_tokens: params.maxTokens ?? 4096,
    system: params.system,
    messages: [{ role: 'user', content: params.user }],
    tools: [
      {
        name: params.tool.name,
        description: params.tool.description,
        input_schema: params.tool.input_schema as Anthropic.Tool['input_schema'],
      },
    ],
    tool_choice: { type: 'tool', name: params.tool.name },
  });
  const costUsd = recordUsage(params.route, resolved.modelId, message.usage);
  const input = toolInputFromMessage(message, params.tool.name);
  if (!input) throw new Error('no tool output');
  return {
    input,
    costUsd,
    provider: 'anthropic',
    modelId: resolved.modelId,
    anthropicUsage: message.usage,
  };
}

export { estimateCostUsd, withinBudget, resolveModel };
