'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Card, Eyebrow, Chip, Button, Toggle } from '@/components/ui';
import { useAppStore } from '@/lib/store/appStore';

interface RitualDefinition {
  type: string;
  label: string;
  description: string;
  group: string;
  available: boolean;
}

interface RitualRecord {
  id: string;
  biz: string;
  type: string;
  enabled: boolean;
  config: Record<string, unknown>;
}

interface RitualRunRecord {
  id: string;
  ritualType: string;
  biz: string;
  status: 'ok' | 'noop' | 'failed';
  summary: string | null;
  createdAt: string;
}

interface RitualsPayload {
  definitions: RitualDefinition[];
  rituals: RitualRecord[];
  runs: RitualRunRecord[];
}

const STATUS_COLOR: Record<RitualRunRecord['status'], string> = {
  ok: 'var(--success, #2f9e63)',
  noop: 'var(--ink-faint, #9aa3ab)',
  failed: 'var(--danger, #d64545)',
};

function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Date.now() - then;
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const days = Math.round(hr / 24);
  return `${days}d ago`;
}

export default function RitualsPage() {
  const showToast = useAppStore((s) => s.showToast);
  const [data, setData] = useState<RitualsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/rituals', { cache: 'no-store' });
      if (!res.ok) throw new Error('failed');
      const payload = (await res.json()) as RitualsPayload;
      setData(payload);
    } catch {
      setData({ definitions: [], rituals: [], runs: [] });
      showToast('Could not load rituals');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  // Account-level config (biz === '') keyed by type.
  const enabledByType = useMemo(() => {
    const map = new Map<string, boolean>();
    for (const r of data?.rituals ?? []) {
      if (r.biz === '') map.set(r.type, r.enabled);
    }
    return map;
  }, [data]);

  const labelByType = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of data?.definitions ?? []) map.set(d.type, d.label);
    return map;
  }, [data]);

  const groups = useMemo(() => {
    const order: string[] = [];
    const byGroup = new Map<string, RitualDefinition[]>();
    for (const d of data?.definitions ?? []) {
      if (!byGroup.has(d.group)) {
        byGroup.set(d.group, []);
        order.push(d.group);
      }
      byGroup.get(d.group)!.push(d);
    }
    return order.map((g) => ({ group: g, items: byGroup.get(g)! }));
  }, [data]);

  const toggle = useCallback(
    async (type: string, next: boolean) => {
      // Optimistic update.
      setData((prev) => {
        if (!prev) return prev;
        const others = prev.rituals.filter((r) => !(r.type === type && r.biz === ''));
        return {
          ...prev,
          rituals: [
            ...others,
            { id: `local-${type}`, biz: '', type, enabled: next, config: {} },
          ],
        };
      });
      try {
        const res = await fetch('/api/rituals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type, biz: '', enabled: next }),
        });
        const body = (await res.json()) as { error?: string };
        if (body.error === 'unavailable') {
          showToast('Run the rituals migration to save this');
        } else if (body.error) {
          throw new Error(body.error);
        } else {
          showToast(next ? 'Ritual enabled' : 'Ritual paused');
        }
      } catch {
        showToast('Could not update ritual');
        void load();
      }
    },
    [showToast, load]
  );

  const runNow = useCallback(
    async (type: string) => {
      setBusy(type);
      try {
        const res = await fetch('/api/rituals/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type }),
        });
        if (!res.ok) throw new Error('failed');
        const body = (await res.json()) as { runs?: RitualRunRecord[] };
        const runs = body.runs ?? [];
        if (runs.length === 0) {
          showToast('Nothing to run — enable it or add published posts');
        } else {
          const summary = runs[0].summary ?? 'Ritual ran';
          showToast(summary);
        }
        await load();
      } catch {
        showToast('Ritual failed to run');
      } finally {
        setBusy(null);
      }
    },
    [showToast, load]
  );

  const runs = data?.runs ?? [];

  return (
    <div
      style={{
        maxWidth: 1180,
        margin: '0 auto',
        padding: '20px 32px 48px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div className="flex items-center" style={{ gap: 12, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Rituals</span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
          Things the agent does when you’re not looking
        </span>
      </div>

      {loading ? (
        <Card style={{ borderRadius: 18, padding: '28px 18px', textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Loading rituals…</div>
        </Card>
      ) : (
        <>
          {groups.map(({ group, items }) => (
            <div key={group} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Eyebrow>{group}</Eyebrow>
              <div
                className="grid"
                style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 12 }}
              >
                {items.map((def) => {
                  const enabled = enabledByType.get(def.type) ?? false;
                  return (
                    <Card
                      key={def.type}
                      style={{
                        borderRadius: 16,
                        padding: '16px 18px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                        opacity: def.available ? 1 : 0.72,
                      }}
                    >
                      <div className="flex items-center" style={{ gap: 8 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 600 }}>{def.label}</span>
                        {def.available ? (
                          <div style={{ marginLeft: 'auto' }}>
                            <Toggle
                              checked={enabled}
                              onCheckedChange={(v) => void toggle(def.type, v)}
                            />
                          </div>
                        ) : (
                          <Chip style={{ marginLeft: 'auto' }}>Coming soon</Chip>
                        )}
                      </div>
                      <p
                        style={{
                          fontSize: 12,
                          color: 'var(--ink-muted)',
                          lineHeight: 1.5,
                          margin: 0,
                        }}
                      >
                        {def.description}
                      </p>
                      <div style={{ marginTop: 'auto' }}>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!def.available || busy === def.type}
                          onClick={() => void runNow(def.type)}
                        >
                          {busy === def.type ? 'Running…' : 'Run now'}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}

          <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
            <Eyebrow>System Activity</Eyebrow>
            {runs.length === 0 ? (
              <p
                style={{
                  fontSize: 12.5,
                  color: 'var(--ink-muted)',
                  marginTop: 10,
                  lineHeight: 1.5,
                }}
              >
                No ritual runs yet. Enable a ritual and hit “Run now” to see activity here.
              </p>
            ) : (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {runs.map((run) => (
                  <div
                    key={run.id}
                    className="flex items-center"
                    style={{
                      gap: 10,
                      padding: '8px 2px',
                      borderBottom: '1px solid var(--border-hairline)',
                    }}
                  >
                    <span
                      className="inline-block shrink-0 rounded-full"
                      style={{ width: 8, height: 8, background: STATUS_COLOR[run.status] }}
                    />
                    <span style={{ fontSize: 12.5, fontWeight: 500 }}>
                      {labelByType.get(run.ritualType) ?? run.ritualType}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--ink-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {run.summary ?? run.status}
                    </span>
                    <span
                      style={{
                        marginLeft: 'auto',
                        fontSize: 11,
                        color: 'var(--ink-faint)',
                        flexShrink: 0,
                      }}
                    >
                      {relativeTime(run.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
