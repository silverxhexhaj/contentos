'use client';

import { Button } from '@/components/ui';

export interface WorkflowBannerProps {
  onRun: () => void;
}

const STEPS = ['Viral Hook Writer', 'Instagram Caption Writer', 'Hashtag Researcher'];

export function WorkflowBanner({ onRun }: WorkflowBannerProps) {
  return (
    <div
      style={{
        background: '#0b0f10',
        borderRadius: 18,
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        color: '#f3f6f6',
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>Chain skills into a workflow</div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            marginTop: 9,
            flexWrap: 'wrap',
          }}
        >
          {STEPS.map((step, i) => (
            <span key={step} style={{ display: 'contents' }}>
              <span
                style={{
                  padding: '5px 11px',
                  background: 'rgba(255,255,255,.1)',
                  border: '1px solid rgba(255,255,255,.18)',
                  borderRadius: 999,
                  fontSize: 11,
                  fontWeight: 500,
                }}
              >
                {step}
              </span>
              {i < STEPS.length - 1 && (
                <span style={{ color: 'var(--accent-on-dark, #4fd1c5)', fontSize: 12 }}>→</span>
              )}
            </span>
          ))}
          <span
            style={{
              padding: '5px 9px',
              border: '1px dashed rgba(255,255,255,.3)',
              borderRadius: 999,
              fontSize: 11,
              color: 'rgba(243,246,246,.6)',
              cursor: 'pointer',
            }}
          >
            + add step
          </span>
        </div>
      </div>
      <Button
        variant="primary"
        size="md"
        onClick={onRun}
        style={{ flex: 'none', boxShadow: '0 2px 12px rgba(11,126,133,.5)' }}
      >
        Run workflow
      </Button>
    </div>
  );
}

export default WorkflowBanner;
