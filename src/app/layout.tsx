import type { Metadata } from 'next';
import { Syne } from 'next/font/google';
import Script from 'next/script';
import { RootProvider } from 'pzzadocs/ui';

import './globals.css';
import 'pzzadocs/styles.css';
import { Providers } from './providers';
import { AddressNotice } from '@/components/shared/address-notice';
import { siteConfig } from '@/config/site';
import config from '@/docs.config';
import { buildPageMetadata } from '@/lib/page-metadata';
import { serializeJsonLd, siteJsonLd } from '@/lib/structured-data';

const syne = Syne({
  variable: '--font-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  // Bing Webmaster Tools ownership (same account token as code.pzza.works).
  verification: { other: { "msvalidate.01": "363B0DFA9ECF2792593F83F47BF93145" } },
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  // The home page is a client component, so its canonical lives here; every other route sets its own
  ...buildPageMetadata('/'),
  // Title, description, and image are filled in from each page's own metadata
  twitter: {
    card: 'summary_large_image',
  },
  // Same name as the shared Organization node in the structured data
  authors: [{ name: 'pzzaworks', url: 'https://pzza.works' }],
  creator: 'pzzaworks',
  publisher: 'pzzaworks',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${syne.variable} font-sans antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteJsonLd) }}
        />
        {/* Rybbit loads through the same-origin proxy in app/api/rybbit, so the CSP stays 'self' */}
        {siteConfig.rybbitSiteId ? (
          <Script
            src="/api/rybbit/script.js"
            data-site-id={siteConfig.rybbitSiteId}
            strategy="beforeInteractive"
          />
        ) : null}
        <RootProvider theme={config.theme} search={config.search}>
          <AddressNotice />
          <Providers>{children}</Providers>
        </RootProvider>
      </body>
    </html>
  );
}
