import type { PreviewProps } from './types';
import { imgAreaBg, truncate } from './types';

export interface VerticalProps extends PreviewProps {
  /** tt = TikTok ("For You"), yt = YouTube Shorts ("Shorts"), ig = Instagram Reels */
  variant: 'tt' | 'yt' | 'ig';
  /**
   * When true, this preview is nested inside a `PhoneFrame` — drop its own
   * floating card shadow/corners so the frame owns the outer device chrome
   * (avoids a double bezel).
   */
  framed?: boolean;
}

export function Vertical({ business, caption, imgGen, imgUrl, variant, framed }: VerticalProps) {
  const topLabel = variant === 'yt' ? 'Shorts' : variant === 'ig' ? 'Reels' : 'For You';
  const audioLine = variant === 'yt' ? `${business.name} · original` : `original sound — ${business.handle}`;

  return (
    <div
      style={{
        width: 216,
        height: 384,
        background: '#101013',
        borderRadius: framed ? 0 : 18,
        boxShadow: framed ? 'none' : '0 2px 6px rgba(11,15,16,.1), 0 20px 48px rgba(11,15,16,.2)',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Geist', sans-serif",
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: imgAreaBg(business, imgGen, imgUrl),
          opacity: imgUrl ? 1 : 0.6,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(16,16,19,0) 55%, rgba(16,16,19,.75))',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: framed ? 26 : 10,
          left: 0,
          right: 0,
          textAlign: 'center',
          fontSize: 10,
          color: 'rgba(255,255,255,.8)',
          fontWeight: 600,
        }}
      >
        {topLabel}
      </div>

      <div
        style={{
          position: 'absolute',
          right: 9,
          bottom: 74,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          alignItems: 'center',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'rgba(255,255,255,.16)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <svg width="15" height="15" viewBox="0 0 16 16" fill="#fff">
              <path d="M8 13 C8 13 2 9.5 2 5.8 A3 3 0 0 1 8 4.2 A3 3 0 0 1 14 5.8 C14 9.5 8 13 8 13 Z" />
            </svg>
          </div>
          <div style={{ fontSize: 8.5, color: '#fff', marginTop: 3 }}>24.1k</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'rgba(255,255,255,.16)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="#fff">
              <path d="M13.5 8 A5.5 5.5 0 1 0 8 13.5 L13.5 13.5 Z" />
            </svg>
          </div>
          <div style={{ fontSize: 8.5, color: '#fff', marginTop: 3 }}>312</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: '50%',
              background: 'rgba(255,255,255,.16)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#fff" strokeWidth={1.4}>
              <path d="M14 2 L7 9 M14 2 L9.5 14 L7 9 L2 6.5 Z" />
            </svg>
          </div>
          <div style={{ fontSize: 8.5, color: '#fff', marginTop: 3 }}>Share</div>
        </div>
      </div>

      <div style={{ position: 'absolute', left: 10, right: 52, bottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>@{business.handle}</div>
        <div
          style={{
            fontSize: 10,
            color: 'rgba(255,255,255,.9)',
            lineHeight: 1.4,
            marginTop: 4,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {truncate(caption, 180)}
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 9,
            color: 'rgba(255,255,255,.75)',
            marginTop: 6,
          }}
        >
          <span>♪</span>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{audioLine}</span>
        </div>
      </div>
    </div>
  );
}

export default Vertical;
