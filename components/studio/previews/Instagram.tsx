import type { PreviewProps } from './types';
import { imgAreaBg, imgPadForRatio, firstLine, truncate } from './types';

export function Instagram({ business, caption, hashtags, imgRatio, imgGen, imgUrl }: PreviewProps) {
  const hook = firstLine(caption);
  const tags = hashtags.slice(0, 3).join(' ');

  return (
    <div
      style={{
        width: 282,
        background: '#fff',
        borderRadius: 14,
        boxShadow: '0 2px 6px rgba(11,15,16,.06), 0 16px 40px rgba(11,15,16,.1)',
        overflow: 'hidden',
        fontFamily: "'Geist', sans-serif",
        color: '#0b0f10',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 11px' }}>
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: '50%',
            background: business.color,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontSize: 10,
            fontWeight: 600,
            flex: 'none',
          }}
        >
          {business.short}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 600 }}>{business.handle}</div>
          <div style={{ fontSize: 9, color: '#647070' }}>Original audio</div>
        </div>
        <span style={{ color: '#4f5a5b', fontWeight: 700, letterSpacing: 1 }}>···</span>
      </div>

      <div
        style={{
          width: '100%',
          paddingTop: imgPadForRatio(imgRatio),
          position: 'relative',
          background: imgAreaBg(business, imgGen, imgUrl),
        }}
      >
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', padding: 12 }}>
          <span
            style={{
              fontSize: 13,
              fontWeight: 700,
              color: 'rgba(11,15,16,.75)',
              lineHeight: 1.3,
              textShadow: '0 1px 8px rgba(243,246,246,.8)',
            }}
          >
            {hook}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px 4px' }}>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="#0b0f10" strokeWidth={1.3}>
          <path d="M8 13 C8 13 2 9.5 2 5.8 A3 3 0 0 1 8 4.2 A3 3 0 0 1 14 5.8 C14 9.5 8 13 8 13 Z" />
        </svg>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="#0b0f10" strokeWidth={1.3}>
          <path d="M13.5 8 A5.5 5.5 0 1 0 8 13.5 L13.5 13.5 Z" />
        </svg>
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="#0b0f10" strokeWidth={1.3}>
          <path d="M14 2 L7 9 M14 2 L9.5 14 L7 9 L2 6.5 Z" />
        </svg>
        <svg
          width="18"
          height="18"
          viewBox="0 0 16 16"
          fill="none"
          stroke="#0b0f10"
          strokeWidth={1.3}
          style={{ marginLeft: 'auto' }}
        >
          <path d="M3.5 2 H12.5 V14 L8 10.5 L3.5 14 Z" />
        </svg>
      </div>

      <div style={{ padding: '2px 12px 12px' }}>
        <div style={{ fontSize: 11.5, fontWeight: 600 }}>1,248 likes</div>
        <div
          style={{
            fontSize: 11.5,
            lineHeight: 1.45,
            marginTop: 3,
            display: '-webkit-box',
            WebkitLineClamp: 4,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          <span style={{ fontWeight: 600 }}>{business.handle}</span> {truncate(caption, 180)}
        </div>
        <div style={{ fontSize: 11, color: '#0b7e85', marginTop: 3 }}>{tags}</div>
        <div style={{ fontSize: 10.5, color: '#647070', marginTop: 4 }}>View all 32 comments</div>
        <div
          style={{
            fontFamily: "'Geist Mono', monospace",
            fontSize: 8,
            color: '#647070',
            marginTop: 5,
            letterSpacing: '.06em',
          }}
        >
          JULY 10 · 09:30
        </div>
      </div>
    </div>
  );
}

export default Instagram;
