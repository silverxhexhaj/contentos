import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import type { ContentPackageSnapshot } from '@/lib/packages/types';
import { buildZip, base64ToBytes } from '@/lib/export/zip';

interface ExportBody {
  businessId: string;
  format: string;
  platforms: string[];
  title?: string;
  snapshot: ContentPackageSnapshot;
}

async function fetchImageBytes(url: string): Promise<Uint8Array | null> {
  try {
    if (url.startsWith('data:')) {
      const match = /^data:[^;]+;base64,(.+)$/.exec(url);
      if (!match) return null;
      return base64ToBytes(match[1]);
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as ExportBody;
    const snap = body.snapshot;
    if (!snap) {
      return NextResponse.json({ error: 'failed' }, { status: 400 });
    }

    const title = (body.title || 'content-package')
      .replace(/[^\w\-]+/g, '-')
      .slice(0, 48);

    const captionBlocks = (snap.variants?.length ? snap.variants : [
      {
        platform: body.platforms?.[0] || 'ig',
        hook: snap.hooks?.[snap.selectedHookIdx || 0] || '',
        caption: snap.captions?.[`v${snap.selectedVersion || 1}` as 'v1'] || '',
        hashtags: snap.hashtags || [],
        cta: snap.cta || '',
        altText: snap.altText,
      },
    ]).map((v) => {
      return [
        `# ${String(v.platform).toUpperCase()}`,
        '',
        '## Hook',
        v.hook || '',
        '',
        '## Caption',
        v.caption || '',
        '',
        '## Hashtags',
        (v.hashtags || []).join(' '),
        '',
        '## CTA',
        v.cta || '',
        '',
        '## Alt text',
        v.altText || snap.altText || '',
        '',
      ].join('\n');
    });

    const manifest = {
      exportedAt: new Date().toISOString(),
      businessId: body.businessId,
      format: body.format,
      platforms: body.platforms,
      title,
      hooks: snap.hooks,
      hashtags: snap.hashtags,
      cta: snap.cta,
      visualDirection: snap.visualDirection,
      variantCount: snap.variants?.length ?? 0,
      slideCount: snap.slides?.length ?? 0,
      hasVideoScript: Boolean(snap.video),
      imageUrl: snap.imgUrl || null,
    };

    const entries: Array<{ name: string; data: string | Uint8Array }> = [
      { name: 'manifest.json', data: JSON.stringify(manifest, null, 2) },
      { name: 'captions.md', data: captionBlocks.join('\n---\n\n') },
      {
        name: 'captions.csv',
        data: [
          'platform,hook,caption,hashtags,cta,altText',
          ...(snap.variants?.length ? snap.variants : []).map((v) =>
            [v.platform, v.hook, v.caption, (v.hashtags || []).join(' '), v.cta, v.altText || '']
              .map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`)
              .join(',')
          ),
        ].join('\n'),
      },
    ];

    if (snap.slides?.length) {
      entries.push({
        name: 'slides.md',
        data: snap.slides
          .map((s) => `## Slide ${s.index + 1}: ${s.headline}\n\n${s.body}\n`)
          .join('\n'),
      });

      // Per-slide production assets (image when present; otherwise text card for handoff)
      for (const slide of snap.slides) {
        const slideName = `slides/slide-${String(slide.index + 1).padStart(2, '0')}`;
        entries.push({
          name: `${slideName}.md`,
          data: [`# ${slide.headline}`, '', slide.body, '', slide.visualDirection || ''].join('\n'),
        });
        if (slide.imageUrl) {
          const bytes = await fetchImageBytes(slide.imageUrl);
          if (bytes) entries.push({ name: `${slideName}.png`, data: bytes });
        }
      }

      // If no per-slide images, still include the package hero as cover for carousel export
      if (snap.imgUrl && !snap.slides.some((s) => s.imageUrl)) {
        const cover = await fetchImageBytes(snap.imgUrl);
        if (cover) entries.push({ name: 'slides/slide-01-cover.png', data: cover });
      }
    }

    if (snap.thread?.length) {
      entries.push({
        name: 'thread.md',
        data: snap.thread.map((t) => `${t.index + 1}/ ${t.text}`).join('\n\n'),
      });
    }

    if (snap.video) {
      entries.push({
        name: 'video-script.md',
        data: [
          '## Spoken script',
          snap.video.spokenScript,
          '',
          '## Shot list',
          ...(snap.video.shotList || []).map((s, i) => `${i + 1}. ${s}`),
          '',
          '## On-screen text',
          ...(snap.video.onScreenText || []).map((s) => `- ${s}`),
        ].join('\n'),
      });
    }

    if (snap.imgUrl) {
      const bytes = await fetchImageBytes(snap.imgUrl);
      if (bytes) entries.push({ name: `image-${snap.imgRatio?.replace(':', 'x') || 'visual'}.png`, data: bytes });
    }

    const zip = buildZip(entries);
    return new NextResponse(Buffer.from(zip), {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${title}.zip"`,
      },
    });
  } catch (err) {
    console.error('[export:package]', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
