import { Engine } from '../marketing/engine';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a
        className="sr-only focus:not-sr-only focus:fixed left-3 top-3 z-[60] bg-surface p-3"
        href="#content"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="content" className="public-main flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** Centers a sign-in card. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <PublicShell>
      <div className="auth-layout wrap">
        {children}
        <Engine compact />
      </div>
    </PublicShell>
  );
}
