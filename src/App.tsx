import { useMemo, useState } from "react";
import AssumptionsPanel from "./components/AssumptionsPanel";
import { CashFlowChart, RunoffChart, ValueBuildChart, Legend } from "./components/Charts";
import { ShockTable, Tornado, Heatmap, CombinedCard } from "./components/ShockViz";
import { BrandMark, Reveal, SectionHead, TickerValue } from "./components/ui";
import {
  Assumptions,
  PRESETS,
  buildCsv,
  computeHeatmap,
  computeShockMatrix,
  fmtBps,
  fmtCompact,
  fmtPct,
  runModel,
} from "./lib/model";
import type { ShockDir } from "./lib/model";

function Kpi({
  label,
  sub,
  children,
  accent = false,
}: {
  label: string;
  sub?: string;
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="panel relative overflow-hidden px-5 py-4">
      {accent && (
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(340px_120px_at_18%_0%,rgba(240,180,76,0.14),transparent_70%)]" />
      )}
      <div className="panel-title mb-1.5">{label}</div>
      <div
        className={`font-mono font-semibold tracking-tight tabular ${
          accent ? "text-[27px] text-amber sm:text-[31px]" : "text-[22px] text-fog sm:text-[25px]"
        }`}
      >
        {children}
      </div>
      {sub && <div className="mt-1 font-mono text-[10.5px] text-dim">{sub}</div>}
    </div>
  );
}

function TraceChip({ k, v }: { k: string; v: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-lg border border-line bg-ink-850/80 px-3 py-1.5">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-dim">{k}</span>
      <span className="tabular font-mono text-[12px] font-medium text-fog">{v}</span>
    </span>
  );
}

