import { ReactNode, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

/* animated count-up number */
export function useCountUp(target: number, duration = 650): number {
  const [val, setVal] = useState(target);
  const prev = useRef(target);
  useEffect(() => {
    const from = prev.current;
    const to = target;
    if (from === to) {
      setVal(to);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const e = 1 - Math.pow(1 - p, 3);
      setVal(from + (to - from) * e);
      if (p < 1) raf = requestAnimationFrame(step);
      else prev.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

export function TickerValue({
  value,
  format,
  className = "",
}: {
  value: number;
  format: (v: number) => string;
  className?: string;
}) {
  const v = useCountUp(value);
  return <span className={`tabular ${className}`}>{format(v)}</span>;
}

/* scroll reveal */
export function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 0.61, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHead({
  kicker,
  title,
  sub,
  right,
}: {
  kicker: string;
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="kicker mb-2 flex items-center gap-3">
          <span className="inline-block h-px w-8 bg-amber/70" />
          {kicker}
        </div>
        <h2 className="font-display text-[26px] font-semibold leading-tight text-fog sm:text-[32px]">
          {title}
        </h2>
        {sub && <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-mist">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/* IO-strip brand mark */
export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="26" height="4.4" rx="1.2" fill="#F0B44C" />
      <rect x="7" y="13.8" width="19" height="4.4" rx="1.2" fill="#43CFB6" opacity="0.9" />
      <rect x="11" y="21.6" width="12" height="4.4" rx="1.2" fill="#6FA9EA" opacity="0.85" />
    </svg>
  );
}

export function DeltaChip({ v, suffix = "" }: { v: number; suffix?: string }) {
  const pos = v >= 0;
  return (
    <span
      className={`tabular inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
        pos ? "bg-teal/10 text-teal" : "bg-coral/10 text-coral"
      }`}
    >
      <svg width="7" height="8" viewBox="0 0 7 8" fill="currentColor" aria-hidden="true">
        {pos ? <path d="M3.5 0L7 5H0L3.5 0Z" /> : <path d="M3.5 8L0 3h7L3.5 8Z" />}
      </svg>
      {pos ? "+" : "−"}
      {Math.abs(v).toFixed(1)}
      {suffix}
    </span>
  );
}
