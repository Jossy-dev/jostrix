'use client';

export function GlobalPageLoader() {
  return (
    <div className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#081019] px-6">
      <div className="pointer-events-none absolute inset-0 site-grid opacity-35" />
      <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-[#0c141d] p-8">
        <div className="text-xs uppercase tracking-[0.24em] text-slate-500">JoStrix</div>
        <div className="mt-4 h-8 w-52 animate-pulse rounded-full bg-white/10" />
        <div className="mt-6 h-px overflow-hidden rounded-full bg-white/10">
          <div className="loading-stripe h-full w-1/3 bg-white/80" />
        </div>
        <div className="mt-6 grid gap-3">
          <div className="h-16 animate-pulse rounded-2xl border border-white/8 bg-white/[0.03]" />
          <div className="h-16 animate-pulse rounded-2xl border border-white/8 bg-white/[0.03]" />
          <div className="h-16 animate-pulse rounded-2xl border border-white/8 bg-white/[0.03]" />
        </div>
      </div>
    </div>
  );
}

export function StoryVisualSkeleton() {
  return (
    <div className="relative min-h-[28rem] overflow-hidden rounded-[32px] border border-white/10 bg-[#0c141d] p-6">
      <div className="absolute inset-0 animate-pulse bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_45%)]" />
      <div className="relative space-y-4">
        <div className="h-5 w-28 animate-pulse rounded-full bg-white/10" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-40 animate-pulse rounded-3xl border border-white/8 bg-white/[0.03]" />
          <div className="h-40 animate-pulse rounded-3xl border border-white/8 bg-white/[0.03]" />
          <div className="h-24 animate-pulse rounded-3xl border border-white/8 bg-white/[0.03]" />
          <div className="h-24 animate-pulse rounded-3xl border border-white/8 bg-white/[0.03]" />
        </div>
      </div>
    </div>
  );
}

export function AppendixSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-10 px-6 py-16">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-[32px] border border-white/8 bg-[#0d1621]" />
        <div className="h-72 animate-pulse rounded-[32px] border border-white/8 bg-[#0d1621]" />
      </div>
      <div className="grid gap-6">
        <div className="h-28 animate-pulse rounded-[28px] border border-white/8 bg-[#0d1621]" />
        <div className="h-28 animate-pulse rounded-[28px] border border-white/8 bg-[#0d1621]" />
        <div className="h-28 animate-pulse rounded-[28px] border border-white/8 bg-[#0d1621]" />
      </div>
    </div>
  );
}
