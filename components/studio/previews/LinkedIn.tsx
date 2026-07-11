import type { PreviewProps } from './types';
import { imgAreaBg } from './types';

export function LinkedIn({ business, caption, imgGen, imgUrl }: PreviewProps) {
  return (
    <div
      style={{
        width: 300,
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 2px 6px rgba(11,15,16,.06), 0 16px 40px rgba(11,15,16,.1)',
        overflow: 'hidden',
        fontFamily: "'Geist', sans-serif",
        color: '#0b0f10',
      }}
    >
      <div style={{ display: 'flex', gap: 9, padding: '12px 13px 8px' }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 8,
            background: business.color,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontSize: 13,
            fontWeight: 600,
            flex: 'none',
          }}
        >
          {business.short}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>{business.name}</div>
          <div style={{ fontSize: 10, color: '#647070' }}>{business.followers} followers</div>
          <div style={{ fontSize: 10, color: '#647070' }}>1h · Edited</div>
        </div>
        <span style={{ marginLeft: 'auto', color: '#0A66C2', fontSize: 11.5, fontWeight: 600, flex: 'none' }}>
          + Follow
        </span>
      </div>

      <div
        style={{
          padding: '0 13px 10px',
          fontSize: 12,
          lineHeight: 1.5,
          whiteSpace: 'pre-wrap',
          display: '-webkit-box',
          WebkitLineClamp: 8,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {caption}
      </div>

      <div style={{ width: '100%', height: 150, background: imgAreaBg(business, imgGen, imgUrl) }} />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: '7px 13px',
          fontSize: 10,
          color: '#647070',
          borderBottom: '1px solid #eef2f2',
        }}
      >
        <span>👍 84 · 12 comments</span>
        <span style={{ marginLeft: 'auto' }}>3 reposts</span>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          padding: '7px 6px',
          fontSize: 11,
          fontWeight: 600,
          color: '#4f5a5b',
        }}
      >
        <span>Like</span>
        <span>Comment</span>
        <span>Repost</span>
        <span>Send</span>
      </div>
    </div>
  );
}

export default LinkedIn;
