import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Assumptions,
  HeatmapData,
  ModelResult,
  ShockDir,
  ShockRowResult,
  clamp,
  fmtCompact,
  fmtSignedBps,
  fmtSignedCompact,
  fmtSignedPct,
} from "../lib/model";

/* ================= shock table ================= */

export function ShockTable({
  rows,
  dir,
  a,
  onApply,
}: {
  rows: ShockRowResult[];
  dir: ShockDir;
  a: Assumptions;
  onApply: (a: Assumptions, label: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const maxAbs = Math.max(...rows.map((r) => Math.abs(dir === "adverse" ? r.advBps : r.benBps)), 0.01);

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <span className="panel-title">
          {dir === "adverse" ? "Adverse Shock Battery" : "Beneficial Shock Battery"}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-widest text-dim">
          one assumption at a time · others held at base
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-line/70 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
              <th className="py-2.5 pl-4 pr-2 font-medium">Input assumption</th>
              <th className="px-2 py-2.5 text-right font-medium">Base</th>
              <th className="px-2 py-2.5 text-right font-medium">Shocked</th>
              <th className="px-2 py-2.5 text-right font-medium">MSR value</th>
              <th className="px-2 py-2.5 text-right font-medium">Δ value</th>
              <th className="px-2 py-2.5 text-right font-medium">Δ bps UPB</th>
              <th className="px-2 py-2.5 text-right font-medium">Δ %</th>
              <th className="w-[120px] px-2 py-2.5 font-medium">Impact</th>
              <th className="px-2 py-2.5 pr-4" />
            </tr>
          </thead>
          <tbody className="font-mono text-[12px]">
            {rows.map((r) => {
              const delta = dir === "adverse" ? r.advDelta : r.benDelta;
              const bps = dir === "adverse" ? r.advBps : r.benBps;
              const pct = dir === "adverse" ? r.advPct : r.benPct;
              const shocked = dir === "adverse" ? r.advValue : r.benValue;
              const baseL = r.spec.baseLabel(a);
              const shockL = (dir === "adverse" ? r.spec.advLabel : r.spec.benLabel)(a);
              const neg = delta < 0;
              const color = neg ? "text-coral" : "text-teal";
              return (
                <tr
                  key={r.spec.id}
                  onMouseEnter={() => setHover(r.spec.id)}
                  onMouseLeave={() => setHover(null)}
                  className={`border-b border-line/40 transition-colors last:border-0 ${
                    hover === r.spec.id ? "bg-ink-700/40" : ""
                  }`}
                >
                  <td className="py-[9px] pl-4 pr-2 font-body text-[12.5px] font-medium text-fog">
                    {r.spec.label}
                  </td>
                  <td className="tabular px-2 py-[9px] text-right text-mist">{baseL}</td>
                  <td className="tabular px-2 py-[9px] text-right text-fog">{shockL}</td>
                  <td className="tabular px-2 py-[9px] text-right text-fog">{fmtCompact(shocked)}</td>
                  <td className={`tabular px-2 py-[9px] text-right ${color}`}>{fmtSignedCompact(delta)}</td>
                  <td className={`tabular px-2 py-[9px] text-right font-semibold ${color}`}>{fmtSignedBps(bps)}</td>
                  <td className={`tabular px-2 py-[9px] text-right ${color}`}>{fmtSignedPct(pct)}</td>
                  <td className="px-2 py-[9px]">
                    <div className="h-[7px] w-full overflow-hidden rounded-full bg-ink-950/80">
                      <motion.div
                        className={`h-full rounded-full ${neg ? "bg-coral" : "bg-teal"}`}
                        initial={false}
                        animate={{ width: `${clamp((Math.abs(bps) / maxAbs) * 100, 2, 100)}%` }}
                        transition={{ type: "spring", stiffness: 160, damping: 26 }}
                      />
                    </div>
                  </td>
                  <td className="px-2 py-[9px] pr-4 text-right">
                    <button
                      onClick={() =>
                        onApply(dir === "adverse" ? r.advA : r.benA, r.spec.label)
                      }
                      className="rounded-md border border-line px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-mist transition-all hover:border-amber/60 hover:text-amber"
                      title="Load this shocked scenario into the model"
                    >
                      Load →
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ================= tornado ================= */

export function Tornado({ rows }: { rows: ShockRowResult[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const W = 880;
  const PL = 262;
  const PR = 84;
  const RH = 36;
  const H = rows.length * RH + 16;
  const innerW = W - PL - PR;
  const cx = PL + innerW / 2;
  const maxAbs = Math.max(...rows.map((r) => Math.max(Math.abs(r.advBps), Math.abs(r.benBps))), 0.01);
  const scale = (innerW / 2 - 12) / maxAbs;

  const sorted = useMemo(
    () => [...rows].sort((a, b) => Math.abs(b.advBps) - Math.abs(a.advBps)),
    [rows],
  );

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
      <line x1={cx} x2={cx} y1={4} y2={H - 4} stroke="rgba(232,238,249,0.3)" strokeDasharray="3 4" />
      <text
        x={cx}
        y={H - 2}
        textAnchor="middle"
        style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 9.5, fill: "#5E7099" }}
      >
        BASE VALUE
      </text>
      {sorted.map((r, i) => {
        const yc = 12 + i * RH + RH / 2 - 6;
        const advW = Math.abs(r.advBps) * scale;
        const benW = Math.abs(r.benBps) * scale;
        const dim = hover !== null && hover !== r.spec.id;
        const advNeg = r.advBps <= 0;
        return (
          <g
            key={r.spec.id}
            opacity={dim ? 0.35 : 1}
            style={{ transition: "opacity .18s ease", cursor: "default" }}
            onMouseEnter={() => setHover(r.spec.id)}
            onMouseLeave={() => setHover(null)}
          >
            <text
              x={PL - 14}
              y={yc + 4}
              textAnchor="end"
              style={{ fontFamily: "IBM Plex Sans, sans-serif", fontSize: 12, fill: hover === r.spec.id ? "#E8EEF9" : "#93A4C4" }}
            >
              {r.spec.label}
            </text>
            <motion.rect
              y={yc - 7}
              height={14}
              rx={2.5}
              fill={advNeg ? "#F0695C" : "#43CFB6"}
              opacity={0.92}
              initial={false}
              animate={{ x: cx - advW, width: advW }}
              transition={{ type: "spring", stiffness: 170, damping: 26 }}
            />
            <motion.rect
              y={yc - 7}
              height={14}
              rx={2.5}
              fill={r.benBps >= 0 ? "#43CFB6" : "#F0695C"}
              opacity={0.78}
              initial={false}
              animate={{ x: cx, width: benW }}
              transition={{ type: "spring", stiffness: 170, damping: 26 }}
            />
            <motion.text
              y={yc + 4}
              textAnchor="end"
              style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10.5, fill: advNeg ? "#F0695C" : "#43CFB6" }}
              initial={false}
              animate={{ x: cx - advW - 7 }}
              transition={{ type: "spring", stiffness: 170, damping: 26 }}
            >
              {fmtSignedBps(r.advBps)}
            </motion.text>
            <motion.text
              y={yc + 4}
              textAnchor="start"
              style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10.5, fill: r.benBps >= 0 ? "#43CFB6" : "#F0695C" }}
              initial={false}
              animate={{ x: cx + benW + 7 }}
              transition={{ type: "spring", stiffness: 170, damping: 26 }}
            >
              {fmtSignedBps(r.benBps)}
            </motion.text>
          </g>
        );
      })}
    </svg>
  );
}

/* ================= heatmap ================= */

const CORAL = [240, 105, 92];
const MID = [44, 58, 94];
const TEAL = [67, 207, 182];

function heatColor(t: number): string {
  const mix = (a: number[], b: number[], k: number) =>
    a.map((v, i) => Math.round(v + (b[i] - v) * k));
  const c = t < 0.5 ? mix(CORAL, MID, t * 2) : mix(MID, TEAL, (t - 0.5) * 2);
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export function Heatmap({ data }: { data: HeatmapData }) {
  const [hov, setHov] = useState<{ r: number; c: number } | null>(null);
  const range = data.max - data.min || 1;

  const nearest = (arr: number[], v: number) =>
    arr.reduce((best, x, i) => (Math.abs(x - v) < Math.abs(arr[best] - v) ? i : best), 0);
  const baseR = nearest(data.drs, data.baseDr);
  const baseC = nearest(data.cprs, data.baseCpr);

  return (
    <div className="panel p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="panel-title mb-1">Fair Value Surface</div>
          <p className="text-[12px] text-mist">
            MSR value in <span className="font-mono text-fog">bps of UPB</span> across discount rate × prepayment speed — every other input held at your current assumptions.
          </p>
        </div>
        <div
          className="tabular rounded-lg border border-line bg-ink-950/70 px-3 py-2 font-mono text-[11.5px] text-fog"
          aria-live="polite"
        >
          {hov
            ? `DR ${data.drs[hov.r].toFixed(1)}% × CPR ${data.cprs[hov.c]}% → ${data.cells[hov.r][hov.c].toFixed(1)} bps`
            : `DR ${data.baseDr.toFixed(2)}% × CPR ${data.baseCpr.toFixed(2)}% → ${data.cells[baseR][baseC].toFixed(1)} bps (base)`}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          <div
            className="grid gap-[3px]"
            style={{ gridTemplateColumns: `64px repeat(${data.cprs.length}, 1fr)` }}
          >
            <div />
            {data.cprs.map((c) => (
              <div key={c} className="pb-1 text-center font-mono text-[10px] text-dim">
                {c}%
              </div>
            ))}
            {data.drs.map((dr, r) => (
              <div key={dr} className="contents">
                <div className="flex items-center justify-end pr-2 font-mono text-[10px] text-dim">
                  {dr.toFixed(1)}%
                </div>
                {data.cprs.map((c, ci) => {
                  const v = data.cells[r][ci];
                  const t = (v - data.min) / range;
                  const isBase = r === baseR && ci === baseC;
                  const isHov = hov?.r === r && hov?.c === ci;
                  return (
                    <button
                      key={ci}
                      onMouseEnter={() => setHov({ r, c: ci })}
                      onMouseLeave={() => setHov(null)}
                      className="tabular relative flex aspect-[16/9] items-center justify-center rounded-[5px] font-mono text-[11px] font-medium transition-transform duration-150"
                      style={{
                        background: heatColor(t),
                        color: t > 0.35 && t < 0.7 ? "#E8EEF9" : t >= 0.7 ? "#06251F" : "#2B0F0B",
                        transform: isHov ? "scale(1.08)" : "scale(1)",
                        boxShadow: isBase
                          ? "0 0 0 2px #F0B44C, 0 0 14px rgba(240,180,76,0.45)"
                          : isHov
                            ? "0 6px 16px rgba(0,0,0,0.45)"
                            : "none",
                        zIndex: isHov ? 5 : 1,
                      }}
                      title={`DR ${dr}% × CPR ${c}%`}
                    >
                      {Math.round(v)}
                      {isBase && (
                        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-ink-900 bg-amber" />
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-dim">
            <span>↑ Discount rate</span>
            <span className="flex items-center gap-2">
              low
              <span
                className="inline-block h-[7px] w-28 rounded-full"
                style={{ background: "linear-gradient(90deg, rgb(240,105,92), rgb(44,58,94), rgb(67,207,182))" }}
              />
              high
            </span>
            <span>Prepayment speed →</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= combined stacks ================= */

export function CombinedCard({
  title,
  tone,
  res,
  a,
  base,
  upb,
  onApply,
}: {
  title: string;
  tone: "adv" | "ben";
  res: ModelResult;
  a: Assumptions;
  base: ModelResult;
  upb: number;
  onApply: (a: Assumptions, label: string) => void;
}) {
  const delta = res.value - base.value;
  const bps = upb > 0 ? (delta / upb) * 1e4 : 0;
  const pct = base.value !== 0 ? (delta / Math.abs(base.value)) * 100 : 0;
  const coral = tone === "adv";
  return (
    <div
      className={`panel relative overflow-hidden p-5 ${coral ? "border-coral/30" : "border-teal/30"}`}
    >
      <div
        className={`pointer-events-none absolute inset-0 ${
          coral
            ? "bg-[radial-gradient(420px_160px_at_85%_0%,rgba(240,105,92,0.12),transparent_70%)]"
            : "bg-[radial-gradient(420px_160px_at_85%_0%,rgba(67,207,182,0.12),transparent_70%)]"
        }`}
      />
      <div className="relative">
        <div className="mb-3 flex items-center justify-between">
          <span className={`panel-title ${coral ? "text-coral" : "text-teal"}`}>{title}</span>
          <span
            className={`tabular rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
              coral ? "bg-coral/12 text-coral" : "bg-teal/12 text-teal"
            }`}
          >
            {fmtSignedBps(bps)}
          </span>
        </div>
        <div className="font-mono text-[26px] font-semibold tracking-tight text-fog">
          {fmtCompact(res.value)}
        </div>
        <div className="mt-1 font-mono text-[11.5px] text-mist">
          {fmtSignedCompact(delta)} · {fmtSignedPct(pct)} vs base · {res.valueBps.toFixed(1)} bps UPB
        </div>
        <button
          onClick={() => onApply(a, title)}
          className={`mt-4 rounded-lg border px-3 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] transition-all hover:-translate-y-0.5 ${
            coral
              ? "border-coral/50 text-coral hover:bg-coral/10"
              : "border-teal/50 text-teal hover:bg-teal/10"
          }`}
        >
          Load stack into model →
        </button>
      </div>
    </div>
  );
}
