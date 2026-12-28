export function isDashboardNavActive(pathname: string, href: string) {
  if (href === '/app') {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
