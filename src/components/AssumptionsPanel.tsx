import { Assumptions } from "../lib/model";

interface FieldDef {
  key: keyof Assumptions;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  scale?: number; // display = value / scale
  dp?: number; // display decimals
  hint?: string;
}

interface GroupDef {
  name: string;
  note: string;
  fields: FieldDef[];
}

const GROUPS: GroupDef[] = [
  {
    name: "Pool & Coupon",
    note: "Static pool geometry",
    fields: [
      { key: "upb", label: "Pool UPB", unit: "$M", min: 25, max: 2000, step: 25, scale: 1e6, dp: 0, hint: "Unpaid principal balance" },
      { key: "avgLoanSize", label: "Avg loan size", unit: "$", min: 100_000, max: 600_000, step: 5_000, dp: 0 },
      { key: "wac", label: "Note rate (WAC)", unit: "%", min: 2, max: 9, step: 0.125, dp: 3 },
      { key: "termMonths", label: "Original term", unit: "mo", min: 120, max: 480, step: 12, dp: 0 },
    ],
  },
  {
    name: "Prepayment & Credit",
    note: "CRR / CDR survival",
    fields: [
      { key: "cpr", label: "Prepayment (CPR)", unit: "%", min: 0, max: 40, step: 0.05, dp: 3, hint: "Voluntary — CRR" },
      { key: "cdr", label: "Foreclosure (CDR)", unit: "%", min: 0, max: 5, step: 0.01, dp: 2, hint: "Involuntary — CDR" },
      { key: "severity", label: "Loss severity", unit: "%", min: 0, max: 25, step: 0.5, dp: 1, hint: "Recourse share of foreclosed UPB" },
      { key: "delinqRate", label: "Delinquency 60+", unit: "%", min: 0, max: 15, step: 0.1, dp: 1 },
    ],
  },
  {
    name: "Servicing Economics",
    note: "Fee, ancillary & costs",
    fields: [
      { key: "servicingFeeBps", label: "Servicing fee", unit: "bps", min: 10, max: 60, step: 0.5, dp: 1, hint: "Annual, on UPB" },
      { key: "ancillaryPerLoanYear", label: "Ancillary income", unit: "$/ln/yr", min: 0, max: 100, step: 1, dp: 0 },
      { key: "costPerLoanYear", label: "Base cost to service", unit: "$/ln/yr", min: 30, max: 200, step: 1, dp: 0 },
      { key: "delinqIncrCost", label: "Delq. incremental cost", unit: "$/ln/yr", min: 0, max: 200, step: 5, dp: 0 },
      { key: "foreclosureCost", label: "Foreclosure loss", unit: "$/event", min: 0, max: 15_000, step: 100, dp: 0 },
      { key: "advanceLossBps", label: "Advance interest loss", unit: "bps", min: 0, max: 100, step: 1, dp: 0, hint: "On defaulted UPB (GNMA)" },
    ],
  },
  {
    name: "Float Earnings",
    note: "Escrow & P&I remittance",
    fields: [
      { key: "escrowFundsPerLoan", label: "Escrow funds held", unit: "$/loan", min: 0, max: 1500, step: 10, dp: 0 },
      { key: "floatRate", label: "Float earnings (SOFR)", unit: "%", min: 0, max: 8, step: 0.05, dp: 2 },
      { key: "escrowBorrowerRate", label: "Escrow paid to borrower", unit: "%", min: 0, max: 4, step: 0.25, dp: 2, hint: "e.g. California 2%" },
      { key: "piFloatDays", label: "P&I float days", unit: "days", min: 0, max: 25, step: 1, dp: 0, hint: "A/A ≈ 2 · S/A ≈ 17" },
    ],
  },
  {
    name: "Discount Rate",
    note: "Treasury build-up + spread",
    fields: [
      { key: "discountRate", label: "Discount rate", unit: "%", min: 4, max: 18, step: 0.05, dp: 2, hint: "5y/10y avg + risk spread" },
    ],
  },
];

function Field({
  def,
  value,
  baseValue,
  onPatch,
}: {
  def: FieldDef;
  value: number;
  baseValue: number;
  onPatch: (patch: Partial<Assumptions>) => void;
}) {
  const scale = def.scale ?? 1;
  const disp = value / scale;
  const edited = Math.abs(value - baseValue) > 1e-9;

  const setFrom = (raw: number) => {
    if (!Number.isFinite(raw)) return;
    const v = Math.min(def.max, Math.max(def.min, raw)) * scale;
    onPatch({ [def.key]: v } as Partial<Assumptions>);
  };

  return (
    <div className="group/field py-[9px]">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-[12px] font-medium text-mist transition-colors group-hover/field:text-fog" title={def.hint}>
          {def.label}
          {edited && <span className="h-1.5 w-1.5 rounded-full bg-amber shadow-[0_0_6px_rgba(240,180,76,0.8)]" />}
        </label>
        <span className="flex items-center gap-1.5">
          <input
            type="number"
            className="field-input"
            value={Number(disp.toFixed(def.dp ?? 2))}
            step={def.step}
            min={def.min}
            max={def.max}
            onChange={(e) => setFrom(parseFloat(e.target.value))}
          />
          <span className="w-[52px] font-mono text-[10.5px] uppercase tracking-wide text-dim">{def.unit}</span>
        </span>
      </div>
      <input
        type="range"
        className="slider"
        min={def.min}
        max={def.max}
        step={def.step}
        value={disp}
        onChange={(e) => setFrom(parseFloat(e.target.value))}
        aria-label={def.label}
      />
    </div>
  );
}

export default function AssumptionsPanel({
  a,
  baseA,
  onPatch,
}: {
  a: Assumptions;
  baseA: Assumptions;
  onPatch: (patch: Partial<Assumptions>) => void;
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <span className="panel-title">Input Assumptions</span>
        <span className="font-mono text-[10px] uppercase tracking-widest text-dim">
          {GROUPS.reduce((n, g) => n + g.fields.length, 0)} inputs
        </span>
      </div>
      <div className="max-h-[calc(100vh-190px)] overflow-y-auto px-4 pb-3 pt-1 lg:max-h-none">
        {GROUPS.map((g) => {
          const edits = g.fields.filter((f) => Math.abs(a[f.key] - baseA[f.key]) > 1e-9).length;
          return (
            <div key={g.name} className="border-b border-line/60 last:border-0">
              <div className="flex items-baseline justify-between pt-3.5">
                <h3 className="font-display text-[15px] font-semibold text-fog">{g.name}</h3>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-dim">
                  {edits > 0 ? (
                    <span className="text-amber">{edits} edited</span>
                  ) : (
                    g.note
                  )}
                </span>
              </div>
              <div className="divide-y divide-line/40">
                {g.fields.map((f) => (
                  <Field
                    key={f.key}
                    def={f}
                    value={a[f.key]}
                    baseValue={baseA[f.key]}
                    onPatch={onPatch}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
