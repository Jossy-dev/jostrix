'use client';

import Image from 'next/image';
import { useState } from 'react';
import { cn } from '@jostrix/ui';

export function RuntimeTopologyPanel() {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="absolute inset-0 overflow-hidden rounded-[32px]">
      <Image
        src="/graphics/runtime-topology.svg"
        alt="Abstract JoStrix runtime topology showing coordinated infrastructure lanes and nodes."
        fill
        sizes="(min-width: 1024px) 52vw, 100vw"
        placeholder="empty"
        className={cn(
          'object-cover transition-all duration-700 ease-out will-change-transform',
          loaded ? 'scale-100 opacity-100' : 'scale-[1.02] opacity-0',
        )}
        onLoad={() => setLoaded(true)}
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,16,25,0.06)_0%,rgba(8,16,25,0.16)_46%,rgba(8,16,25,0.82)_100%)]" />
      <div className="absolute left-5 top-5 rounded-full border border-white/10 bg-[#0a1118] px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-slate-300">
        Runtime Topology
      </div>
    </div>
  );
}
