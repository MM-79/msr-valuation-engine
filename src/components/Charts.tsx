import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ReactNode } from "react";
import { YearAgg, fmtCompact, niceCeil, clamp } from "../lib/model";

const W = 880;
const H = 320;
const PL = 58;
const PR = 14;
const PT = 18;
const PB = 30;
const PW = W - PL - PR;
const PH = H - PT - PB;

const C = {
  amber: "#F0B44C",
  teal: "#43CFB6",
  sky: "#6FA9EA",
  coral: "#F0695C",
  fog: "#E8EEF9",
  mist: "#93A4C4",
  dim: "#5E7099",
  grid: "rgba(147,164,196,0.13)",
  zero: "rgba(232,238,249,0.35)",
};

function Tip({ xPct, children }: { xPct: number; children: ReactNode }) {
  const left = clamp(xPct, 14, 86);
  return (
    <div
      className="pointer-events-none absolute z-20 -translate-x-1/2 rounded-lg border border-line bg-ink-950/95 px-3 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.5)]"
      style={{ left: `${left}%`, top: 8 }}
    >
      {children}
    </div>
  );
}

function TipRow({ c, label, value }: { c: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-5 py-[1.5px]">
      <span className="flex items-center gap-1.5 text-[11px] text-mist">
        <span className="inline-block h-2 w-2 rounded-[3px]" style={{ background: c }} />
        {label}
      </span>
      <span className="tabular font-mono text-[11px] font-medium text-fog">{value}</span>
    </div>
  );
}

function xLabels(n: number): number[] {
  const step = Math.max(1, Math.ceil(n / 14));
  const out: number[] = [];
  for (let i = 0; i < n; i += step) out.push(i);
  if (out[out.length - 1] !== n - 1 && n - 1 - out[out.length - 1] >= step / 2) out.push(n - 1);
  return out;
}

const axisStyle: React.CSSProperties = {
  fontFamily: "IBM Plex Mono, monospace",
  fontSize: 10.5,
  fill: C.dim,
};

/* ================= Cash flow by year ================= */

export function CashFlowChart({ years }: { years: YearAgg[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = years.length;

  const { yTop, yBot } = useMemo(() => {
    const gMax = Math.max(...years.map((y) => y.gross), 1);
    const cMax = Math.max(...years.map((y) => y.costs), 0);
    const nMin = Math.min(...years.map((y) => y.net), 0);
    const top = niceCeil(gMax);
    const bot = Math.max(niceCeil(cMax), top * 0.22, Math.abs(nMin) * 1.15);
    return { yTop: top, yBot: -bot };
  }, [years]);

  const y = (v: number) => PT + ((yTop - v) / (yTop - yBot)) * PH;
  const xc = (i: number) => PL + ((i + 0.5) * PW) / n;
  const bw = clamp((PW / n) * 0.56, 4, 40);
  const zeroY = y(0);

  const gridVals = useMemo(() => {
    const vals: number[] = [];
    for (let i = 1; i <= 4; i++) vals.push((yTop / 4) * i);
    vals.push(yBot / 2);
    return vals;
  }, [yTop, yBot]);

  if (!n) return null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const i = Math.floor(((x - PL) / PW) * n);
          setHover(i >= 0 && i < n ? i : null);
        }}
        onMouseLeave={() => setHover(null)}
      >
        {gridVals.map((v) => (
          <g key={v}>
            <line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke={C.grid} strokeDasharray="3 5" />
            <text x={PL - 8} y={y(v) + 3.5} textAnchor="end" style={axisStyle}>
              {fmtCompact(v, v >= 1e6 ? 1 : 0)}
            </text>
          </g>
        ))}
        <line x1={PL} x2={W - PR} y1={zeroY} y2={zeroY} stroke={C.zero} strokeWidth={1} />
        <text x={PL - 8} y={zeroY + 3.5} textAnchor="end" style={axisStyle}>
          $0
        </text>

        {years.map((yr, i) => {
          const segs = [
            { v: yr.fee, c: C.amber },
            { v: yr.ancillary, c: C.sky },
            { v: yr.floatIncome, c: C.teal },
          ];
          let acc = 0;
          const dim = hover !== null && hover !== i;
          return (
            <g key={yr.year} opacity={dim ? 0.4 : 1} style={{ transition: "opacity .18s ease" }}>
              {segs.map((s, k) => {
                const topV = acc + s.v;
                const ry = y(topV);
                const rh = Math.max(y(acc) - ry, 0);
                acc = topV;
                return (
                  <motion.rect
                    key={k}
                    x={xc(i) - bw / 2}
                    width={bw}
                    fill={s.c}
                    rx={1.5}
                    initial={false}
                    animate={{ y: ry, height: rh }}
                    transition={{ type: "spring", stiffness: 180, damping: 28 }}
                  />
                );
              })}
              <motion.rect
                x={xc(i) - bw / 2}
                width={bw}
                fill={C.coral}
                opacity={0.88}
                rx={1.5}
                initial={false}
                animate={{ y: zeroY, height: Math.max(y(0) - y(-yr.costs), 0) }}
                transition={{ type: "spring", stiffness: 180, damping: 28 }}
              />
            </g>
          );
        })}

        <polyline
          points={years.map((yr, i) => `${xc(i)},${y(yr.net)}`).join(" ")}
          fill="none"
          stroke={C.fog}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        {years.map((yr, i) => (
          <circle
            key={i}
            cx={xc(i)}
            cy={y(yr.net)}
            r={hover === i ? 4.2 : 2.6}
            fill="#0A101F"
            stroke={C.fog}
            strokeWidth={1.6}
            style={{ transition: "r .15s ease" }}
          />
        ))}

        {xLabels(n).map((i) => (
          <text key={i} x={xc(i)} y={H - 9} textAnchor="middle" style={axisStyle}>
            Y{years[i].year}
          </text>
        ))}
      </svg>

      {hover !== null && (
        <Tip xPct={(xc(hover) / W) * 100}>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-amber">
            Year {years[hover].year}
          </div>
          <TipRow c={C.amber} label="Servicing fee" value={fmtCompact(years[hover].fee)} />
          <TipRow c={C.sky} label="Ancillary" value={fmtCompact(years[hover].ancillary)} />
          <TipRow c={C.teal} label="Float earnings" value={fmtCompact(years[hover].floatIncome)} />
          <TipRow c={C.coral} label="Servicing costs" value={`−${fmtCompact(years[hover].costs).replace("$", "$")}`} />
          <div className="my-1 h-px bg-line" />
          <TipRow c={C.fog} label="Net cash flow" value={fmtCompact(years[hover].net)} />
          <TipRow c={C.dim} label="End UPB" value={fmtCompact(years[hover].endUpb, 1)} />
        </Tip>
      )}
    </div>
  );
}

