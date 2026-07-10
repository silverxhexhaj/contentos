'use client';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SLOTS = ['09', '12', '17', '20'];

export interface HeatmapProps {
  heat: number[][];
  bestSlot: string;
}

export function Heatmap({ heat, bestSlot }: HeatmapProps) {
  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>Best posting times</div>
      <div
        className="font-[family-name:var(--font-geist-mono)] grid"
        style={{ gridTemplateColumns: '34px repeat(4,1fr)', gap: 4, fontSize: 8.5, color: 'var(--ink-muted)' }}
      >
        <span />
        {SLOTS.map((s) => (
          <span key={s} className="text-center">
            {s}
          </span>
        ))}
      </div>
      {heat.map((row, i) => (
        <div
          key={DAYS[i] ?? i}
          className="grid items-center"
          style={{ gridTemplateColumns: '34px repeat(4,1fr)', gap: 4, marginTop: 4 }}
        >
          <span
            className="font-[family-name:var(--font-geist-mono)]"
            style={{ fontSize: 8.5, color: 'var(--ink-muted)' }}
          >
            {DAYS[i] ?? ''}
          </span>
          {row.map((v, j) => (
            <div
              key={j}
              style={{
                height: 20,
                borderRadius: 6,
                background: `rgba(11,126,133,${v === 0 ? 0.05 : v * 0.3})`,
              }}
            />
          ))}
        </div>
      ))}
      <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 10 }}>
        Darker = higher engagement. Best slot:{' '}
        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{bestSlot}</span>
      </div>
    </div>
  );
}

export default Heatmap;
