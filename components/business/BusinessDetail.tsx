'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBusinessStore } from '@/lib/store/businessStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { useAppStore } from '@/lib/store/appStore';
import { useStudioStore } from '@/lib/store/studioStore';
import { decoratePost } from '@/lib/posts/decorate';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Card, Tabs } from '@/components/ui';

interface BusinessDetailProps {
  bizId: BizId;
  onBack: () => void;
}

type TabValue = 'overview' | 'profile' | 'offers' | 'accounts' | 'media' | 'prompts' | 'analytics';

const TABS: { value: TabValue; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'profile', label: 'Brand Profile' },
  { value: 'offers', label: 'Offers' },
  { value: 'accounts', label: 'Accounts' },
  { value: 'media', label: 'Media' },
  { value: 'prompts', label: 'Prompts' },
  { value: 'analytics', label: 'Analytics' },
];

function platformMeta(pl: string) {
  return SEED.platforms.find((p) => p.id === pl);
}

function sectionLabelStyle(): React.CSSProperties {
  return {
    fontFamily: 'var(--font-geist-mono)',
    fontSize: 8.5,
    letterSpacing: '.12em',
    color: 'var(--ink-muted)',
    marginBottom: 6,
    textTransform: 'uppercase',
  };
}

export default function BusinessDetail({ bizId, onBack }: BusinessDetailProps) {
  const router = useRouter();
  const biz = useBusinessStore((s) => s.businesses[bizId]);
  const posts = usePostsStore((s) => s.posts);
  const setActiveBusiness = useAppStore((s) => s.setActiveBusiness);
  const showToast = useAppStore((s) => s.showToast);
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const allMedia = useMediaStore((s) => s.media);
  const [tab, setTab] = useState<TabValue>('overview');

  const bizPosts = useMemo(
    () =>
      posts
        .filter((p) => p.biz === bizId)
        .sort((a, b) => b.day - a.day)
        .slice(0, 5)
        .map(decoratePost),
    [posts, bizId]
  );

  const scheduledThisWeek = useMemo(
    () => posts.filter((p) => p.biz === bizId && (p.status === 'scheduled' || p.status === 'ready')).length,
    [posts, bizId]
  );

  const publishedPosts = useMemo(
    () => posts.filter((p) => p.biz === bizId && p.status === 'published').length,
    [posts, bizId]
  );
  const media = useMemo(() => allMedia.filter((m) => m.biz === bizId), [allMedia, bizId]);

  const goAnalytics = () => {
    setActiveBusiness(bizId);
    router.push('/analytics');
  };
  const goSettings = () => {
    setActiveBusiness(bizId);
    router.push('/settings');
  };

  if (!biz) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--ink-muted)',
            cursor: 'pointer',
            padding: '5px 10px',
            borderRadius: 8,
            background: 'transparent',
            border: 'none',
          }}
        >
          ← Businesses
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div
          style={{
            width: 52,
            height: 52,
            flex: 'none',
            borderRadius: 15,
            background: biz.color,
            color: '#f3f6f6',
            display: 'grid',
            placeItems: 'center',
            fontSize: 20,
            fontWeight: 600,
          }}
        >
          {biz.short}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.015em' }}>{biz.name}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
            {biz.industry} · <span style={{ color: 'var(--accent)' }}>{biz.site}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={goAnalytics}
          style={{
            padding: '7px 13px',
            borderRadius: 10,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--ink-secondary)',
            background: 'var(--surface)',
            border: '1px solid var(--border-strong)',
            cursor: 'pointer',
          }}
        >
          View analytics
        </button>
        <button
          type="button"
          onClick={goSettings}
          style={{
            padding: '7px 13px',
            borderRadius: 10,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--accent)',
            background: 'transparent',
            border: '1px solid rgba(11,126,133,.4)',
            cursor: 'pointer',
          }}
        >
          Brand settings
        </button>
      </div>

      <Tabs tabs={TABS} value={tab} onValueChange={(v) => setTab(v as TabValue)} />

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.5fr) minmax(0,1fr)', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
              <Card style={{ padding: '13px 14px' }}>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{bizPosts.length}</div>
                <div style={{ fontSize: 10, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Recent posts
                </div>
              </Card>
              <Card style={{ padding: '13px 14px' }}>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{publishedPosts}</div>
                <div style={{ fontSize: 10, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Published posts
                </div>
              </Card>
              <Card style={{ padding: '13px 14px' }}>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{media.length}</div>
                <div style={{ fontSize: 10, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Media items
                </div>
              </Card>
              <Card style={{ padding: '13px 14px' }}>
                <div style={{ fontSize: 19, fontWeight: 600 }}>{scheduledThisWeek}</div>
                <div style={{ fontSize: 10, color: 'var(--ink-muted)', marginTop: 2 }}>Scheduled this week</div>
              </Card>
            </div>

            <Card style={{ padding: '15px 17px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 5 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>Recent content</span>
                <span
                  onClick={() => router.push('/content')}
                  style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}
                >
                  Open library
                </span>
              </div>
              {bizPosts.length === 0 && (
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', padding: '8px 0' }}>No content yet.</div>
              )}
              {bizPosts.map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 11,
                    padding: '8px 0',
                    borderTop: '1px solid var(--border-hairline)',
                  }}
                >
                  <div style={{ width: 30, height: 30, flex: 'none', borderRadius: 8, background: r.thumb }} />
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      flex: 'none',
                      borderRadius: 6,
                      background: r.pColor,
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <svg width={10} height={10} viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
                      <path d={r.pGlyph} />
                    </svg>
                  </div>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 12,
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {r.title}
                  </span>
                  <span style={{ fontFamily: 'var(--font-geist-mono)', fontSize: 9.5, color: 'var(--ink-muted)' }}>
                    {r.dateLabel}
                  </span>
                  <span
                    style={{
                      padding: '2px 8px',
                      background: r.stBg,
                      color: r.stColor,
                      borderRadius: 999,
                      fontSize: 9,
                      fontWeight: 600,
                    }}
                  >
                    {r.stLabel}
                  </span>
                </div>
              ))}
            </Card>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card style={{ padding: '15px 17px' }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 9 }}>Content pillars</div>
              {biz.pillars.map((p) => (
                <div key={p.n} style={{ marginBottom: 9 }}>
                  <div style={{ display: 'flex', fontSize: 11.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 500 }}>{p.n}</span>
                    <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-geist-mono)', fontSize: 10, color: 'var(--ink-muted)' }}>
                      {p.pct}%
                    </span>
                  </div>
                  <div style={{ height: 5, background: 'var(--border)', borderRadius: 99 }}>
                    <div style={{ height: 5, width: `${p.pct}%`, background: biz.color, borderRadius: 99 }} />
                  </div>
                </div>
              ))}
            </Card>

            <Card style={{ padding: '15px 17px' }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Voice</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 9 }}>
                {biz.tones.map((t) => (
                  <span
                    key={t}
                    style={{
                      padding: '3px 10px',
                      background: 'rgba(11,126,133,.08)',
                      color: 'var(--accent)',
                      borderRadius: 999,
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div style={{ fontSize: 11.5, lineHeight: 1.55, color: 'var(--ink-secondary)' }}>{biz.style}</div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Brand summary</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>{biz.summary}</div>
            </Card>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Mission / Positioning</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>{biz.mission}</div>
            </Card>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Writing style</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>{biz.style}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 11 }}>
                <div style={{ flex: 1, background: 'var(--border-hairline)', borderRadius: 11, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#15803d', marginBottom: 5 }}>USE</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {biz.kw.map((k) => (
                      <span
                        key={k}
                        style={{ padding: '2px 8px', background: '#e9f6ee', color: '#15803d', borderRadius: 999, fontSize: 10, fontWeight: 500 }}
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ flex: 1, background: 'var(--border-hairline)', borderRadius: 11, padding: '10px 12px' }}>
                  <div style={{ fontSize: 10, fontWeight: 600, color: '#b91c1c', marginBottom: 5 }}>AVOID</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {biz.avoid.map((k) => (
                      <span
                        key={k}
                        style={{ padding: '2px 8px', background: '#fdecec', color: '#b91c1c', borderRadius: 999, fontSize: 10, fontWeight: 500 }}
                      >
                        {k}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </Card>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Visual identity</div>
              <div style={{ display: 'flex', gap: 7, marginBottom: 10 }}>
                {biz.colors.map((c) => (
                  <div
                    key={c}
                    style={{ width: 34, height: 34, borderRadius: 10, background: c, border: '1px solid rgba(11,15,16,.08)' }}
                  />
                ))}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                Typography: <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{biz.font}</span>
              </div>
            </Card>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Audience segments</div>
              {biz.aud.map((a) => (
                <div key={a.n} style={{ border: '1px solid var(--border)', borderRadius: 11, padding: '9px 12px', marginBottom: 7 }}>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{a.n}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>{a.d}</div>
                </div>
              ))}
            </Card>
            <Card style={{ padding: '15px 17px' }}>
              <div style={sectionLabelStyle()}>Preferred CTAs</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {biz.ctas.map((c) => (
                  <span
                    key={c}
                    style={{
                      padding: '4px 11px',
                      background: 'var(--border-hairline)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 500,
                    }}
                  >
                    {c}
                  </span>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'offers' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
          {biz.offers.map((offer) => {
            const isLive = offer.s === 'Live';
            return (
              <Card key={offer.n} style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, flex: 1, lineHeight: 1.35 }}>{offer.n}</span>
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 9,
                      fontWeight: 600,
                      background: isLive ? '#e9f6ee' : 'var(--border-hairline)',
                      color: isLive ? '#15803d' : 'var(--ink-muted)',
                    }}
                  >
                    {offer.s}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{offer.d}</div>
                <span
                  onClick={() => {
                    loadStudio({ biz: bizId, prompt: `Promote: ${offer.n}`, format: 'Social post', generate: true });
                    router.push('/create');
                  }}
                  style={{ marginTop: 4, fontSize: 11, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}
                >
                  Generate promo post →
                </span>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'accounts' && (
        <Card padded={false} style={{ overflow: 'hidden', maxWidth: 640 }}>
          {biz.accounts.map((acc, i) => {
            const plat = platformMeta(acc.pl);
            return (
              <div
                key={`${acc.pl}-${i}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '11px 16px',
                  borderBottom: '1px solid var(--border-hairline)',
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 8,
                    background: plat?.color ?? '#101013',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <svg width={13} height={13} viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
                    <path d={plat?.glyph ?? ''} />
                  </svg>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{acc.h}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                    {plat?.name ?? acc.pl} · {acc.f} followers
                  </div>
                </div>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, color: '#15803d' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#15803d' }} />
                  Connected
                </span>
              </div>
            );
          })}
          <div style={{ display: 'flex', gap: 8, padding: '11px 16px 4px', flexWrap: 'wrap' }}>
            <a
              href={`/api/oauth/x/start?businessId=${encodeURIComponent(bizId)}`}
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', padding: '6px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
            >
              Connect X
            </a>
            <a
              href={`/api/oauth/linkedin/start?businessId=${encodeURIComponent(bizId)}`}
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)', textDecoration: 'none', padding: '6px 12px', border: '1px solid var(--border)', borderRadius: 8 }}
            >
              Connect LinkedIn
            </a>
          </div>
          <div style={{ padding: '2px 16px', fontSize: 10, color: 'var(--ink-muted)' }}>
            OAuth is available once the provider keys are configured; until then these return “unavailable”.
          </div>
          <div
            onClick={async () => {
              const handle = window.prompt('LinkedIn handle (display only)', biz.handle || '');
              if (handle == null) return;
              const token = window.prompt('LinkedIn access token (encrypted at rest when TOKEN_ENC_KEY is set; stored as plain: in dev)');
              if (!token?.trim()) {
                showToast('Token required for live LinkedIn publishing');
                return;
              }
              const urn = window.prompt('Author URN (urn:li:person:… or urn:li:organization:…)');
              if (!urn?.startsWith('urn:li:')) {
                showToast('Valid LinkedIn URN required');
                return;
              }
              try {
                const res = await fetch('/api/platform-account', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    businessId: bizId,
                    platform: 'li',
                    handle: handle.trim() || undefined,
                    accessToken: token.trim(),
                    authorUrn: urn.trim(),
                  }),
                });
                const data = (await res.json()) as { ok?: boolean; error?: string };
                if (!res.ok || !data.ok) {
                  showToast(data.error || 'Could not connect LinkedIn');
                  return;
                }
                showToast('LinkedIn connected — Publish now will post live when enabled');
              } catch {
                showToast('Could not connect LinkedIn');
              }
            }}
            style={{ padding: '11px 16px', fontSize: 11.5, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}
          >
            + Connect LinkedIn manually (paste token — fallback)
          </div>
          <div style={{ padding: '0 16px 12px', fontSize: 10.5, color: 'var(--ink-muted)', lineHeight: 1.45 }}>
            Other platforms stay export-only until their adapters ship. Use Export package for ZIP handoff anytime.
          </div>
        </Card>
      )}

      {tab === 'media' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 11 }}>
          {media.length === 0 && (
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>No media yet.</div>
          )}
          {media.map((m) => (
            <Card key={m.id} padded={false} hoverable style={{ overflow: 'hidden', cursor: 'pointer' }}>
              <div style={{ height: 88, background: biz.color, opacity: 0.85, position: 'relative' }}>
                <span
                  style={{
                    position: 'absolute',
                    top: 7,
                    left: 7,
                    padding: '2px 7px',
                    background: 'rgba(243,246,246,.9)',
                    borderRadius: 999,
                    fontFamily: 'var(--font-geist-mono)',
                    fontSize: 8,
                    letterSpacing: '.06em',
                    color: '#4f5a5b',
                  }}
                >
                  {m.kind.toUpperCase()}
                </span>
              </div>
              <div
                style={{
                  padding: '8px 10px',
                  fontSize: 11,
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {m.title}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'prompts' && (
        <Card padded={false} style={{ overflow: 'hidden', maxWidth: 640 }}>
          {biz.prompts.map((p) => (
            <div
              key={p}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 11,
                padding: '11px 16px',
                borderBottom: '1px solid var(--border-hairline)',
              }}
            >
              <svg width={13} height={13} viewBox="0 0 16 16" fill="var(--accent)" style={{ flex: 'none' }}>
                <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
              </svg>
              <span style={{ flex: 1, fontSize: 12.5, fontWeight: 500 }}>{p}</span>
              <span
                onClick={() => {
                  loadStudio({ biz: bizId, prompt: p, generate: true });
                  router.push('/create');
                }}
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: 'var(--accent)',
                  cursor: 'pointer',
                  border: '1px solid rgba(11,126,133,.35)',
                  borderRadius: 999,
                  padding: '3px 11px',
                }}
              >
                Use
              </span>
            </div>
          ))}
        </Card>
      )}

      {tab === 'analytics' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 640 }}>
          <Card style={{ padding: '15px 17px', fontSize: 12, color: 'var(--ink-muted)' }}>
            Analytics data is not available until a connected account reports it.
          </Card>
          <span onClick={goAnalytics} style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)', cursor: 'pointer' }}>
            Open full analytics for {biz.name} →
          </span>
        </div>
      )}
    </div>
  );
}
