import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { siteConfig } from '@/config/site';

// Social card shared by every page (see `siteConfig.ogImage`), rendered once at build time.
export const alt = siteConfig.ogImage.alt;
export const size = { width: siteConfig.ogImage.width, height: siteConfig.ogImage.height };
export const contentType = 'image/png';

// Brand palette from globals.css and the site's Syne display font, as on the home hero
const CREAM = '#fffef2';
const DARK = '#191918';
const MUTED = '#76766f';

const [syneRegular, syneBold, logoSvg] = await Promise.all([
  readFile(join(process.cwd(), 'assets/og/Syne-Regular.ttf')),
  readFile(join(process.cwd(), 'assets/og/Syne-Bold.ttf')),
  readFile(join(process.cwd(), 'public/logo.svg'), 'base64'),
]);
const logoSrc = `data:image/svg+xml;base64,${logoSvg}`;

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '72px 80px',
          backgroundColor: CREAM,
          color: DARK,
          fontFamily: 'Syne',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <img src={logoSrc} width={64} height={64} alt="" />
          <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, letterSpacing: '-0.02em' }}>
            {siteConfig.name}
          </div>
        </div>

        {/* The home hero headline: "The oracle layer for onchain AI" */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontSize: 92,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
          }}
        >
          <div style={{ display: 'flex' }}>
            <span>The&nbsp;</span>
            <span style={{ fontWeight: 700 }}>oracle layer</span>
          </div>
          <div style={{ display: 'flex' }}>
            <span>for&nbsp;</span>
            <span style={{ fontWeight: 700 }}>onchain AI</span>
          </div>
        </div>

        <div style={{ display: 'flex', fontSize: 28, color: MUTED }}>
          {new URL(siteConfig.url).host}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Syne', data: syneRegular, weight: 400, style: 'normal' },
        { name: 'Syne', data: syneBold, weight: 700, style: 'normal' },
      ],
    },
  );
}
