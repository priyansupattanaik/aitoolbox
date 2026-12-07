"use client";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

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
            transition={{ duration: 1.05, delay: 0.18 + i * 0.14, ease: EASE }}
          >
            {node}
          </motion.span>
        </span>
      ))}
    </h1>
  );
}

/* Hero furniture: fade-rise after the headline. slot: 0=kicker, 1=lede, 2=search, 3=quiet */
export function FadeRise({ slot = 0, className, children }: { slot?: number; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={reduce ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.5 + slot * 0.1, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* The thread draws itself downward after the hero settles. */
export function Thread() {
  const reduce = useReducedMotion();
  return (
    <div className="thread" aria-hidden="true">
      <motion.i
        initial={reduce ? false : { scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
        style={{ transformOrigin: "top" }}
      />
    </div>
  );
}

/* Ledger cascade: parent staggers children once when scrolled into view. */
export const staggerParent = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};
export const cascadeItem = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};
export function Cascade({ className, children }: { className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial={reduce ? undefined : "hidden"}
      whileInView={reduce ? undefined : "show"}
      viewport={{ once: true, margin: "0px 0px -7% 0px" }}
    >
      {children}
    </motion.div>
  );
}
/* Wrap each row/group label/section head in: <motion.div variants={cascadeItem}> */

/* Count-up that ends EXACTLY on the target value. */
export function CountUp({ to = 852, duration = 1.6 }: { to?: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!inView || !ref.current) return;
    if (reduce) { ref.current.textContent = String(to); return; }
    const controls = animate(0, to, {
      duration,
      ease: EASE,
      onUpdate: (v) => { if (ref.current) ref.current.textContent = String(Math.round(v)); },
    });
    return () => controls.stop();
  }, [inView, to, duration, reduce]);
  return <span ref={ref}>{to}</span>;
}
