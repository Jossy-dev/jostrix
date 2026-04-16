'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { LucideIcon } from 'lucide-react';
import { ArrowRight, Database, Lock, Radar, Workflow } from 'lucide-react';
import { Badge, Button } from '@jostrix/ui';
import { plans } from '@/lib/content';
import { formatCompactNumber, formatCurrency } from '@/lib/utils';
import { AppendixSkeleton, StoryVisualSkeleton } from './landing-loading';

gsap.registerPlugin(ScrollTrigger);

const RuntimeTopologyPanel = dynamic(
  () => import('./runtime-topology-panel').then((module) => module.RuntimeTopologyPanel),
  {
    loading: () => <StoryVisualSkeleton />,
  },
);

const LandingAppendix = dynamic(
  () => import('./landing-appendix').then((module) => module.LandingAppendix),
  {
    loading: () => <AppendixSkeleton />,
  },
);

const storyFrames = [
  {
    step: 'Step 1',
    eyebrow: 'Create a project',
    title: 'Start with a project for your app or team.',
    description:
      'Projects give every database a clear home. They keep ownership, environments, and billing tied to the same place before any infrastructure is created.',
    notes: ['Choose who owns the project', 'Separate staging and production cleanly', 'Keep billing tied to the right product'],
    icon: Workflow,
  },
  {
    step: 'Step 2',
    eyebrow: 'Create a database',
    title: 'JoStrix provisions the database on a runtime host.',
    description:
      'When you create a database, JoStrix sends the request to a host, tracks the provisioning task, and waits until the instance is actually ready.',
    notes: ['Provisioning runs in the background', 'Host assignment is tracked', 'You can see when the database is ready'],
    icon: Database,
  },
  {
    step: 'Step 3',
    eyebrow: 'Connect and monitor',
    title: 'Then you connect and watch usage from the same dashboard.',
    description:
      'Once provisioning finishes, JoStrix shows REST access, Redis connection details, and usage signals so the database is ready to use immediately.',
    notes: ['Use REST or a Redis URL', 'See usage and limits together', 'Keep credentials and metrics in one place'],
    icon: Lock,
  },
];

const pricingCards = plans.slice(0, 4);

