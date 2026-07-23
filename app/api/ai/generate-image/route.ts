import { NextResponse } from 'next/server';
import type { GenerateImageRequest, GenerateImageResponse } from '@/lib/ai/types';
import { generateBrandImage } from '@/lib/ai/image';
import { hasImageProvider } from '@/lib/ai/models';
import { withinUserDailyBudget, recordUserUsage } from '@/lib/ai/budget';
import { requireUser } from '@/lib/auth/requireUser';
import { getBusinessBySlug, businessRowToApp, uploadMediaBytes, upsertMedia } from '@/lib/db/queries';
import { completeGenerationRun, startGenerationRun } from '@/lib/packages/queries';
import { createServiceClient } from '@/lib/db/supabase';
import type { BizId, SeedMedia } from '@/lib/seed/types';

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;
  let runId: string | null = null;
  const started = Date.now();

  try {
    const body = (await req.json()) as GenerateImageRequest;

    if (!hasImageProvider() || !(await withinUserDailyBudget(supabase, user.id))) {
      return NextResponse.json({ error: 'unavailable' }, { status: 200 });
    }

    try {
      const svc = createServiceClient();
      runId = await startGenerationRun(svc, user.id, {
        biz: body.businessId,
        route: 'generate-image',
        model: body.provider === 'openai' ? 'gpt-image-1' : 'gemini-2.5-flash-image',
        input: {
          ratio: body.ratio,
          format: body.format,
          variantCount: body.variantCount ?? 3,
          provider: body.provider ?? null,
        },
      });
    } catch {
      /* migration optional */
    }

    const dbBiz = body.businessId
      ? await getBusinessBySlug(supabase, body.businessId)
      : null;
    const brand = dbBiz ? businessRowToApp(dbBiz) : body.brand;

    const result = await generateBrandImage({
      brand,
      businessId: body.businessId,
      ratio: body.ratio,
      hook: body.hook,
      caption: body.caption,
      prompt: body.prompt,
      format: body.format,
      imageBrief: body.imageBrief,
      referenceUrls: body.referenceUrls,
      variantCount: body.variantCount ?? 3,
      provider: body.provider,
    });

    console.info(
      `[ai:generate-image] provider=${result.provider} model=${result.model} biz=${body.businessId} ratio=${body.ratio} cost=$${result.costUsd}`
    );
    await recordUserUsage(supabase, result.costUsd, user.id);

    if (runId) {
      try {
        await completeGenerationRun(createServiceClient(), runId, {
          status: 'completed',
          output: {
            variantCount: 1 + result.variants.length,
            concept: result.primary.concept,
            provider: result.provider,
          },
          costUsd: result.costUsd,
          latencyMs: Date.now() - started,
        });
      } catch {
        /* ignore */
      }
    }

    let mediaId: string | undefined;
    let persistedUrl: string | undefined;
    let storagePath: string | undefined;

    try {
      // Persist with the service-role client, not the request-scoped `supabase`.
      // The user is already authenticated (requireUser) and the storage path is
      // server-controlled (`${user.id}/…`), so RLS adds no safety here — but the
      // cookie-bound client's storage write depends on the access token still
      // being fresh in the request cookies, which intermittently fails with
      // "new row violates row-level security policy" and drops the durable URL
      // (so the image never attaches on publish). The service client makes
      // persistence deterministic while keeping the object filed under the user.
      const persistClient = createServiceClient();
      mediaId = 'img' + Date.now();
      const bytes = Buffer.from(result.primary.base64, 'base64');
      const uploaded = await uploadMediaBytes(
        persistClient,
        bytes,
        result.primary.mimeType,
        user.id,
        mediaId
      );
      persistedUrl = uploaded.url;
      storagePath = uploaded.storagePath;

      const media: SeedMedia = {
        id: mediaId,
        biz: (body.businessId as BizId) ?? '',
        kind: 'AI',
        title: `AI image — ${brand?.name ?? body.businessId ?? 'brand'}`,
        tag: 'generated',
        url: persistedUrl,
        storagePath,
      };
      await upsertMedia(persistClient, media, user.id, {
        mime: result.primary.mimeType,
        sizeBytes: bytes.byteLength,
      });
    } catch (persistErr) {
      // Never fail the generation because of a storage hiccup — the caller
      // still gets the base64 image for preview, just without a durable URL.
      console.warn(
        '[ai:generate-image] server-side persistence failed, returning base64 only',
        persistErr instanceof Error ? persistErr.message : String(persistErr)
      );
      mediaId = undefined;
      persistedUrl = undefined;
      storagePath = undefined;
    }

    return NextResponse.json({
      imageBase64: result.primary.base64,
      mimeType: result.primary.mimeType,
      concept: result.primary.concept,
      promptUsed: result.promptUsed,
      provider: result.provider,
      variants: result.variants.map((v) => ({
        imageBase64: v.base64,
        mimeType: v.mimeType,
        concept: v.concept,
      })),
      mediaId,
      url: persistedUrl,
      storagePath,
    } satisfies GenerateImageResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[ai:generate-image] failed', message);
    if (runId) {
      try {
        await completeGenerationRun(createServiceClient(), runId, {
          status: 'failed',
          error: message,
          latencyMs: Date.now() - started,
        });
      } catch {
        /* ignore */
      }
    }
    const isQuota = /429|RESOURCE_EXHAUSTED|quota|billing/i.test(message);
    return NextResponse.json({ error: isQuota ? 'quota' : 'failed' }, { status: 200 });
  }
}
