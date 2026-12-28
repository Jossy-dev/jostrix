import { describe, expect, it } from 'vitest';
import { connectionSnippets, hideSecrets } from './snippets';

const details = {
  endpoint: { host: 'example.com', port: 8400 },
  isTls: true,
  restUrl: 'https://example.com/api/rest/db_1',
  password: 'p@ss/word',
  token: 'jxrt_secret',
};
const codeFor = (key: string, overrides = {}) =>
  connectionSnippets({ ...details, ...overrides }).find((item) => item.key === key)?.code;

describe('connectionSnippets', () => {
  it('escapes the password so that the URL stays valid', () => {
    expect(codeFor('url')).toBe('rediss://default:p%40ss%2Fword@example.com:8400');
  });

  it('keeps placeholders readable', () => {
    expect(codeFor('url', { password: '<password>', isTls: false })).toBe(
      'redis://default:<password>@example.com:8400',
    );
  });

  it('uses the token, not the password, for REST', () => {
    expect(codeFor('rest')).toContain('Bearer jxrt_secret');
    expect(codeFor('rest')).not.toContain('p@ss');
  });
});

describe('hideSecrets', () => {
  it('hides every form of a secret', () => {
    for (const { code } of connectionSnippets(details)) {
      const hidden = hideSecrets(code, [details.password, details.token]);
      expect(hidden).not.toContain('p%40ss');
      expect(hidden).not.toContain('jxrt_secret');
    }
  });

  it('changes nothing without secrets', () => {
    expect(hideSecrets('code', [null, undefined])).toBe('code');
  });
});
