'use client';

export function PatternInsight() {
  return (
    <div
      style={{
        background: '#0b0f10',
        borderRadius: '16px',
        padding: '15px 17px',
        color: '#f3f6f6',
      }}
    >
      <div className="flex items-center gap-[7px] text-[12.5px] font-semibold">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="var(--accent-on-dark)">
          <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
        </svg>
        Pattern insights
      </div>
      <div
        className="text-[11.5px] mt-[7px]"
        style={{ lineHeight: 1.55, color: 'rgba(243,246,246,.75)' }}
      >
        Pattern insights appear once you have enough ideas.
      </div>
    </div>
  );
}

export default PatternInsight;
