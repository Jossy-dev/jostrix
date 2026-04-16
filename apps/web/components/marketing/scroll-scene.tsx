'use client';

import type { MotionValue } from 'framer-motion';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { useRef } from 'react';
import { Badge } from '@jostrix/ui';
import { getRevealRange, splitWords } from '@/lib/landing-text';

interface ScrollSceneProps {
  eyebrow: string;
  title: string;
  description: string;
  notes: string[];
  heightClass?: string;
  children: (args: { progress: MotionValue<number>; reducedMotion: boolean }) => React.ReactNode;
}

export function ScrollScene({
  eyebrow,
  title,
  description,
  notes,
  heightClass = 'min-h-[280svh]',
  children,
}: ScrollSceneProps) {
  const sceneRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({
    target: sceneRef,
    offset: ['start start', 'end end'],
  });
  const progress = useSpring(scrollYProgress, {
    stiffness: prefersReducedMotion ? 260 : 120,
    damping: prefersReducedMotion ? 42 : 24,
    mass: 0.3,
  });
  const copyY = useTransform(progress, [0, 1], [36, -36]);
  const copyOpacity = useTransform(progress, [0, 0.1, 0.9, 1], [0.42, 1, 1, 0.46]);
  const copyBlur = useTransform(progress, [0, 0.12, 0.88, 1], ['blur(10px)', 'blur(0px)', 'blur(0px)', 'blur(8px)']);
  const copyStyle = prefersReducedMotion ? {} : { y: copyY, opacity: copyOpacity, filter: copyBlur };

  return (
    <section
      ref={sceneRef}
      className={`relative ${prefersReducedMotion ? 'min-h-[120svh]' : heightClass}`}
    >
      <div className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.06),transparent_40%)]" />
        <div className="pointer-events-none absolute inset-0 site-grid opacity-20" />
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
          <motion.div style={copyStyle} className="relative z-10 flex flex-col justify-center">
            <Badge tone="info" className="w-fit rounded-full px-4 py-2">
              {eyebrow}
            </Badge>
            <SplitRevealText
              progress={progress}
              text={title}
              as="h2"
              className="mt-6 max-w-xl text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl"
            />
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">{description}</p>
            <div className="mt-8 grid gap-3">
              {notes.map((note, index) => (
                <SceneNote
                  key={note}
                  label={note}
                  index={index}
                  count={notes.length}
                  progress={progress}
                />
              ))}
            </div>
          </motion.div>
          <div className="relative flex min-h-[28rem] items-center">{children({ progress, reducedMotion: prefersReducedMotion })}</div>
        </div>
      </div>
    </section>
  );
}

interface SplitRevealTextProps {
  as?: 'h1' | 'h2' | 'p';
  className?: string;
  progress: MotionValue<number>;
  text: string;
  start?: number;
  end?: number;
}

export function SplitRevealText({
  as = 'h2',
  className,
  progress,
  text,
  start = 0.08,
  end = 0.78,
}: SplitRevealTextProps) {
  const words = splitWords(text);
  const Tag = as;

  return (
    <Tag aria-label={text} className={className}>
      {words.map((word, index) => (
        <RevealWord
          key={`${word}-${index}`}
          index={index}
          total={words.length}
          word={word}
          progress={progress}
          start={start}
          end={end}
        />
      ))}
    </Tag>
  );
}

function RevealWord({
  word,
  index,
  total,
  progress,
  start,
  end,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  start: number;
  end: number;
}) {
  const [from, to] = getRevealRange(index, total, start, end);
  const opacity = useTransform(progress, [from, to], [0.16, 1]);
  const y = useTransform(progress, [from, to], ['0.7em', '0em']);
  const filter = useTransform(progress, [from, to], ['blur(10px)', 'blur(0px)']);

  return (
    <motion.span
      aria-hidden="true"
      className="mr-[0.32em] inline-block will-change-transform"
      style={{ opacity, y, filter }}
    >
      {word}
    </motion.span>
  );
}

function SceneNote({
  label,
  index,
  count,
  progress,
}: {
  label: string;
  index: number;
  count: number;
  progress: MotionValue<number>;
}) {
  const start = 0.12 + (index / Math.max(count, 1)) * 0.28;
  const end = start + 0.22;
  const opacity = useTransform(progress, [start, end], [0.38, 1]);
  const x = useTransform(progress, [start, end], [16, 0]);

  return (
    <motion.div
      className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-slate-200"
      style={{ opacity, x }}
    >
      {label}
    </motion.div>
  );
}
