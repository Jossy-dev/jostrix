import { ImageResponse } from 'next/og';

export const alt = 'JoStrix · Managed Redis-compatible Valkey databases';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function SocialPreview() {
  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        background: '#101113',
        color: '#f7f7f3',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 80px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: 44, letterSpacing: -2, marginBottom: 80 }}>JoStrix</div>
        <div style={{ display: 'flex', fontSize: 88, lineHeight: 1.05, letterSpacing: -5 }}>
          Redis, without
        </div>
        <div style={{ display: 'flex', fontSize: 88, lineHeight: 1.05, letterSpacing: -5 }}>
          the server<span style={{ color: '#ff773d' }}>.</span>
        </div>
        <div style={{ fontSize: 28, color: '#c5c7ca', marginTop: 40 }}>
          Managed Valkey 8 · Montreal, Canada
        </div>
      </div>
      <svg width="360" height="360" viewBox="0 0 36 36" fill="#ff773d">
        <path d="M3 8 18 1l15 7-15 7zM3 12l15 7 15-7v7l-15 7-15-7zM3 23l15 7 15-7v6l-15 7-15-7z" />
      </svg>
    </div>,
    size,
  );
}
