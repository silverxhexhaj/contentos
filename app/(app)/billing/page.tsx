'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, Eyebrow, Button } from '@/components/ui';
import { useAppStore } from '@/lib/store/appStore';
import { formatUsd, planLabel } from '@/lib/billing/usage';

interface UsagePayload {
  plan: string;
  status: string;
  spendUsd30d: number;
  requests30d: number;
  generations30d: number;
  billingConfigured: boolean;
}

const EMPTY: UsagePayload = {
  plan: 'free',
  status: 'inactive',
  spendUsd30d: 0,
  requests30d: 0,
  generations30d: 0,
  billingConfigured: false,
};

function statusLabel(status: string): string {
  if (!status || status === 'inactive') return 'No active subscription';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export default function BillingPage() {
  const showToast = useAppStore((s) => s.showToast);
  const [data, setData] = useState<UsagePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/billing/usage', { cache: 'no-store' });
      if (!res.ok) throw new Error('failed');
      setData((await res.json()) as UsagePayload);
    } catch {
      setData(EMPTY);
      showToast('Could not load billing');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  const onUpgrade = useCallback(async () => {
    setUpgrading(true);
    try {
      const res = await fetch('/api/billing/checkout', { method: 'POST' });
      const payload = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
      };
      if (res.ok && payload.url) {
        window.location.href = payload.url;
        return;
      }
      if (payload.error === 'unavailable') {
        showToast("Billing isn't configured yet");
      } else {
        showToast('Could not start checkout');
      }
    } catch {
      showToast('Could not start checkout');
    } finally {
      setUpgrading(false);
    }
  }, [showToast]);

  const view = data ?? EMPTY;
  const isPro = view.plan === 'pro';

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
        <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>
          Billing &amp; Usage
        </span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>Last 30 days</span>
      </div>

      {/* Plan header */}
      <Card style={{ borderRadius: 18, padding: '18px 20px' }}>
        <div
          className="flex items-center"
          style={{ gap: 12, flexWrap: 'wrap', justifyContent: 'space-between' }}
        >
          <div>
            <Eyebrow>Current plan</Eyebrow>
            <div
              style={{
                fontSize: 22,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                marginTop: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              {planLabel(view.plan)}
              {isPro && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'var(--success, #2f9e63)',
                    color: '#fff',
                    letterSpacing: '0.02em',
                  }}
                >
                  ACTIVE
                </span>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 }}>
              {statusLabel(view.status)}
            </div>
          </div>
          {!isPro && (
            <Button onClick={onUpgrade} disabled={loading || upgrading}>
              {upgrading ? 'Starting…' : 'Upgrade to Pro'}
            </Button>
          )}
        </div>
      </Card>

      {/* Usage tiles */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
        <Card>
          <Eyebrow>AI spend</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {formatUsd(view.spendUsd30d)}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            Estimated, last 30 days
          </div>
        </Card>
        <Card>
          <Eyebrow>AI requests</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {view.requests30d}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            Across all AI features
          </div>
        </Card>
        <Card>
          <Eyebrow>Generations</Eyebrow>
          <div style={{ fontSize: 23, fontWeight: 600, letterSpacing: '-0.02em', marginTop: 4 }}>
            {view.generations30d}
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
            Content pipeline runs
          </div>
        </Card>
      </div>

      {!view.billingConfigured && (
        <Card style={{ borderRadius: 18, padding: '16px 18px' }}>
          <Eyebrow>Note</Eyebrow>
          <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 8, lineHeight: 1.5 }}>
            Billing isn&apos;t configured yet. Usage above is tracked from your local activity;
            paid plans and the Upgrade button activate once Stripe is connected (see
            docs/billing-setup.md).
          </p>
        </Card>
      )}
    </div>
  );
}
