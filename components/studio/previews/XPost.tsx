import type { PreviewProps } from './types';
import { imgAreaBg } from './types';

export function XPost({ business, caption, imgGen, imgUrl }: PreviewProps) {
  return (
    <div
      style={{
        width: 300,
        background: '#fff',
        borderRadius: 14,
        boxShadow: '0 2px 6px rgba(11,15,16,.06), 0 16px 40px rgba(11,15,16,.1)',
        padding: '13px 14px',
        fontFamily: "'Geist', sans-serif",
        color: '#0b0f10',
      }}
    >
      <div style={{ display: 'flex', gap: 9 }}>
        <div
          style={{
            width: 34,
            height: 34,
            flex: 'none',
            borderRadius: '50%',
            background: business.color,
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          {business.short}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5 }}>
            <span style={{ fontWeight: 700 }}>{business.name}</span>{' '}
            <span style={{ color: '#647070' }}>@{business.handle} · 2h</span>
          </div>
          <div
            style={{
              fontSize: 12.5,
              lineHeight: 1.5,
              marginTop: 3,
              whiteSpace: 'pre-wrap',
              display: '-webkit-box',
              WebkitLineClamp: 9,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {caption}
          </div>
          <div
            style={{
              width: '100%',
              height: 140,
              borderRadius: 12,
              border: '1px solid #e3e9e8',
              background: imgAreaBg(business, imgGen, imgUrl),
              marginTop: 9,
            }}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 9,
              fontSize: 10.5,
              color: '#647070',
              paddingRight: 20,
            }}
          >
            <span>💬 12</span>
            <span>⇄ 8</span>
            <span>♡ 214</span>
            <span>▲ 8.4k</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default XPost;
