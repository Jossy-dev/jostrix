'use client';

import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Copy, LoaderCircle, TerminalSquare } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from '@jostrix/ui';
import { MotionSurface, PresenceSwap } from '@/components/dashboard/motion';
import { StatusBanner } from '@/components/dashboard/state-patterns';
import { apiRequest } from '@/lib/api';
import { copyTextToClipboard } from '@/lib/utils';
import { toast } from 'sonner';

const commandCatalog = [
  {
    command: 'PING',
    label: 'Ping',
    description: 'Checks reachability through the authenticated REST proxy.',
    placeholder: 'Optional argument, one per line',
    example: [],
  },
  {
    command: 'GET',
    label: 'Get',
    description: 'Read a value for a single key.',
    placeholder: 'session:user:42',
    example: ['session:user:42'],
  },
  {
    command: 'SET',
    label: 'Set',
    description: 'Write a key/value pair into the database.',
    placeholder: 'session:user:42\n{"active":true}',
    example: ['session:user:42', '{"active":true}'],
  },
  {
    command: 'INCR',
    label: 'Increment',
    description: 'Increase an integer counter by one.',
    placeholder: 'metrics:signups',
    example: ['metrics:signups'],
  },
  {
    command: 'HSET',
    label: 'Hash set',
    description: 'Write a field inside a hash.',
    placeholder: 'profile:42\nname\nJosiah',
    example: ['profile:42', 'name', 'Josiah'],
  },
  {
    command: 'LRANGE',
    label: 'List range',
    description: 'Read a range of values from a list.',
    placeholder: 'jobs:queue\n0\n9',
    example: ['jobs:queue', '0', '9'],
  },
] as const;

interface CommandResponse {
  result: unknown;
}

export function RunCommandPanel({ databaseId }: { databaseId: string }) {
  const [command, setCommand] = useState<(typeof commandCatalog)[number]['command']>('PING');
  const [argsValue, setArgsValue] = useState('');
  const [result, setResult] = useState<string>('');
  const [lastCommand, setLastCommand] = useState<string>('');
  const [running, setRunning] = useState(false);

  const selectedCommand =
    commandCatalog.find((item) => item.command === command) ?? commandCatalog[0];

  const args = useMemo(
    () =>
      argsValue
        .split('\n')
        .map((value) => value.trim())
        .filter(Boolean),
    [argsValue],
  );

  async function handleRun(event: FormEvent) {
    event.preventDefault();
    setRunning(true);

    try {
      const response = await apiRequest<CommandResponse>(`/rest/${databaseId}/${command.toLowerCase()}`, {
        method: 'POST',
        body: JSON.stringify({ args }),
      });

      setResult(JSON.stringify(response.result, null, 2));
      setLastCommand(`${command} ${args.join(' ')}`.trim());
      toast.success(`${command} completed`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Command failed');
    } finally {
      setRunning(false);
    }
  }

  async function handleCopyResult() {
    try {
      await copyTextToClipboard(result);
      toast.success('Response copied');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Unable to copy response');
    }
  }

  return (
    <MotionSurface>
      <Card className="overflow-hidden border-white/10 bg-[#0c141d]">
        <CardHeader className="border-b border-white/10 pb-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <Badge tone="neutral" className="rounded-full px-3 py-1.5">
                REST playground
              </Badge>
              <CardTitle className="mt-4 text-2xl">Validate the access path before you ship.</CardTitle>
              <CardDescription className="mt-3 max-w-2xl text-sm leading-7">
                Run the safe command subset through the same authenticated REST layer your product can use in
                production. Results return here exactly as the proxy responds.
              </CardDescription>
            </div>
            <div className="rounded-[26px] border border-white/10 bg-[#101925] px-4 py-3 text-sm text-slate-300">
              POST <span className="font-mono text-slate-100">/rest/{databaseId}/{command.toLowerCase()}</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid gap-5 p-6 xl:grid-cols-[0.88fr_1.12fr]">
          <form className="space-y-5" onSubmit={(event) => void handleRun(event)}>
            <div className="grid gap-3 sm:grid-cols-2">
              {commandCatalog.map((item) => {
                const active = item.command === command;

                return (
                  <button
                    key={item.command}
                    type="button"
                    onClick={() => {
                      setCommand(item.command);
                      setArgsValue(item.example.join('\n'));
                    }}
                    className={
                      active
                        ? 'rounded-[26px] border border-white/16 bg-white/[0.06] p-4 text-left text-white transition'
                        : 'rounded-[26px] border border-white/10 bg-[#101925] p-4 text-left text-slate-300 transition hover:border-white/16'
                    }
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium">{item.label}</div>
                      {active ? <CheckCircle2 className="h-4 w-4" /> : null}
                    </div>
                    <div className="mt-2 text-sm leading-6 text-slate-400">{item.description}</div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300" htmlFor="command-name">
                REST command
              </label>
              <Input
                id="command-name"
                value={command}
                onChange={(event) => setCommand(event.target.value.toUpperCase() as typeof command)}
                className="h-12 rounded-2xl bg-[#101925]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-slate-300" htmlFor="command-args">
                Arguments
              </label>
              <textarea
                id="command-args"
                value={argsValue}
                onChange={(event) => setArgsValue(event.target.value)}
                placeholder={selectedCommand.placeholder}
                className="min-h-[180px] w-full resize-none rounded-[26px] border border-white/10 bg-[#101925] px-4 py-3 text-sm leading-7 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-white/20"
              />
              <p className="text-sm leading-6 text-slate-500">
                Put one argument on each line. That keeps commands like <span className="font-mono text-slate-300">HSET</span> and{' '}
                <span className="font-mono text-slate-300">LRANGE</span> readable.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                Example payload: <span className="font-mono text-slate-100">{JSON.stringify({ args: selectedCommand.example })}</span>
              </div>
              <Button type="submit" className="gap-2" disabled={running}>
                {running ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    Running
                  </>
                ) : (
                  <>
                    Run command
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>
          </form>

          <div className="space-y-4">
            <div className="rounded-[30px] border border-white/10 bg-[#101925] p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/20 text-white">
                  <TerminalSquare className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium text-white">Proxy execution</div>
                  <div className="text-sm text-slate-400">{selectedCommand.description}</div>
                </div>
              </div>
            </div>

            {lastCommand ? (
              <StatusBanner
                tone="success"
                title="Latest command completed"
                description={lastCommand}
              />
            ) : null}

            <div className="overflow-hidden rounded-[30px] border border-white/10 bg-[#101925]">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <div>
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Response</div>
                  <div className="mt-1 text-sm text-slate-300">Formatted JSON returned by the REST gateway</div>
                </div>
                {result ? (
                  <Button variant="secondary" size="sm" className="gap-2" onClick={() => void handleCopyResult()}>
                    <Copy className="h-4 w-4" />
                    Copy
                  </Button>
                ) : null}
              </div>

              <PresenceSwap activeKey={result || 'empty'} className="min-h-[300px]">
                {result ? (
                  <pre className="overflow-x-auto p-4 text-sm leading-7 text-emerald-100">
                    <code>{result}</code>
                  </pre>
                ) : (
                  <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 px-6 text-center">
                    <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-slate-300">
                      Choose a command, supply arguments, then run it through the proxy.
                    </div>
                    <div className="max-w-md text-sm leading-6 text-slate-500">
                      This is useful for testing credential flow, validating access, and confirming the database
                      is ready before wiring the REST endpoint into your app.
                    </div>
                  </div>
                )}
              </PresenceSwap>
            </div>
          </div>
        </CardContent>
      </Card>
    </MotionSurface>
  );
}
