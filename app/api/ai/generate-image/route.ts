import { NextResponse } from 'next/server';
import type { GenerateImageRequest, GenerateImageResponse } from '@/lib/ai/types';
import { generateBrandImage, hasGeminiKey, IMAGE_COST_USD } from '@/lib/ai/image';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';

/**
 * On-brand image generation via Gemini "Nano Banana". Same hardening as the
 * text AI routes: in-handler auth guard + per-user daily spend cap. When no
 * key is configured (or the budget is spent) it returns { error: 'unavailable' }
 * and the UI keeps its placeholder rather than breaking.
 */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: GenerateImageRequest | undefined;

  try {
    body = (await req.json()) as GenerateImageRequest;

    if (!hasGeminiKey() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' }, { status: 200 });
    }

    const image = await generateBrandImage({
      brand: body.brand,
      businessId: body.businessId,
      ratio: body.ratio,
      hook: body.hook,
      caption: body.caption,
      prompt: body.prompt,
      format: body.format,
    });

    // Flat per-image cost against the caller's daily ledger.
    console.info(`[ai:generate-image] biz=${body.businessId} ratio=${body.ratio} cost=$${IMAGE_COST_USD}`);
    await recordUserUsage(supabase, IMAGE_COST_USD, user.id);

    return NextResponse.json({
      imageBase64: image.base64,
      mimeType: image.mimeType,
    } satisfies GenerateImageResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai:generate-image] failed', message);
    // Gemini free tier grants no image quota — surface that distinctly so the
    // owner knows to enable billing rather than thinking the feature is broken.
    const isQuota = /429|RESOURCE_EXHAUSTED|quota/i.test(message);
    return NextResponse.json({ error: isQuota ? 'quota' : 'failed' }, { status: 200 });
  }
}
