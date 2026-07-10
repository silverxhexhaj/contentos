export default function PhaseStub({ phase = 'Phase 2' }: { phase?: string }) {
  return (
    <div style={{ padding: '0 28px 28px' }}>
      <div
        style={{
          border: '1px dashed var(--border-strong)',
          borderRadius: 'var(--radius-card)',
          padding: '48px 24px',
          textAlign: 'center',
          color: 'var(--ink-muted)',
          fontSize: 13,
        }}
      >
        Coming in {phase}
      </div>
    </div>
  );
}