/* ================= UPB run-off ================= */

export function RunoffChart({ years, upb }: { years: YearAgg[]; upb: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = years.length;
  if (!n) return null;

  const yTopL = niceCeil(upb);
  const rMax = niceCeil(Math.max(...years.map((y) => y.prepay + y.defaults), 1));
  const yL = (v: number) => PT + ((yTopL - v) / yTopL) * PH;
  const xc = (i: number) => PL + ((i + 0.5) * PW) / n;
  const bw = clamp((PW / n) * 0.4, 2.5, 26);

  const area =
    `M ${xc(0)},${yL(years[0].endUpb)} ` +
    years.map((yr, i) => `L ${xc(i)},${yL(yr.endUpb)}`).join(" ") +
    ` L ${xc(n - 1)},${PT + PH} L ${xc(0)},${PT + PH} Z`;
  const line = years.map((yr, i) => `${i === 0 ? "M" : "L"} ${xc(i)},${yL(yr.endUpb)}`).join(" ");

  const yR = (v: number) => PT + PH - (v / rMax) * PH * 0.8;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const i = Math.floor(((x - PL) / PW) * n);
          setHover(i >= 0 && i < n ? i : null);
        }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.sky} stopOpacity="0.34" />
            <stop offset="100%" stopColor={C.sky} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={PL} x2={W - PR} y1={yL(yTopL * f)} y2={yL(yTopL * f)} stroke={C.grid} strokeDasharray="3 5" />
            <text x={PL - 8} y={yL(yTopL * f) + 3.5} textAnchor="end" style={axisStyle}>
              {fmtCompact(yTopL * f, 1)}
            </text>
          </g>
        ))}
        {[0.5, 1].map((f) => (
          <text key={f} x={W - PR + 2} y={yR(rMax * f) + 3.5} textAnchor="start" style={axisStyle}>
            {fmtCompact(rMax * f, 0)}
          </text>
        ))}

        {years.map((yr, i) => {
          const dim = hover !== null && hover !== i;
          return (
            <g key={i} opacity={dim ? 0.45 : 1} style={{ transition: "opacity .18s ease" }}>
              <motion.rect
                x={xc(i) - bw / 2}
                width={bw}
                fill={C.sky}
                opacity={0.5}
                rx={1.2}
                initial={false}
                animate={{ y: yR(yr.prepay), height: PT + PH - yR(yr.prepay) }}
                transition={{ type: "spring", stiffness: 180, damping: 28 }}
              />
              <motion.rect
                x={xc(i) - bw / 2}
                width={bw}
                fill={C.coral}
                opacity={0.85}
                rx={1.2}
                initial={false}
                animate={{ y: yR(yr.prepay + yr.defaults), height: yR(yr.prepay) - yR(yr.prepay + yr.defaults) }}
                transition={{ type: "spring", stiffness: 180, damping: 28 }}
              />
            </g>
          );
        })}

        <path d={area} fill="url(#balGrad)" />
        <path d={line} fill="none" stroke={C.sky} strokeWidth={2} strokeLinejoin="round" />
        {years.map((yr, i) => (
          <circle
            key={i}
            cx={xc(i)}
            cy={yL(yr.endUpb)}
            r={hover === i ? 4 : 2.3}
            fill="#0A101F"
            stroke={C.sky}
            strokeWidth={1.5}
          />
        ))}

        {xLabels(n).map((i) => (
          <text key={i} x={xc(i)} y={H - 9} textAnchor="middle" style={axisStyle}>
            Y{years[i].year}
          </text>
        ))}
        <text x={PL - 8} y={PT + PH + 3.5} textAnchor="end" style={axisStyle}>
          $0
        </text>
      </svg>

      {hover !== null && (
        <Tip xPct={(xc(hover) / W) * 100}>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-skyx">
            Year {years[hover].year}
          </div>
          <TipRow c={C.sky} label="Ending UPB" value={fmtCompact(years[hover].endUpb, 1)} />
          <TipRow c={C.sky} label="Prepayments" value={fmtCompact(years[hover].prepay, 1)} />
          <TipRow c={C.coral} label="Defaults" value={fmtCompact(years[hover].defaults, 1)} />
          <TipRow c={C.dim} label="Scheduled P&I" value={fmtCompact(years[hover].scheduled, 1)} />
        </Tip>
      )}
    </div>
  );
}

