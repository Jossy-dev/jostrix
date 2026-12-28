import './globals.css';
import './public.css';
import './workspace.css';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Providers from './providers';
import { siteUrl } from '@/lib/site';

const sans = localFont({
  src: '../../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2',
  variable: '--font-sans',
  weight: '100 900',
  display: 'swap',
});
const mono = localFont({
  src: '../../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2',
  variable: '--font-mono',
  weight: '100 900',
  display: 'swap',
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'JoStrix', template: '%s · JoStrix' },
  description: 'Managed Redis-compatible Valkey databases with TLS, a REST API and visible usage.',
  applicationName: 'JoStrix',
  twitter: { card: 'summary_large_image' },
};
const themeScript = `try{var t=localStorage.getItem('jostrix-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch{}`;
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={sans.variable + ' ' + mono.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
