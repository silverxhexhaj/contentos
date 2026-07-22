export interface PhoneFrameProps {
  children: React.ReactNode;
}

/**
 * Device-chrome wrapper for the vertical/reel previews — a dark bezel, an
 * iOS-style status bar overlay ("9:41" + signal/wifi/battery glyphs), and a
 * home-indicator pill at the bottom. Purely presentational: the caller's
 * content fills the screen edge to edge, so it should clip to rounded
 * corners on its own (or rely on this wrapper's overflow: hidden).
 */
export function PhoneFrame({ children }: PhoneFrameProps) {
  return (
    <div
      style={{
        display: 'inline-block',
        padding: 9,
        borderRadius: 32,
        background: 'linear-gradient(180deg, #202024, #08080a)',
        boxShadow: '0 2px 6px rgba(11,15,16,.14), 0 22px 50px rgba(11,15,16,.26)',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 216,
          overflow: 'hidden',
          borderRadius: 24,
          background: '#101013',
        }}
      >
        {/* Status bar */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '7px 15px 0',
            fontFamily: "'Geist', sans-serif",
            fontSize: 10,
            fontWeight: 700,
            color: '#fff',
            pointerEvents: 'none',
          }}
        >
          <span>9:41</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            {/* Signal */}
            <svg width="12" height="8" viewBox="0 0 12 8" fill="#fff" aria-hidden="true">
              <rect x="0" y="5" width="2" height="3" rx="0.5" />
              <rect x="3.3" y="3.3" width="2" height="4.7" rx="0.5" />
              <rect x="6.6" y="1.6" width="2" height="6.4" rx="0.5" />
              <rect x="9.9" y="0" width="2" height="8" rx="0.5" />
            </svg>
            {/* Wifi */}
            <svg
              width="12"
              height="9"
              viewBox="0 0 12 9"
              fill="none"
              stroke="#fff"
              strokeWidth={1.1}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M1 3.3 A8 8 0 0 1 11 3.3" />
              <path d="M3 5.6 A5 5 0 0 1 9 5.6" />
              <circle cx="6" cy="8" r="1" fill="#fff" stroke="none" />
            </svg>
            {/* Battery */}
            <svg width="18" height="9" viewBox="0 0 18 9" fill="none" aria-hidden="true">
              <rect x="0.5" y="0.5" width="14.5" height="8" rx="2" stroke="#fff" strokeOpacity={0.7} />
              <rect x="2" y="2" width="11.5" height="5" rx="1" fill="#fff" />
              <rect x="15.5" y="3" width="1.5" height="3" rx="0.7" fill="#fff" fillOpacity={0.7} />
            </svg>
          </div>
        </div>

        {children}

        {/* Home indicator */}
        <div
          style={{
            position: 'absolute',
            bottom: 6,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 60,
            height: 4,
            borderRadius: 2,
            background: 'rgba(255,255,255,.75)',
            zIndex: 5,
            pointerEvents: 'none',
          }}
        />
      </div>
    </div>
  );
}

export default PhoneFrame;