/* ================= Discounted value build-up ================= */

export function ValueBuildChart({ years, value }: { years: YearAgg[]; value: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = years.length;
  const HB = 260;
  const PHb = HB - PT - PB;
  if (!n) return null;

  const cums = years.map((y) => y.cumPv);
  const yTop = niceCeil(Math.max(...cums, 1));
  const yMinRaw = Math.min(...cums, 0);
  const yBot = yMinRaw < 0 ? -niceCeil(Math.abs(yMinRaw)) : -yTop * 0.06;
  const y = (v: number) => PT + ((yTop - v) / (yTop - yBot)) * PHb;
  const xc = (i: number) => PL + ((i + 0.5) * PW) / n;
  const zeroY = y(0);

  const line = cums.map((v, i) => `${i === 0 ? "M" : "L"} ${xc(i)},${y(v)}`).join(" ");
  const area = `${line} L ${xc(n - 1)},${zeroY} L ${xc(0)},${zeroY} Z`;
  const lastX = xc(n - 1);
  const lastY = y(cums[n - 1]);

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${HB}`}
        className="h-auto w-full"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          const i = Math.floor(((x - PL) / PW) * n);
          setHover(i >= 0 && i < n ? i : null);
        }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="pvGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={C.amber} stopOpacity="0.4" />
            <stop offset="100%" stopColor={C.amber} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.5, 1].map((f) => (
          <g key={f}>
            <line x1={PL} x2={W - PR} y1={y(yTop * f)} y2={y(yTop * f)} stroke={C.grid} strokeDasharray="3 5" />
            <text x={PL - 8} y={y(yTop * f) + 3.5} textAnchor="end" style={axisStyle}>
              {fmtCompact(yTop * f, 1)}
            </text>
          </g>
        ))}
        <line x1={PL} x2={W - PR} y1={zeroY} y2={zeroY} stroke={C.zero} />
        <text x={PL - 8} y={zeroY + 3.5} textAnchor="end" style={axisStyle}>
          $0
        </text>

        <path d={area} fill="url(#pvGrad)" />
        <path d={line} fill="none" stroke={C.amber} strokeWidth={2.2} strokeLinejoin="round" />

        {hover !== null && (
          <g>
            <line x1={xc(hover)} x2={xc(hover)} y1={PT} y2={PT + PHb} stroke={C.zero} strokeDasharray="2 4" />
            <circle cx={xc(hover)} cy={y(cums[hover])} r={4} fill="#0A101F" stroke={C.amber} strokeWidth={1.8} />
          </g>
        )}

        <circle className="pulse-dot" cx={lastX} cy={lastY} r={7} fill={C.amber} opacity={0.35} />
        <circle cx={lastX} cy={lastY} r={3.4} fill={C.amber} />
        <text
          x={Math.min(lastX + 4, W - PR - 90)}
          y={lastY - 10}
          style={{ ...axisStyle, fill: C.amber, fontSize: 12, fontWeight: 600 }}
          textAnchor="end"
        >
          = {fmtCompact(value)} fair value
        </text>

        {xLabels(n).map((i) => (
          <text key={i} x={xc(i)} y={HB - 9} textAnchor="middle" style={axisStyle}>
            Y{years[i].year}
          </text>
        ))}
      </svg>

      {hover !== null && (
        <Tip xPct={(xc(hover) / W) * 100}>
          <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.18em] text-amber">
            Year {years[hover].year}
          </div>
          <TipRow c={C.amber} label="Year PV" value={fmtCompact(years[hover].pv)} />
          <TipRow c={C.fog} label="Cumulative PV" value={fmtCompact(years[hover].cumPv)} />
          <TipRow c={C.dim} label="Share of value" value={`${((years[hover].cumPv / (value || 1)) * 100).toFixed(1)}%`} />
        </Tip>
      )}
    </div>
  );
}

/* ================= legend ================= */

export function Legend({ items }: { items: { c: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-mist">
          <span className="inline-block h-2 w-2 rounded-[3px]" style={{ background: it.c }} />
          {it.label}
        </span>
      ))}
    </div>
  );
}