export default function App() {
  const [presetId, setPresetId] = useState("fnma30");
  const [assumptions, setAssumptions] = useState<Assumptions>({ ...PRESETS[0].a });
  const [dir, setDir] = useState<ShockDir>("adverse");
  const [flash, setFlash] = useState<string | null>(null);

  const presetBase = useMemo(
    () => PRESETS.find((p) => p.id === presetId)?.a ?? PRESETS[0].a,
    [presetId],
  );

  const res = useMemo(() => runModel(assumptions), [assumptions]);
  const matrix = useMemo(() => computeShockMatrix(assumptions), [assumptions]);
  const heat = useMemo(() => computeHeatmap(assumptions), [assumptions]);

  const patch = (p: Partial<Assumptions>) => {
    setAssumptions((a) => ({ ...a, ...p }));
    setPresetId("custom");
  };

  const selectPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    setAssumptions({ ...p.a });
    setPresetId(id);
    notify(`${p.name} loaded`);
  };

  const applyScenario = (a: Assumptions, label: string) => {
    setAssumptions({ ...a });
    setPresetId("custom");
    notify(`Scenario loaded — ${label}`);
  };

  const notify = (msg: string) => {
    setFlash(msg);
    window.setTimeout(() => setFlash(null), 2400);
  };

  const exportCsv = () => {
    const csv = buildCsv(assumptions, res);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = `msr-cashflows-${presetId}.csv`;
    document.body.appendChild(el);
    el.click();
    el.remove();
    URL.revokeObjectURL(url);
    notify("Monthly cash flows exported (CSV)");
  };

  return (
    <div className="min-h-screen">
      <div className="scene" aria-hidden="true" />

      {/* toast */}
      {flash && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-lg border border-amber/50 bg-ink-950/95 px-4 py-2 font-mono text-[11.5px] text-amber shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
          {flash}
          <span className="blink-caret ml-1">▍</span>
        </div>
      )}

      {/* ---------------- header ---------------- */}
      <header className="sticky top-0 z-40 border-b border-line/80 bg-ink-900/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2 px-5 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandMark size={30} />
            <div>
              <div className="font-display text-[17px] font-semibold leading-none tracking-tight text-fog">
                MSR Valuation Engine
              </div>
              <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-dim">
                Static-pool DCF · input assumption shocks
              </div>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-2">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-dim">Portfolio</span>
              <select className="select-ctl" value={presetId} onChange={(e) => selectPreset(e.target.value)}>
                {PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
                {presetId === "custom" && <option value="custom">Custom scenario</option>}
              </select>
            </label>
            <button className="btn-ghost" onClick={exportCsv}>
              ⤓ Export CSV
            </button>
            <button
              className="btn-ghost"
              onClick={() => {
                setAssumptions({ ...PRESETS[0].a });
                setPresetId("fnma30");
                notify("Reset to Fannie Mae base case");
              }}
            >
              Reset
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-5 pb-16 lg:px-8">
        {/* ---------------- opening: fair value readout ---------------- */}
        <section className="pt-8">
          <Reveal>
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="kicker mb-2">Mark-to-model · {PRESETS.find((p) => p.id === presetId)?.name ?? "Custom scenario"}</div>
                <h1 className="font-display text-[34px] font-semibold leading-[1.05] tracking-tight text-fog sm:text-[44px]">
                  Mortgage servicing rights,
                  <br />
                  <em className="text-amber">shocked</em> assumption by assumption.
                </h1>
              </div>
              <p className="max-w-[400px] text-[13.5px] leading-relaxed text-mist">
                A monthly static-pool cash-flow engine built on the Wilary Winn
                white-paper methodology — edit any of the 21 inputs on the left,
                then stress the fair value with the full shock battery below.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.08}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
              <Kpi label="MSR Fair Value" sub="Σ discounted net servicing CF" accent>
                <TickerValue value={res.value} format={(v) => fmtCompact(v)} />
              </Kpi>
              <Kpi label="Value / UPB" sub="basis points of pool balance">
                <TickerValue value={res.valueBps} format={(v) => v.toFixed(1)} />
                <span className="ml-1 text-[14px] text-mist">bps</span>
              </Kpi>
              <Kpi label="Multiple" sub="of year-1 net servicing income">
                <TickerValue value={res.multiple} format={(v) => `${v.toFixed(2)}×`} />
              </Kpi>
              <Kpi label="Weighted Avg Life" sub="cash-flow weighted, years">
                <TickerValue value={res.walYears} format={(v) => v.toFixed(2)} />
                <span className="ml-1 text-[14px] text-mist">yrs</span>
              </Kpi>
              <Kpi label="Yr-1 Net Income" sub="first 12 months, undiscounted">
                <TickerValue value={res.year1Net} format={(v) => fmtCompact(v)} />
              </Kpi>
              <Kpi label="Lifetime Net CF" sub={`${res.totalMonths} projected months`}>
                <TickerValue value={res.lifetimeNet} format={(v) => fmtCompact(v)} />
              </Kpi>
            </div>
          </Reveal>

          <Reveal delay={0.14}>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <TraceChip k="SMM" v={fmtPct(res.smm * 100, 3)} />
              <TraceChip k="MDR" v={fmtPct(res.mdr * 100, 4)} />
              <TraceChip k="Monthly P&I" v={fmtCompact(res.monthlyPI, 2)} />
              <TraceChip k="Loans" v={Math.round(res.initialLoans).toLocaleString("en-US")} />
              <TraceChip k="Gross income" v={fmtCompact(res.lifetimeGross, 1)} />
              <TraceChip k="Total costs" v={fmtCompact(res.lifetimeCosts, 1)} />
              <span className="ml-auto hidden font-mono text-[10px] uppercase tracking-[0.18em] text-dim md:inline">
                engine: live recalc <span className="text-teal">●</span>
              </span>
            </div>
          </Reveal>
        </section>

        {/* ---------------- assumptions + projections ---------------- */}
        <section className="mt-12 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Reveal className="lg:sticky lg:top-[76px]">
              <AssumptionsPanel a={assumptions} baseA={presetBase} onPatch={patch} />
            </Reveal>
          </div>

          <div className="space-y-5 lg:col-span-8">
            <Reveal>
              <div className="panel p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="panel-title mb-1">Projected Net Servicing Cash Flow</div>
                    <p className="text-[12px] text-mist">Annual gross income stacked against servicing costs; line traces net cash flow.</p>
                  </div>
                  <Legend
                    items={[
                      { c: "#F0B44C", label: "Fee" },
                      { c: "#6FA9EA", label: "Ancillary" },
                      { c: "#43CFB6", label: "Float" },
                      { c: "#F0695C", label: "Costs" },
                      { c: "#E8EEF9", label: "Net" },
                    ]}
                  />
                </div>
                <CashFlowChart years={res.years} />
              </div>
            </Reveal>

            <Reveal delay={0.06}>
              <div className="panel p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="panel-title mb-1">Pool Run-off</div>
                    <p className="text-[12px] text-mist">
                      Ending UPB under {fmtPct(assumptions.cpr, 2)} CPR / {fmtPct(assumptions.cdr, 2)} CDR; bars show annual prepayments & defaults (right axis).
                    </p>
                  </div>
                  <Legend
                    items={[
                      { c: "#6FA9EA", label: "Balance / prepay" },
                      { c: "#F0695C", label: "Defaults" },
                    ]}
                  />
                </div>
                <RunoffChart years={res.years} upb={assumptions.upb} />
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="panel p-5">
                <div className="mb-4">
                  <div className="panel-title mb-1">Discounted Value Build-up</div>
                  <p className="text-[12px] text-mist">
                    Cumulative present value at {fmtPct(assumptions.discountRate, 2)} discount — how the {fmtBps(res.valueBps)} asset assembles over time.
                  </p>
                </div>
                <ValueBuildChart years={res.years} value={res.value} />
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------------- shock battery ---------------- */}
        <section className="mt-16">
          <Reveal>
            <SectionHead
              kicker="Sensitivity analysis"
              title="The assumption shock battery"
              sub="Each input is shocked in isolation — exactly the battery Wilary Winn applies to its sample 30-year loans — while every other assumption stays at base. Flip direction, then load any shocked scenario straight into the engine."
              right={
                <div className="flex rounded-lg border border-line bg-ink-950/60 p-1">
                  <button className={`seg ${dir === "adverse" ? "on-adv" : ""}`} onClick={() => setDir("adverse")}>
                    Adverse
                  </button>
                  <button className={`seg ${dir === "beneficial" ? "on-ben" : ""}`} onClick={() => setDir("beneficial")}>
                    Beneficial
                  </button>
                </div>
              }
            />
          </Reveal>

          <Reveal delay={0.05}>
            <ShockTable rows={matrix.rows} dir={dir} a={assumptions} onApply={applyScenario} />
          </Reveal>

          <div className="mt-5 grid gap-5 xl:grid-cols-3">
            <Reveal className="xl:col-span-2">
              <div className="panel h-full p-5">
                <div className="mb-2 flex items-center justify-between">
                  <div>
                    <div className="panel-title mb-1">Sensitivity Tornado</div>
                    <p className="text-[12px] text-mist">Δ fair value (bps of UPB) — adverse left, beneficial right.</p>
                  </div>
                  <Legend
                    items={[
                      { c: "#F0695C", label: "Adverse" },
                      { c: "#43CFB6", label: "Beneficial" },
                    ]}
                  />
                </div>
                <Tornado rows={matrix.rows} />
              </div>
            </Reveal>

            <div className="flex flex-col gap-5">
              <Reveal delay={0.08}>
                <CombinedCard
                  title="All-adverse stack"
                  tone="adv"
                  res={matrix.combinedAdv.res}
                  a={matrix.combinedAdv.a}
                  base={matrix.base}
                  upb={assumptions.upb}
                  onApply={applyScenario}
                />
              </Reveal>
              <Reveal delay={0.14}>
                <CombinedCard
                  title="All-beneficial stack"
                  tone="ben"
                  res={matrix.combinedBen.res}
                  a={matrix.combinedBen.a}
                  base={matrix.base}
                  upb={assumptions.upb}
                  onApply={applyScenario}
                />
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------------- heatmap ---------------- */}
        <section className="mt-16">
          <Reveal>
            <SectionHead
              kicker="Two-factor surface"
              title="Discount rate × prepayment speed"
              sub="The two inputs the white paper flags as most consequential, crossed into a full valuation surface. The amber-ringed cell is your current base case."
            />
          </Reveal>
          <Reveal delay={0.06}>
            <Heatmap data={heat} />
          </Reveal>
        </section>

        {/* ---------------- methodology ---------------- */}
        <section className="mt-16 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <div className="panel h-full p-6">
              <div className="kicker mb-3">Engine mechanics</div>
              <h3 className="font-display text-[22px] font-semibold text-fog">How the cash flows are built</h3>
              <ul className="mt-4 space-y-3 text-[13px] leading-relaxed text-mist">
                {[
                  ["Survival", "CPR → SMM = 1 − (1 − CPR)^(1/12); CDR → MDR likewise. Each month the pool sheds scheduled principal, then voluntary prepayments off the survivors, then defaults."],
                  ["Fee", "Servicing fee accrues monthly on beginning UPB — 25 bps conventional, 37.5 ARM, 44 GNMA in the sample presets."],
                  ["Per-loan economics", "Ancillary income and base cost run in $/loan/year (not bps), so loan size shocks move value through unit count, matching the paper's treatment."],
                  ["Credit", "Each foreclosure event books a one-time loss ($1,400 conventional → $7,500 VA), advance-interest loss on defaulted UPB for scheduled/scheduled GNMA, plus any recourse severity share. Delinquent loans carry an incremental servicing cost."],
                  ["Float", "Escrow T&I balances and P&I remittance lag (2 days actual/actual, 17 scheduled/actual) earn the SOFR-based float rate, net of any rate paid to mortgagors."],
                  ["Discount", "Net monthly cash flow discounted at rate/12 — a 5y/10y Treasury build-up plus risk spread, per the paper's 9.50% conventional base."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3">
                    <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
                    <span>
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-amber">{t}</span>
                      <span className="text-dim"> — </span>
                      {d}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <div className="panel h-full p-6">
              <div className="kicker mb-3">Provenance & caveats</div>
              <h3 className="font-display text-[22px] font-semibold text-fog">Benchmarked to the Wilary Winn white paper</h3>
              <p className="mt-4 text-[13px] leading-relaxed text-mist">
                Shock magnitudes mirror the April 2026 Wilary Winn white paper,{" "}
                <em className="text-fog">Mortgage Servicing Rights Valuation — Input Assumption &amp; Shocks</em>: loan size −20%,
                ancillary −20%, cost +20%, foreclosure rate 2×, foreclosure cost +20%, escrow −20%, SOFR flat 2.00%,
                discount rate +20% (9.50% → 11.40%), prepayment +20%, and the MIAC-mapped −50 bps rate shock
                (CPR 11.079% → 19.111%, +72.5%).
              </p>
              <p className="mt-3 text-[13px] leading-relaxed text-mist">
                Sample pool: $500M of 30-year production at 12/31/2025 PMMS note rates, Minnesota delinquency experience,
                Q4-2025 survey cost/ancillary medians. Prepayment speeds are flat life-of-loan; the engine is a single
                static cohort, not the loan-level MIAC tranche model.
              </p>
              <a
                href="https://wilwinn.com/resources/mortgage-servicing-rights-valuation-input-assumption-shocks-white-paper/"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-amber/45 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-amber transition-all hover:-translate-y-0.5 hover:bg-amber/10"
              >
                Read the source white paper
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 8L8 2M8 2H3.5M8 2v4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <p className="mt-5 border-t border-line/70 pt-4 text-[11px] leading-relaxed text-dim">
                Illustrative analytics for education and scenario exploration. Not a fair-value opinion under ASC 860 /
                ASC 350-50, and not investment, accounting, or audit advice.
              </p>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line/80 py-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-5 lg:px-8">
          <div className="flex items-center gap-2.5">
            <BrandMark size={20} />
            <span className="font-mono text-[11px] text-dim">
              MSR VALUATION ENGINE · static-pool DCF with assumption shocks
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-dim">
            methodology after Wilary Winn LLC (Apr 2026)
          </span>
        </div>
      </footer>
    </div>
  );
}
