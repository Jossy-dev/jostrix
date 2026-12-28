/** Splits a command as redis-cli does: on spaces, except inside quotes. */
export function parseCommandLine(line: string): { command: string; args: string[] } | { error: string } {
  const parts: string[] = [];
  let current: string | null = null;
  let quote: '"' | "'" | null = null;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]!;
    if (quote) {
      if (char === '\\' && quote === '"' && index + 1 < line.length) {
        index += 1;
        const next = line[index]!;
        current += next === 'n' ? '\n' : next === 't' ? '\t' : next;
      } else if (char === quote) {
        quote = null;
      } else {
        current += char;
      }
    } else if ((char === '"' || char === "'") && current === null) {
      quote = char;
      current = '';
    } else if (/\s/.test(char)) {
      if (current !== null) {
        parts.push(current);
        current = null;
      }
    } else {
      current = (current ?? '') + char;
    }
  }

  if (quote) {
    return { error: 'Close the quotation mark.' };
  }
  if (current !== null) {
    parts.push(current);
  }
  const [command, ...args] = parts;
  if (!command) {
    return { error: 'Enter a command.' };
  }
  if (!/^[a-z]+$/i.test(command)) {
    return { error: `${command} is not a command.` };
  }
  return { command: command.toUpperCase(), args };
}

/** Shows a reply as redis-cli would. */
export function formatReply(value: unknown, indent = ''): string {
  if (value === null || value === undefined) {
    return '(nil)';
  }
  if (typeof value === 'number') {
    return `(integer) ${value}`;
  }
  if (Array.isArray(value)) {
    return value.length
      ? value.map((item, index) => `${index ? indent : ''}${index + 1}) ${formatReply(item, `${indent}   `)}`).join('\n')
      : '(empty)';
  }
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}
