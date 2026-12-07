"use client";
import { motion, useReducedMotion } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1] as const;

/* Headline: serif lines rise out of overflow-hidden masks. */
export function MaskedLines({ lines }: { lines: React.ReactNode[] }) {
  const reduce = useReducedMotion();
  return (
    <h1>
      {lines.map((node, i) => (
        <span className="hmask" key={i}>
          <motion.span
            className="hline"
            initial={reduce ? false : { y: "108%" }}
            animate={reduce ? undefined : { y: "0%" }}
            transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease: EASE }}
          >
            {node}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/* Hero furniture: a short fade-rise after the headline. Content is never left hidden. */
export function FadeRise({ slot = 0, className, children }: { slot?: number; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={reduce ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 + slot * 0.08, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
