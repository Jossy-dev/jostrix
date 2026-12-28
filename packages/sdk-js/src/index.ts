export interface ClientOptions {
  baseUrl: string;
  apiKey?: string;
}

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  // The API may live under a path such as https://example.com/api, which `new URL` would drop.
  const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, init);
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`JoStrix API error ${response.status}: ${errorBody}`);
  }

  return (await response.json()) as T;
}

export class JoStrixClient {
  constructor(private readonly options: ClientOptions) {}

  async me<T>() {
    return request<T>(this.options.baseUrl, '/me', {
      headers: this.headers(),
    });
  }

  async listProjects<T>() {
    return request<T>(this.options.baseUrl, '/projects', {
      headers: this.headers(),
    });
  }

  async createDatabase<T>(body: unknown) {
    return request<T>(this.options.baseUrl, '/databases', {
      method: 'POST',
      headers: this.headers({ 'content-type': 'application/json' }),
      body: JSON.stringify(body),
    });
  }

  async runCommand<T>(databaseId: string, command: string, args: string[]) {
    return request<T>(this.options.baseUrl, `/rest/${databaseId}/${command}`, {
      method: 'POST',
      headers: this.headers({ 'content-type': 'application/json' }),
      body: JSON.stringify({ args }),
    });
  }

  private headers(extra: HeadersInit = {}) {
    return {
      ...extra,
      ...(this.options.apiKey ? { authorization: `Bearer ${this.options.apiKey}` } : {}),
    };
  }
}
