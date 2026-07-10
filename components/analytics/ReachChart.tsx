'use client';

export interface ReachChartProps {
  series: number[];
}

export function ReachChart({ series }: ReachChartProps) {
  const max = Math.max(...series, 1);
  const w = 480;
  const h = 132;
  const step = series.length > 1 ? w / (series.length - 1) : 0;
  const points = series.map((v, i) => {
    const x = i * step;
    const y = h - 6 - (v / max) * (h - 20);
    return [x, y] as const;
  });
  const linePoints = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPoints = `0,${h} ${linePoints} ${w},${h}`;
  const [lastX, lastY] = points[points.length - 1] ?? [0, h];

  return (
    <div>
      <div className="flex items-baseline">
        <span style={{ fontSize: 13, fontWeight: 600 }}>Reach</span>
        <span
          className="font-[family-name:var(--font-geist-mono)]"
          style={{ marginLeft: 'auto', fontSize: 9.5, color: 'var(--ink-muted)' }}
        >
          WEEKLY · K
        </span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 'auto', marginTop: 10 }}>
        <path d={`M0 33 H${w} M0 66 H${w} M0 99 H${w}`} stroke="var(--border-hairline)" strokeWidth={1} />
        <polygon points={areaPoints} fill="rgba(11,126,133,.08)" />
        <polyline
          points={linePoints}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <circle cx={lastX} cy={lastY} r={4} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2} />
      </svg>
      <div
        className="font-[family-name:var(--font-geist-mono)] flex justify-between"
        style={{ fontSize: 8.5, color: 'var(--ink-faint)', marginTop: 4 }}
      >
        <span>APR</span>
        <span>MAY</span>
        <span>JUN</span>
        <span>JUL</span>
      </div>
    </div>
  );
}

export default ReachChart;
