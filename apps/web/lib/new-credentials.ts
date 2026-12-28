/**
 * The password and token of a database are shown once. They stay in this browser tab until the
 * person dismisses them or signs out, so that a refresh does not lose them.
 */
export interface NewCredentials {
  redisPassword: string;
  restToken: string;
}

const prefix = 'jostrix-credentials:';

export function rememberCredentials(databaseId: string, { redisPassword, restToken }: NewCredentials) {
  try {
    window.sessionStorage.setItem(prefix + databaseId, JSON.stringify({ redisPassword, restToken }));
  } catch {
    // Storage can be blocked. The credentials can still be replaced from the database page.
  }
}

export function recallCredentials(databaseId: string): NewCredentials | null {
  try {
    const value = window.sessionStorage.getItem(prefix + databaseId);
    return value ? (JSON.parse(value) as NewCredentials) : null;
  } catch {
    return null;
  }
}

export function forgetCredentials(databaseId?: string) {
  try {
    const keys = databaseId
      ? [prefix + databaseId]
      : Object.keys(window.sessionStorage).filter((key) => key.startsWith(prefix));
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Nothing was stored.
  }
}
