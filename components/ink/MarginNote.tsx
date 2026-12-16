'use client';
import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

/** A handwritten note in red chalk that "writes on" from left to right. */
export default function MarginNote({
  children,
  className = '',
  rotate = -3,
  arrow = 'none',
}: {
  children: ReactNode;
  className?: string;
  rotate?: number;
  arrow?: 'left' | 'down' | 'none';
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`inline-block font-hand text-chalk leading-tight ${className}`}
      style={{ rotate }}
      initial={reduce ? undefined : { clipPath: 'inset(0 100% 0 0)' }}
      whileInView={reduce ? undefined : { clipPath: 'inset(0 0% 0 0)' }}
      viewport={{ once: true, margin: '-10% 0px' }}
      transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1], delay: 0.2 }}
    >
      {arrow === 'left' && <span aria-hidden className="mr-1">⟵</span>}
      {children}
      {arrow === 'down' && <span aria-hidden className="ml-1 inline-block rotate-90">⟶</span>}
    </motion.span>
  );
}