export function LandingPage() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const storyRef = useRef<HTMLElement | null>(null);
  const runtimeRef = useRef<HTMLElement | null>(null);
  const pricingRef = useRef<HTMLElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const headlineWords = useMemo(
    () => 'Managed Redis for products that outgrow hand-rolled infrastructure.'.split(' '),
    [],
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const handleChange = (event: MediaQueryListEvent) => {
      setReducedMotion(event.matches);
    };

    setReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);

    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      autoRaf: false,
      duration: 0.95,
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1,
    });

    const handleLenisScroll = () => {
      ScrollTrigger.update();
    };

    lenis.on('scroll', handleLenisScroll);

    const update = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    const root = rootRef.current;
    if (!root) {
      return;
    }

    const ctx = gsap.context(() => {
      const sceneDistance = (multiplier: number) => Math.round(window.innerHeight * multiplier);

      gsap.set('[data-story-copy]', { autoAlpha: 0, y: 10 });
      gsap.set('[data-story-visual]', { autoAlpha: 0, y: 12, scale: 0.994 });
      gsap.set('[data-story-copy="0"], [data-story-visual="0"]', {
        autoAlpha: 1,
        y: 0,
        scale: 1,
      });
      gsap.set('[data-runtime-node]', { autoAlpha: 0, y: 10, scale: 0.986 });
      gsap.set('[data-runtime-credential]', { autoAlpha: 0, y: 10 });
      gsap.set('[data-pricing-card]', { autoAlpha: 0.76, y: 8, scale: 0.992 });
      gsap.set('[data-pricing-card="0"]', { autoAlpha: 1, y: 0, scale: 1 });

      gsap.fromTo(
        '[data-hero-word]',
        { autoAlpha: 0, y: 12 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 0.56,
          stagger: 0.024,
          ease: 'power2.out',
        },
      );

      gsap.to('[data-hero-copy]', {
        y: 14,
        opacity: 0.88,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.32,
        },
      });

      gsap.to('[data-hero-frame]', {
        y: -10,
        scale: 0.994,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.34,
        },
      });

      gsap.to('[data-hero-background]', {
        yPercent: 3,
        ease: 'none',
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.36,
        },
      });

      if (window.matchMedia('(min-width: 1024px)').matches) {
        const storyTimeline = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: storyRef.current,
            start: 'top top',
            end: () => `+=${sceneDistance(1.34)}`,
            pin: true,
            scrub: 0.42,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        storyTimeline
          .to('[data-story-progress]', { scaleY: 0.34, transformOrigin: 'top center' }, 0.18)
          .to('[data-story-copy="0"]', { autoAlpha: 0, y: -10 }, 0.26)
          .to('[data-story-visual="0"]', { autoAlpha: 0, y: -10, scale: 0.994 }, 0.26)
          .to('[data-story-copy="1"]', { autoAlpha: 1, y: 0 }, 0.34)
          .to('[data-story-visual="1"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.34)
          .to('[data-story-progress]', { scaleY: 0.68, transformOrigin: 'top center' }, 0.52)
          .to('[data-story-copy="1"]', { autoAlpha: 0, y: -10 }, 0.64)
          .to('[data-story-visual="1"]', { autoAlpha: 0, y: -10, scale: 0.994 }, 0.64)
          .to('[data-story-copy="2"]', { autoAlpha: 1, y: 0 }, 0.72)
          .to('[data-story-visual="2"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.72)
          .to('[data-story-progress]', { scaleY: 1, transformOrigin: 'top center' }, 0.9);
      }

      const runtimeTimeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: runtimeRef.current,
          start: 'top top',
          end: () => `+=${sceneDistance(0.8)}`,
          pin: true,
          scrub: 0.38,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      runtimeTimeline
        .fromTo('[data-runtime-shell]', { scale: 0.994, y: 10 }, { scale: 1, y: 0 }, 0)
        .fromTo('[data-runtime-core]', { scale: 0.93 }, { scale: 1 }, 0.04)
        .to('[data-runtime-node="0"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.12)
        .to('[data-runtime-node="1"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.22)
        .to('[data-runtime-node="2"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.34)
        .to('[data-runtime-core]', { scale: 1.03 }, 0.42)
        .to('[data-runtime-credential]', { autoAlpha: 1, y: 0 }, 0.5);

      const pricingTimeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: pricingRef.current,
          start: 'top top',
          end: () => `+=${sceneDistance(0.58)}`,
          pin: true,
          scrub: 0.34,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      pricingTimeline
        .to('[data-pricing-card="0"]', { autoAlpha: 0.76, y: -8, scale: 0.992 }, 0.14)
        .to('[data-pricing-card="1"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.14)
        .to('[data-pricing-card="1"]', { autoAlpha: 0.76, y: -8, scale: 0.992 }, 0.34)
        .to('[data-pricing-card="2"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.34)
        .to('[data-pricing-card="2"]', { autoAlpha: 0.76, y: -8, scale: 0.992 }, 0.56)
        .to('[data-pricing-card="3"]', { autoAlpha: 1, y: 0, scale: 1 }, 0.56);

      ScrollTrigger.refresh();
    }, root);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="relative overflow-hidden">
      <section
        ref={heroRef}
        className={`relative ${reducedMotion ? 'min-h-[100svh]' : 'min-h-[112svh]'}`}
      >
        <div className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden">
          <div
            data-hero-background
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0%,transparent_36%,transparent_100%)] will-change-transform"
          />
          <div className="pointer-events-none absolute inset-0 site-grid opacity-20" />

          <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div data-hero-copy className="relative z-10 will-change-transform">
              <Badge tone="info" className="rounded-full px-4 py-2">
                Managed Redis / Valkey for modern builders
              </Badge>

              <h1 className="mt-6 max-w-4xl text-5xl font-semibold leading-[1.02] tracking-tight text-white sm:text-6xl lg:text-7xl">
                {headlineWords.map((word, index) => (
                  <span
                    key={`${word}-${index}`}
                    data-hero-word
                    className="mr-[0.32em] inline-block will-change-transform"
                  >
                    {word}
                  </span>
                ))}
              </h1>

              <p className="mt-8 max-w-2xl text-lg leading-8 text-slate-300">
                Provision databases quickly, expose REST and Redis access in one place, and keep usage,
                billing, and security readable from the first deploy.
              </p>

              <div className="mt-10 flex flex-wrap gap-4">
                <Link href="/signup">
                  <Button size="lg" className="gap-2">
                    Start free
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/docs">
                  <Button variant="secondary" size="lg">
                    Explore docs
                  </Button>
                </Link>
              </div>

              <div className="mt-10 grid gap-3 sm:grid-cols-3">
                {[
                  ['Provisioning in view', 'Requests, tasks, and readiness stay visible end to end.'],
                  ['REST and Redis access', 'One database surface for HTTP workflows and native clients.'],
                  ['Transparent billing', 'Commands, storage, and plan limits stay visible as you grow.'],
                ].map(([title, body]) => (
                  <div key={title} className="rounded-[28px] border border-white/10 bg-white/[0.02] p-4">
                    <div className="text-sm font-medium text-white">{title}</div>
                    <div className="mt-2 text-sm leading-6 text-slate-400">{body}</div>
                  </div>
                ))}
              </div>
            </div>

            <div data-hero-frame className="relative flex justify-center lg:justify-end will-change-transform">
              <div className="relative w-full max-w-[39rem] overflow-hidden rounded-[32px] border border-white/10 bg-[#0c141d] p-6 shadow-[0_18px_60px_rgba(0,0,0,0.18)]">
                <div className="pointer-events-none absolute inset-0 site-grid opacity-[0.07]" />

                <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                  <div>
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Platform preview</div>
                    <div className="mt-2 text-xl font-semibold text-white">Control plane, runtime, and usage in one view.</div>
                  </div>
                  <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-slate-300">
                    Live database state
                  </div>
                </div>

                <div className="relative mt-6 grid gap-4 sm:grid-cols-[1.08fr_0.92fr]">
                  <div className="rounded-[28px] border border-white/10 bg-[#0f1822] p-5">
                    <div className="flex items-center gap-3 text-sm text-slate-300">
                      <Workflow className="h-4 w-4 text-white" />
                      Database lifecycle
                    </div>
                    <div className="mt-4 text-2xl font-semibold text-white">
                      Request, provision, connect, observe.
                    </div>
                    <div className="mt-3 text-sm leading-6 text-slate-400">
                      JoStrix keeps each stage visible so teams know when a database is being created, when it
                      is ready, and how it is being used.
                    </div>
                  </div>

                  <div className="grid gap-4">
                    <div className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
                      <div className="text-xs uppercase tracking-[0.22em] text-slate-500">REST endpoint</div>
                      <pre className="mt-3 overflow-hidden rounded-2xl border border-white/10 bg-[#0a1118] p-4 text-sm leading-6 text-slate-100">
                        <code>{`POST /rest/db_01/ping\nAuthorization: Bearer jxrt_...`}</code>
                      </pre>
                    </div>
                    <div className="rounded-[24px] border border-white/10 bg-[#101925] p-4">
                      <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Command volume</div>
                      <div className="mt-4 flex h-28 items-end gap-2">
                        {[0.36, 0.58, 0.54, 0.73, 0.86, 0.68].map((height) => (
                          <div key={height} className="flex h-full flex-1 items-end">
                            <div
                              className="w-full rounded-full bg-white/75"
                              style={{ height: `${height * 100}%` }}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-[24px] border border-white/10 bg-white/[0.02] p-4 text-sm text-slate-300">
                      Secure defaults, tracked provisioning, and readable metering.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 py-20 lg:hidden">
        <div className="mx-auto max-w-7xl">
          <Badge tone="info" className="w-fit rounded-full px-4 py-2">
            How It Works
          </Badge>
          <h2 className="mt-6 max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-white">
            Create a project, provision a database, then connect.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">
            This is the JoStrix flow in plain terms. First you organize work into a project, then JoStrix
            creates the database for you, then you connect using REST or Redis and watch usage from the same
            dashboard.
          </p>

          <div className="mt-10 grid gap-5">
            {storyFrames.map((frame) => {
              const Icon = frame.icon as LucideIcon;

              return (
                <div key={frame.title} className="rounded-[30px] border border-white/10 bg-[#0c141d] p-5">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#101925] text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-xs uppercase tracking-[0.22em] text-slate-500">
                        {frame.step}
                      </div>
                      <div className="mt-2 text-lg font-semibold text-white">{frame.eyebrow}</div>
                    </div>
                  </div>

                  <div className="mt-5 text-2xl font-semibold leading-tight text-white">{frame.title}</div>
                  <p className="mt-3 text-sm leading-7 text-slate-400">{frame.description}</p>

                  <div className="mt-5 grid gap-3">
                    {frame.notes.map((note) => (
                      <div
                        key={note}
                        className="rounded-2xl border border-white/10 bg-[#101925] px-4 py-3 text-sm text-slate-200"
                      >
                        {note}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section
        ref={storyRef}
        className={`relative hidden lg:block ${reducedMotion ? 'min-h-[100svh]' : 'min-h-[178svh]'}`}
      >
        <div className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0 site-grid opacity-16" />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
            <div className="relative z-10 flex flex-col justify-center">
              <Badge tone="info" className="w-fit rounded-full px-4 py-2">
                How It Works
              </Badge>
              <div className="mt-6 max-w-xl text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl">
                Create a project, provision a database, then connect.
              </div>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                The core JoStrix flow is simple: give the database a home, let JoStrix create it on a runtime
                host, then connect and monitor usage from one dashboard.
              </p>

              <div className="relative mt-8 pl-8">
                <div className="absolute left-[7px] top-1 h-[16rem] w-px bg-white/10" />
                <div
                  data-story-progress
                  className="absolute left-[6px] top-1 h-[16rem] w-[3px] origin-top rounded-full bg-white"
                  style={{ transform: 'scaleY(0)' }}
                />

                {storyFrames.map((frame, index) => (
                  <div
                    key={frame.title}
                    data-story-copy={index}
                    className="absolute left-0 top-0 max-w-xl will-change-transform"
                  >
                    <div className="mb-4 flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.22em] text-slate-300">
                        {frame.step}
                      </div>
                      <div className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs uppercase tracking-[0.22em] text-slate-300">
                        {frame.eyebrow}
                      </div>
                    </div>
                    <div className="text-2xl font-semibold text-white sm:text-3xl">{frame.title}</div>
                    <div className="mt-4 text-sm leading-7 text-slate-400 sm:text-base">{frame.description}</div>
                    <div className="mt-6 grid gap-3">
                      {frame.notes.map((note) => (
                        <div key={note} className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-slate-200">
                          {note}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="h-[18rem]" />
              </div>
            </div>

            <div className="relative flex min-h-[32rem] items-center">
              <div
                data-story-visual={0}
                className="absolute inset-0 rounded-[32px] border border-white/10 bg-[#0c141d] p-6 will-change-transform"
              >
                <div className="grid h-full gap-4 sm:grid-cols-[1.08fr_0.92fr]">
                  <div className="rounded-[28px] border border-white/10 bg-[#0f1822] p-5">
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Project</div>
                    <div className="mt-4 text-3xl font-semibold text-white">Payments Platform</div>
                    <div className="mt-3 text-sm leading-6 text-slate-400">
                      Projects keep ownership, environment naming, and billing context anchored before runtime
                      work begins.
                    </div>
                  </div>
                  <div className="grid gap-4">
                    {['owner access', 'production environment', 'usage-based billing'].map((item) => (
                      <div key={item} className="rounded-[24px] border border-white/10 bg-[#101925] p-4 text-sm text-slate-300">
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div
                data-story-visual={1}
                className="absolute inset-0 rounded-[32px] border border-white/10 bg-[#0c141d] p-6 will-change-transform"
              >
                <div className="grid h-full gap-4 sm:grid-cols-[0.92fr_1.08fr]">
                  <div className="rounded-[28px] border border-white/10 bg-[#0f1822] p-5">
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Provisioning task</div>
                    <div className="mt-4 text-3xl font-semibold text-white">db_01 is being created</div>
                    <div className="mt-3 text-sm leading-6 text-slate-400">
                      The worker queue, selected host, and runtime state stay visible while the instance comes
                      online.
                    </div>
                  </div>
                  <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0f1822]">
                    <RuntimeTopologyPanel />
                  </div>
                </div>
              </div>

              <div
                data-story-visual={2}
                className="absolute inset-0 rounded-[32px] border border-white/10 bg-[#0c141d] p-6 will-change-transform"
              >
                <div className="grid h-full gap-4 sm:grid-cols-[1fr_1fr]">
                  <div className="rounded-[28px] border border-white/10 bg-[#0f1822] p-5">
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Connection details</div>
                    <pre className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-[#0a1118] p-4 text-sm leading-7 text-slate-100">
                      <code>{`redis://db.jostrix.dev:6450\nPOST /rest/db_01/get`}</code>
                    </pre>
                  </div>
                  <div className="rounded-[28px] border border-white/10 bg-[#0f1822] p-5">
                    <div className="text-xs uppercase tracking-[0.24em] text-slate-500">Observed usage</div>
                    <div className="mt-4 text-3xl font-semibold text-white">182,334 commands</div>
                    <div className="mt-4 flex h-36 items-end gap-3">
                      {[0.42, 0.64, 0.57, 0.8, 0.7].map((height) => (
                        <div key={height} className="flex h-full flex-1 items-end">
                          <div
                            className="w-full rounded-full bg-white"
                            style={{ height: `${height * 100}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={runtimeRef}
        className={`relative ${reducedMotion ? 'min-h-[100svh]' : 'min-h-[146svh]'}`}
      >
        <div className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0 site-grid opacity-14" />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[0.84fr_1.16fr] lg:gap-16">
            <div className="relative z-10 flex flex-col justify-center">
              <Badge tone="info" className="w-fit rounded-full px-4 py-2">
                Runtime
              </Badge>
              <div className="mt-6 max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
                Every database becomes a tracked runtime, not a mystery box.
              </div>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                JoStrix keeps orchestration explicit. A database request becomes a host assignment, an isolated
                runtime, and a usable credential surface without hiding the lifecycle.
              </p>
              <div className="mt-8 grid gap-3">
                {[
                  'Async provisioning with visible progress.',
                  'Runtime isolation represented directly in the product.',
                  'Credentials appear only after readiness is confirmed.',
                ].map((item) => (
                  <div key={item} className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-slate-200">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div
              data-runtime-shell
              className="relative h-[40rem] overflow-hidden rounded-[32px] border border-white/10 bg-[#0c141d] will-change-transform sm:h-[36rem]"
            >
              <div className="pointer-events-none absolute inset-0 site-grid opacity-[0.08]" />
              <div
                data-runtime-core
                className="absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.14),rgba(255,255,255,0.02)_72%)] sm:h-36 sm:w-36"
              >
                <div className="absolute inset-[18px] rounded-full border border-white/10" />
                <div className="absolute inset-[34px] rounded-full bg-white/[0.08]" />
              </div>

              <div
                data-runtime-node="0"
                className="absolute left-4 top-5 w-[calc(100%-2rem)] max-w-[18rem] rounded-[24px] border border-white/10 bg-[#0f1822] p-5 will-change-transform sm:left-8 sm:top-8"
              >
                <div className="flex items-center gap-3 text-sm text-white">
                  <Workflow className="h-4 w-4" />
                  Control task
                </div>
                <div className="mt-4 text-lg font-semibold text-white">Provision request becomes a tracked job.</div>
              </div>

              <div
                data-runtime-node="1"
                className="absolute right-4 top-32 w-[calc(100%-2rem)] max-w-[17rem] rounded-[24px] border border-white/10 bg-[#0f1822] p-5 will-change-transform sm:right-8 sm:top-20"
              >
                <div className="flex items-center gap-3 text-sm text-white">
                  <Database className="h-4 w-4" />
                  Runtime host
                </div>
                <div className="mt-4 text-lg font-semibold text-white">Isolated container on the selected host.</div>
              </div>

              <div
                data-runtime-node="2"
                className="absolute bottom-28 left-1/2 w-[calc(100%-2rem)] max-w-[20rem] -translate-x-1/2 rounded-[24px] border border-white/10 bg-[#0f1822] p-5 will-change-transform sm:bottom-24"
              >
                <div className="flex items-center gap-3 text-sm text-white">
                  <Radar className="h-4 w-4" />
                  Metering
                </div>
                <div className="mt-4 text-lg font-semibold text-white">Usage and billing signals attach after readiness.</div>
              </div>

              <div
                data-runtime-credential
                className="absolute bottom-4 right-4 w-[calc(100%-2rem)] max-w-[18rem] rounded-[24px] border border-white/10 bg-[#101925] p-5 will-change-transform sm:bottom-6 sm:right-6"
              >
                <div className="flex items-center gap-3 text-sm text-white">
                  <Lock className="h-4 w-4" />
                  Access ready
                </div>
                <div className="mt-4 grid gap-3">
                  <div className="rounded-2xl border border-white/10 bg-[#0a1118] px-4 py-3 text-sm text-slate-300">
                    redis://db.jostrix.dev:6450
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#0a1118] px-4 py-3 text-sm text-slate-300">
                    REST token generated securely
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        ref={pricingRef}
        className={`relative ${reducedMotion ? 'min-h-[100svh]' : 'min-h-[128svh]'}`}
      >
        <div className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0 site-grid opacity-12" />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[0.78fr_1.22fr] lg:gap-16">
            <div className="relative z-10 flex flex-col justify-center">
              <Badge tone="info" className="w-fit rounded-full px-4 py-2">
                Pricing
              </Badge>
              <div className="mt-6 max-w-xl text-4xl font-semibold leading-tight text-white sm:text-5xl">
                Pricing that stays understandable as volume changes.
              </div>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                Start free, move to usage-based pricing when workloads become real, and keep predictable
                options available for teams that need clearer monthly boundaries.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/pricing">
                  <Button variant="secondary" size="lg">
                    See pricing
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button size="lg">Create account</Button>
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {pricingCards.map((plan, index) => (
                <div
                  key={plan.key}
                  data-pricing-card={index}
                  className={`rounded-[28px] border p-6 will-change-transform ${
                    plan.highlight ? 'border-white/18 bg-[#101925]' : 'border-white/10 bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xl font-semibold text-white">{plan.name}</div>
                      <div className="mt-2 text-sm leading-6 text-slate-400">{plan.tagline}</div>
                    </div>
                    {plan.highlight ? (
                      <div className="rounded-full border border-white/10 bg-[#0a1118] px-3 py-1.5 text-xs uppercase tracking-[0.2em] text-white">
                        Popular
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-6 text-4xl font-semibold text-white">
                    {plan.enterpriseContact ? 'Custom' : formatCurrency(plan.monthlyPriceUsd)}
                  </div>
                  <div className="mt-6 grid gap-3 text-sm text-slate-300">
                    <div className="rounded-2xl border border-white/10 bg-[#0a1118] px-4 py-3">
                      {formatCompactNumber(plan.monthlyCommands)} commands / month
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#0a1118] px-4 py-3">
                      {plan.storageMb} MB included storage
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-[#0a1118] px-4 py-3">
                      {plan.maxDatabases} databases included
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6">
        <div className="section-divider" />
      </section>

      <LandingAppendix />
    </div>
  );
}
