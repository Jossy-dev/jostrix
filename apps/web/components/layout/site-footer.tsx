import Link from 'next/link';
import { Brand } from './brand';
import { ThemeSwitch } from './theme';

const links = [
  ['Pricing', '/pricing'],
  ['Quickstart', '/docs'],
  ['REST API', '/docs/rest-api'],
  ['Redis compatibility', '/docs/redis-compatibility'],
  ['Security', '/security'],
  ['Contact', '/contact'],
];
export function SiteFooter() {
  return (
    <footer className="site-foot border-t border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-9">
        <Link href="/" aria-label="JoStrix home">
          <Brand />
        </Link>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-sm text-copy">
          {links.map(([label, href]) => (
            <Link key={href} href={href!} className="flex min-h-11 items-center hover:text-accent">
              {label}
            </Link>
          ))}
        </nav>
        <ThemeSwitch system />
      </div>
    </footer>
  );
}
