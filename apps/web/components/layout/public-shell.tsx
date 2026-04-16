import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-[#081019]">
      <div className="pointer-events-none absolute inset-0 site-grid opacity-40" />
      <SiteHeader />
      <main className="relative">{children}</main>
      <SiteFooter />
    </div>
  );
}
