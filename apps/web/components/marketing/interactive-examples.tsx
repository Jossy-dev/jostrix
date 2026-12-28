'use client';

import { useEffect, useRef, useState } from 'react';
import { Database, Monitor, RotateCcw, Layers, Trophy, Eye } from 'lucide-react';
import './interactive-examples.css';

const cases = [
  {
    name: 'Product caching',
    icon: Layers,
    description: 'Read a saved product name without querying your main database on every visit.',
    command: 'GET product:42:name',
    result: '"Studio headphones"',
  },
  {
    name: 'Page views',
    icon: Eye,
    description: 'Count each visit in a single operation, even when two people arrive at once.',
    command: 'INCR views:article:8',
    result: '12,480',
  },
  {
    name: 'Game leaderboards',
    icon: Trophy,
    description: 'Read the top three players from a sorted set, highest score first.',
    command: 'ZRANGE scores 0 2 REV WITHSCORES',
    result: 'Mia 980 · Kai 860 · Leo 720',
  },
] as const;

function useEntrance() {
  const ref = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, entered };
}

function Scene({ name }: { name: (typeof cases)[number]['name'] }) {
  if (name === 'Product caching')
    return (
      <div className="cache-path">
        <div>
          <Monitor />
          App
        </div>
        <span>
          <i />
          <i />
        </span>
        <div>
          <Database />
          Valkey
        </div>
      </div>
    );
  if (name === 'Page views')
    return (
      <div className="view-roll">
        {Array.from('12,480', (digit, i) => (
          <span key={i}>
            <b style={{ animationDelay: i * 75 + 'ms' }}>
              {'12,479'[i]}
              <br />
              {digit}
            </b>
          </span>
        ))}
      </div>
    );
  return (
    <div className="score-bars">
      {(
        [
          ['Kai', 860],
          ['Mia', 980],
          ['Leo', 720],
        ] as const
      ).map(([player, score], i) => (
        <div
          key={player}
          style={{ animationDelay: i * 120 + 'ms', height: (score - 450) / 6 + '%' }}
        >
          {score}
          <strong>{player}</strong>
        </div>
      ))}
    </div>
  );
}

export function UseCases() {
  const [active, setActive] = useState<(typeof cases)[number]>(cases[0]);
  const [run, replay] = useState(0);
  const { ref, entered } = useEntrance();
  return (
    <section className="wrap page-section use-examples" aria-labelledby="use-heading">
      <div>
        <div className="kicker">Use cases</div>
        <h2 id="use-heading">Redis in action</h2>
        <div className="case-picker">
          {cases.map((item) => (
            <button
              type="button"
              key={item.name}
              aria-pressed={item === active}
              onClick={() => {
                setActive(item);
                replay((n) => n + 1);
              }}
            >
              <item.icon aria-hidden size={20} />
              {item.name}
            </button>
          ))}
        </div>
        <p>{active.description}</p>
      </div>
      <div className="case-display mono" ref={ref}>
        <div className="case-toolbar">
          Command simulation
          <button type="button" onClick={() => replay((n) => n + 1)}>
            <RotateCcw size={15} aria-hidden />
            Replay
          </button>
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div key={run} className={entered ? 'playing' : ''}>
            <code>{active.command}</code>
            <div className="case-scene" aria-hidden>
              <Scene name={active.name} />
            </div>
            <div className="case-output">
              <span>Result</span>
              <strong>{active.result}</strong>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const formatter = new Intl.NumberFormat('en-US');
const format = (value: number) => formatter.format(value);
const days = 30;
export function CommandBudget({ allowance }: { allowance: number }) {
  const [daily, setDaily] = useState(12000);
  const total = daily * days;
  const scale = Math.max(allowance, total);
  const remaining = allowance - total;
  const { ref, entered } = useEntrance();
  return (
    <section className="wrap page-section budget-section" aria-labelledby="budget-heading">
      <div className="kicker">Free plan calculator</div>
      <h2 id="budget-heading">How far does free go?</h2>
      <div className="budget-grid">
        <div>
          <label htmlFor="daily-commands">
            Commands per day <strong>{format(daily)}</strong>
          </label>
          <input
            id="daily-commands"
            type="range"
            min="0"
            max="30000"
            step="100"
            value={daily}
            onChange={(event) => setDaily(event.currentTarget.valueAsNumber)}
          />
          <div className="budget-axis mono">
            <span>0</span>
            <span>30,000</span>
          </div>
          <p>
            Estimate 30 days of usage across your workspace. Storage and bandwidth limits apply
            separately.
          </p>
        </div>
        <div ref={ref} className="budget-plot">
          <output htmlFor="daily-commands">
            <strong>{format(total)} commands</strong>
            <span style={{ color: remaining < 0 ? 'var(--danger)' : 'var(--success)' }}>
              {format(Math.abs(remaining))} {remaining < 0 ? 'over the limit' : 'left'}
            </span>
          </output>
          <div aria-hidden className={entered ? 'budget-bars playing' : 'budget-bars'}>
            {Array.from({ length: days }, (_, i) => (
              <div key={i} style={{ height: (((i + 1) * daily) / scale) * 100 + '%' }}>
                <i
                  style={{
                    animationDelay: i * 22 + 'ms',
                    backgroundColor: (i + 1) * daily > allowance ? 'var(--brand)' : 'var(--chart)',
                  }}
                />
              </div>
            ))}
            <span className="mono" style={{ bottom: (allowance / scale) * 100 + '%' }}>
              {format(allowance)} free
            </span>
          </div>
          <div className="budget-axis mono" aria-hidden>
            <span>Day 1</span>
            <span>Day 15</span>
            <span>Day 30</span>
          </div>
        </div>
      </div>
    </section>
  );
}
