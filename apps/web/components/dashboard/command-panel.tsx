'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ALLOWED_REDIS_COMMANDS } from '@jostrix/config';
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { apiRequest } from '@/lib/api';
import { formatReply, parseCommandLine } from '@/lib/command-line';

interface Entry {
  id: number;
  line: string;
  reply: string;
  isError: boolean;
}

const maxEntries = 20;
const commandNames = ALLOWED_REDIS_COMMANDS.map((name) => name.toUpperCase());

export function CommandPanel({ databaseId }: { databaseId: string }) {
  const queryClient = useQueryClient();
  const id = useId();
  const [line, setLine] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  // State only updates on the next render, which is too late for a fast second click.
  const isLocked = useRef(false);

  async function handleRun(event: FormEvent) {
    event.preventDefault();
    if (isLocked.current) {
      return;
    }
    const finish = (reply: string, isError: boolean) =>
      setEntries((current) =>
        [{ id: (current[0]?.id ?? 0) + 1, line: line.trim(), reply, isError }, ...current].slice(0, maxEntries),
      );

    const parsed = parseCommandLine(line);
    if ('error' in parsed) {
      finish(parsed.error, true);
      return;
    }
    isLocked.current = true;
    setIsRunning(true);
    try {
      const { result } = await apiRequest<{ result: unknown }>(
        `/rest/${databaseId}/${parsed.command.toLowerCase()}`,
        { method: 'POST', body: JSON.stringify({ args: parsed.args }) },
      );
      finish(formatReply(result), false);
      // Keeps a next command that was typed while this one was running.
      setLine((current) => (current === line ? '' : current));
      void queryClient.invalidateQueries({ queryKey: ['database', databaseId] });
    } catch (error) {
      finish(error instanceof Error ? error.message : 'The command failed.', true);
    } finally {
      isLocked.current = false;
      setIsRunning(false);
    }
  }

  return (
    <Card className="command">
      <CardHeader>
        <CardTitle>Run a command</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form className="flex gap-3" onSubmit={(event) => void handleRun(event)}>
          <Input
            aria-label="Command"
            aria-describedby={`${id}-help`}
            value={line}
            onChange={(event) => setLine(event.target.value)}
            placeholder="SET greeting hello"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="font-mono"
          />
          <Button type="submit" disabled={isRunning || !line.trim()}>
            {isRunning ? 'Running…' : 'Run'}
          </Button>
        </form>
        <details id={`${id}-help`} className="text-sm text-muted">
          <summary className="w-fit cursor-pointer rounded hover:text-ink">Available commands</summary>
          <p className="mt-2 font-mono text-xs leading-6">{commandNames.join('  ')}</p>
          <p className="mt-2 leading-6">
            Put values with spaces in quotes. Use a Redis client for other commands. Commands run here count towards
            your allowance.
          </p>
        </details>
        <ol aria-label="Results, newest first" aria-live="polite" className="space-y-3 font-mono text-sm empty:hidden">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-line bg-inset p-3">
              <div className="break-all text-muted">&gt; {entry.line}</div>
              <pre
                className={`mt-1 max-h-72 overflow-auto whitespace-pre-wrap break-all ${entry.isError ? 'text-danger' : 'text-ink'}`}
              >
                {entry.reply}
              </pre>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
