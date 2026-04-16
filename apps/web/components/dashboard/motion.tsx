'use client';

import type { ReactNode } from 'react';
import type { HTMLMotionProps } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@jostrix/ui';
import { appMotionEase, useMotionPreference } from '@/lib/motion';

type MotionDivProps = HTMLMotionProps<'div'> & {
  className?: string;
};

export function MotionPage({ className, children, ...props }: MotionDivProps) {
  const reducedMotion = useMotionPreference();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0.01 : 0.38, ease: appMotionEase }}
      className={cn('space-y-6', className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function MotionSection({ className, children, ...props }: MotionDivProps) {
  const reducedMotion = useMotionPreference();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0.01 : 0.32, ease: appMotionEase }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function MotionSurface({ className, children, ...props }: MotionDivProps) {
  const reducedMotion = useMotionPreference();

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0.01 : 0.26, ease: appMotionEase }}
      className={cn('transition-transform duration-200', className)}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function PresenceSwap({
  activeKey,
  children,
  className,
}: {
  activeKey: string;
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useMotionPreference();
  const exitMotion = reducedMotion ? {} : { exit: { opacity: 0, y: -8 } };

  return (
    <div className={className}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeKey}
          initial={reducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0.01 : 0.28, ease: appMotionEase }}
          {...exitMotion}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
