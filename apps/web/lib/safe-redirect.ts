/** Only follows links into the dashboard, so a crafted sign-in link cannot lead to another site. */
export function safeRedirect(path: string | undefined) {
  return path && /^\/app(?:[/?#]|$)/.test(path) ? path : '/app';
}
