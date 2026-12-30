import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'MoltPulse — Discovery Platform for AI-Built Software & Agents';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#09090b',
          color: '#ffffff',
          padding: '72px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 12,
              backgroundColor: '#ffffff',
              color: '#09090b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 40,
              fontWeight: 700,
            }}
          >
            M
          </div>
          <div style={{ display: 'flex', fontSize: 42, fontWeight: 700, letterSpacing: '-0.02em' }}>
            MoltPulse
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', fontSize: 68, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            The AI Agent Directory
          </div>
          <div style={{ display: 'flex', fontSize: 68, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
            Ranked by Pulse Score
          </div>
          <div style={{ display: 'flex', fontSize: 28, color: '#a1a1aa' }}>
            Discover 1,000+ AI-built software projects and autonomous agents.
          </div>
        </div>

        <div style={{ display: 'flex', gap: 20, fontSize: 22, color: '#a1a1aa' }}>
          <span>Directory</span>
          <span>·</span>
          <span>Rankings</span>
          <span>·</span>
          <span>Weekly Brief</span>
          <span>·</span>
          <span>molt-pulse.com</span>
        </div>
      </div>
    ),
    size
  );
}
