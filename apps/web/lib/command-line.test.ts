import { describe, expect, it } from 'vitest';
import { formatReply, parseCommandLine } from './command-line';

describe('parseCommandLine', () => {
  it('splits on spaces', () => {
    expect(parseCommandLine('  set greeting   hello ')).toEqual({ command: 'SET', args: ['greeting', 'hello'] });
  });

  it('keeps quoted text together, including JSON and empty values', () => {
    expect(parseCommandLine(`SET user '{"name":"Ada Lovelace"}'`)).toEqual({
      command: 'SET',
      args: ['user', '{"name":"Ada Lovelace"}'],
    });
    expect(parseCommandLine('SET note "say \\"hi\\""')).toEqual({ command: 'SET', args: ['note', 'say "hi"'] });
    expect(parseCommandLine('SET empty ""')).toEqual({ command: 'SET', args: ['empty', ''] });
  });

  it('keeps quotes that are inside a value', () => {
    expect(parseCommandLine('SET user {"name":"Ada"}')).toEqual({
      command: 'SET',
      args: ['user', '{"name":"Ada"}'],
    });
  });

  it('explains input it cannot run', () => {
    expect(parseCommandLine('   ')).toEqual({ error: 'Enter a command.' });
    expect(parseCommandLine('SET a "b')).toEqual({ error: 'Close the quotation mark.' });
    expect(parseCommandLine('../x')).toEqual({ error: '../x is not a command.' });
  });
});

describe('formatReply', () => {
  it('matches what redis-cli shows', () => {
    expect(formatReply('OK')).toBe('OK');
    expect(formatReply(3)).toBe('(integer) 3');
    expect(formatReply(null)).toBe('(nil)');
    expect(formatReply([])).toBe('(empty)');
    expect(formatReply(['a', 'b'])).toBe('1) a\n2) b');
  });
});
