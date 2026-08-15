/* ------------------------------------------------------------------ */
/*  MSR static-pool DCF engine — mirrors the Wilary Winn (Apr 2026)   */
/*  white-paper methodology: fee on UPB, per-loan economics, float,   */
/*  foreclosure events, CPR/CDR survival, monthly discounting.        */
/* ------------------------------------------------------------------ */

export interface Assumptions {
  upb: number; // pool unpaid principal balance ($)
  avgLoanSize: number; // average loan size ($)
  wac: number; // weighted-average note rate (%)
  termMonths: number; // original term (months)
  servicingFeeBps: number; // annual servicing fee (bps of UPB)
  cpr: number; // annual voluntary prepayment speed — CRR (%)
  cdr: number; // annual foreclosure/default rate — CDR (%)
  severity: number; // loss borne on foreclosed UPB — recourse share (%)
  delinqRate: number; // % of loans 60+ dpd
  delinqIncrCost: number; // incremental cost to service a delinquent loan ($/loan/yr)
  foreclosureCost: number; // one-time loss/cost per foreclosure event ($)
  advanceLossBps: number; // interest lost on servicing advances (bps of defaulted UPB)
  ancillaryPerLoanYear: number; // late fees, insurance income… ($/loan/yr)
  costPerLoanYear: number; // base cost to service ($/loan/yr)
  escrowFundsPerLoan: number; // T&I escrow float balance held ($/loan)
  escrowBorrowerRate: number; // interest paid to mortgagor on escrow (%)
  piFloatDays: number; // P&I remittance float days (remittance method)
  floatRate: number; // SOFR-based float earnings rate (%)
  discountRate: number; // DCF discount rate (%)
}

export interface MonthRow {
  m: number;
  begUpb: number;
  interest: number;
  scheduled: number;
  prepay: number;
  defaults: number;
  endUpb: number;
  loans: number;
  fee: number;
  ancillary: number;
  floatEscrow: number;
  floatPI: number;
  baseCost: number;
  delinqCost: number;
  foreclosureEvents: number;
  foreclosureCosts: number;
  advanceLoss: number;
  recourseLoss: number;
  net: number;
  pv: number;
  cumPv: number;
}

export interface YearAgg {
  year: number;
  fee: number;
  ancillary: number;
  floatIncome: number;
  gross: number;
  costs: number;
  net: number;
  pv: number;
  cumPv: number;
  endUpb: number;
  prepay: number;
  defaults: number;
  scheduled: number;
}

export interface ModelResult {
  rows: MonthRow[];
  years: YearAgg[];
  value: number;
  valueBps: number;
  walYears: number;
  year1Net: number;
  lifetimeNet: number;
  lifetimeGross: number;
  lifetimeCosts: number;
  multiple: number;
  totalMonths: number;
  smm: number;
  mdr: number;
  initialLoans: number;
  monthlyPI: number;
}

/* ------------------------------- presets ------------------------------- */
/* Sample 30-yr loans modeled in the Wilary Winn sensitivity analysis      */
/* (PMMS 12/31/2025 note rates, MBA Minnesota delinquency, Q4-25 surveys). */

const POOL = { upb: 500_000_000, termMonths: 360 };

export interface Preset {
  id: string;
  name: string;
  tag: string;
  a: Assumptions;
}

export const PRESETS: Preset[] = [
  {
    id: "fnma30",
    name: "Fannie Mae 30-yr Fixed",
    tag: "25 bps · actual/actual",
    a: {
      ...POOL,
      avgLoanSize: 275_000,
      wac: 6.125,
      servicingFeeBps: 25,
      cpr: 11.079,
      cdr: 0.14,
      severity: 0,
      delinqRate: 2.8,
      delinqIncrCost: 40,
      foreclosureCost: 1_400,
      advanceLossBps: 0,
      ancillaryPerLoanYear: 25,
      costPerLoanYear: 70,
      escrowFundsPerLoan: 450,
      escrowBorrowerRate: 0,
      piFloatDays: 2,
      floatRate: 4.0,
      discountRate: 9.5,
    },
  },
  {
    id: "fhmlc30",
    name: "Freddie Mac 30-yr Fixed",
    tag: "25 bps · scheduled/actual",
    a: {
      ...POOL,
      avgLoanSize: 275_000,
      wac: 6.125,
      servicingFeeBps: 25,
      cpr: 11.079,
      cdr: 0.16,
      severity: 0,
      delinqRate: 2.9,
      delinqIncrCost: 40,
      foreclosureCost: 1_400,
      advanceLossBps: 0,
      ancillaryPerLoanYear: 25,
      costPerLoanYear: 70,
      escrowFundsPerLoan: 445,
      escrowBorrowerRate: 0,
      piFloatDays: 17,
      floatRate: 4.0,
      discountRate: 9.5,
    },
  },
  {
    id: "fnma_arm",
    name: "Fannie Mae ARM",
    tag: "37.5 bps · hybrid ARM",
    a: {
      ...POOL,
      avgLoanSize: 275_000,
      wac: 5.75,
      servicingFeeBps: 37.5,
      cpr: 23.289,
      cdr: 0.18,
      severity: 0,
      delinqRate: 2.6,
      delinqIncrCost: 40,
      foreclosureCost: 1_400,
      advanceLossBps: 0,
      ancillaryPerLoanYear: 25,
      costPerLoanYear: 75,
      escrowFundsPerLoan: 450,
      escrowBorrowerRate: 0,
      piFloatDays: 2,
      floatRate: 4.0,
      discountRate: 11.5,
    },
  },
  {
    id: "fnma30ne",
    name: "Fannie Mae 30-yr (Non-Escrow)",
    tag: "25 bps · no T&I float",
    a: {
      ...POOL,
      avgLoanSize: 275_000,
      wac: 6.125,
      servicingFeeBps: 25,
      cpr: 11.079,
      cdr: 0.14,
      severity: 0,
      delinqRate: 2.8,
      delinqIncrCost: 40,
      foreclosureCost: 1_400,
      advanceLossBps: 0,
      ancillaryPerLoanYear: 25,
      costPerLoanYear: 70,
      escrowFundsPerLoan: 0,
      escrowBorrowerRate: 0,
      piFloatDays: 2,
      floatRate: 4.0,
      discountRate: 9.5,
    },
  },
  {
    id: "gnma_fha",
    name: "Ginnie Mae FHA 30-yr",
    tag: "44 bps · scheduled/scheduled",
    a: {
      ...POOL,
      avgLoanSize: 255_000,
      wac: 6.375,
      servicingFeeBps: 44,
      cpr: 19.221,
      cdr: 0.52,
      severity: 0,
      delinqRate: 4.4,
      delinqIncrCost: 60,
      foreclosureCost: 4_500,
      advanceLossBps: 12,
      ancillaryPerLoanYear: 35,
      costPerLoanYear: 85,
      escrowFundsPerLoan: 410,
      escrowBorrowerRate: 0,
      piFloatDays: 0,
      floatRate: 4.0,
      discountRate: 12.25,
    },
  },
  {
    id: "gnma_va",
    name: "Ginnie Mae VA 30-yr",
    tag: "44 bps · VA guarantee",
    a: {
      ...POOL,
      avgLoanSize: 295_000,
      wac: 6.125,
      servicingFeeBps: 44,
      cpr: 15.654,
      cdr: 0.71,
      severity: 0,
      delinqRate: 5.1,
      delinqIncrCost: 60,
      foreclosureCost: 7_500,
      advanceLossBps: 12,
      ancillaryPerLoanYear: 35,
      costPerLoanYear: 85,
      escrowFundsPerLoan: 410,
      escrowBorrowerRate: 0,
      piFloatDays: 0,
      floatRate: 4.0,
      discountRate: 12.25,
    },
  },
];

/* -------------------------------- engine ------------------------------- */

export function runModel(a: Assumptions): ModelResult {
  const r = a.wac / 1200;
  const smm = 1 - Math.pow(1 - clamp(a.cpr, 0, 99.9) / 100, 1 / 12);
  const mdr = 1 - Math.pow(1 - clamp(a.cdr, 0, 99.9) / 100, 1 / 12);
  const dr = a.discountRate / 1200;
  const n = Math.max(12, Math.round(a.termMonths));

  const monthlyPI =
    r > 0 ? (a.upb * r) / (1 - Math.pow(1 + r, -n)) : a.upb / n;

  const rows: MonthRow[] = [];
  const yearMap = new Map<number, YearAgg>();
  let beg = a.upb;
  let cumPv = 0;
  let sumTn = 0;
  let sumN = 0;
  let lifetimeGross = 0;
  let lifetimeCosts = 0;

  for (let m = 1; m <= n && beg > Math.max(1000, a.upb * 1e-6); m++) {
    const loans = beg / a.avgLoanSize;
    const interest = beg * r;
    const scheduled = clamp(monthlyPI - interest, 0, beg);
    const prepay = (beg - scheduled) * smm;
    const defaults = (beg - scheduled - prepay) * mdr;
    const principalOut = scheduled + prepay + defaults;

    const fee = (beg * a.servicingFeeBps) / 1e4 / 12;
    const ancillary = (loans * a.ancillaryPerLoanYear) / 12;
    const escrowBal = loans * a.escrowFundsPerLoan;
    const floatEscrow = (escrowBal * Math.max(a.floatRate - a.escrowBorrowerRate, 0)) / 1200;
    const piBalance = ((scheduled + interest) * a.piFloatDays) / 30;
    const floatPI = (piBalance * a.floatRate) / 1200;

    const baseCost = (loans * a.costPerLoanYear) / 12;
    const delinqCost = ((a.delinqRate / 100) * loans * a.delinqIncrCost) / 12;
    const foreclosureEvents = defaults / a.avgLoanSize;
    const foreclosureCosts = foreclosureEvents * a.foreclosureCost;
    const advanceLoss = (defaults * a.advanceLossBps) / 1e4;
    const recourseLoss = (defaults * a.severity) / 100;

    const gross = fee + ancillary + floatEscrow + floatPI;
    const costs = baseCost + delinqCost + foreclosureCosts + advanceLoss + recourseLoss;
    const net = gross - costs;
    const pv = net / Math.pow(1 + dr, m);
    cumPv += pv;
    sumTn += m * net;
    sumN += net;
    lifetimeGross += gross;
    lifetimeCosts += costs;

    rows.push({
      m,
      begUpb: beg,
      interest,
      scheduled,
      prepay,
      defaults,
      endUpb: beg - principalOut,
      loans,
      fee,
      ancillary,
      floatEscrow,
      floatPI,
      baseCost,
      delinqCost,
      foreclosureEvents,
      foreclosureCosts,
      advanceLoss,
      recourseLoss,
      net,
      pv,
      cumPv,
    });

    const yr = Math.ceil(m / 12);
    let y = yearMap.get(yr);
    if (!y) {
      y = {
        year: yr,
        fee: 0,
        ancillary: 0,
        floatIncome: 0,
        gross: 0,
        costs: 0,
        net: 0,
        pv: 0,
        cumPv: 0,
        endUpb: 0,
        prepay: 0,
        defaults: 0,
        scheduled: 0,
      };
      yearMap.set(yr, y);
    }
    y.fee += fee;
    y.ancillary += ancillary;
    y.floatIncome += floatEscrow + floatPI;
    y.gross += gross;
    y.costs += costs;
    y.net += net;
    y.pv += pv;
    y.cumPv = cumPv;
    y.endUpb = beg - principalOut;
    y.prepay += prepay;
    y.defaults += defaults;
    y.scheduled += scheduled;

    beg -= principalOut;
  }

  const years = [...yearMap.values()].sort((x, y) => x.year - y.year);
  const value = cumPv;
  const year1Net = years.length ? years[0].net : 0;

  return {
    rows,
    years,
    value,
    valueBps: a.upb > 0 ? (value / a.upb) * 1e4 : 0,
    walYears: sumN > 0 ? sumTn / sumN / 12 : 0,
    year1Net,
    lifetimeNet: sumN,
    lifetimeGross,
    lifetimeCosts,
    multiple: year1Net > 0 ? value / year1Net : 0,
    totalMonths: rows.length,
    smm,
    mdr,
    initialLoans: a.upb / a.avgLoanSize,
    monthlyPI,
  };
}

/* --------------------- shock battery (per white paper) ------------------ */

export type ShockDir = "adverse" | "beneficial";

export interface ShockSpec {
  id: string;
  label: string;
  baseLabel: (a: Assumptions) => string;
  advLabel: (a: Assumptions) => string;
  benLabel: (a: Assumptions) => string;
  adv: (a: Assumptions) => Assumptions;
  ben: (a: Assumptions) => Assumptions;
}

const p2 = (v: number) => `${v.toFixed(2)}%`;
const p3 = (v: number) => `${v.toFixed(3)}%`;
const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export const SHOCKS: ShockSpec[] = [
  {
    id: "discount",
    label: "Discount rate +20%",
    baseLabel: (a) => p2(a.discountRate),
    advLabel: (a) => p2(a.discountRate * 1.2),
    benLabel: (a) => p2(a.discountRate * 0.8),
    adv: (a) => ({ ...a, discountRate: +(a.discountRate * 1.2).toFixed(3) }),
    ben: (a) => ({ ...a, discountRate: +(a.discountRate * 0.8).toFixed(3) }),
  },
  {
    id: "prepay20",
    label: "Prepayment speed +20%",
    baseLabel: (a) => p3(a.cpr),
    advLabel: (a) => p3(a.cpr * 1.2),
    benLabel: (a) => p3(a.cpr / 1.2),
    adv: (a) => ({ ...a, cpr: +(a.cpr * 1.2).toFixed(3) }),
    ben: (a) => ({ ...a, cpr: +(a.cpr / 1.2).toFixed(3) }),
  },
  {
    id: "rates50",
    label: "Mortgage rates −50 bps (MIAC speed)",
    baseLabel: (a) => p3(a.cpr),
    advLabel: (a) => p3(a.cpr * 1.725),
    benLabel: (a) => p3(a.cpr / 1.725),
    adv: (a) => ({ ...a, cpr: +(a.cpr * 1.725).toFixed(3) }),
    ben: (a) => ({ ...a, cpr: +(a.cpr / 1.725).toFixed(3) }),
  },
  {
    id: "sofr",
    label: "SOFR curve flat 2.00%",
    baseLabel: (a) => p2(a.floatRate),
    advLabel: () => "2.00%",
    benLabel: (a) => p2(a.floatRate + 2),
    adv: (a) => ({ ...a, floatRate: Math.min(a.floatRate, 2.0) }),
    ben: (a) => ({ ...a, floatRate: +(a.floatRate + 2).toFixed(2) }),
  },
  {
    id: "escrow",
    label: "Escrow payment −20%",
    baseLabel: (a) => usd(a.escrowFundsPerLoan),
    advLabel: (a) => usd(a.escrowFundsPerLoan * 0.8),
    benLabel: (a) => usd(a.escrowFundsPerLoan * 1.25),
    adv: (a) => ({ ...a, escrowFundsPerLoan: +(a.escrowFundsPerLoan * 0.8).toFixed(0) }),
    ben: (a) => ({ ...a, escrowFundsPerLoan: +(a.escrowFundsPerLoan * 1.25).toFixed(0) }),
  },
  {
    id: "cost",
    label: "Servicing cost +20%",
    baseLabel: (a) => usd(a.costPerLoanYear),
    advLabel: (a) => usd(a.costPerLoanYear * 1.2),
    benLabel: (a) => usd(a.costPerLoanYear * 0.8),
    adv: (a) => ({ ...a, costPerLoanYear: +(a.costPerLoanYear * 1.2).toFixed(2) }),
    ben: (a) => ({ ...a, costPerLoanYear: +(a.costPerLoanYear * 0.8).toFixed(2) }),
  },
  {
    id: "ancillary",
    label: "Ancillary income −20%",
    baseLabel: (a) => usd(a.ancillaryPerLoanYear),
    advLabel: (a) => usd(a.ancillaryPerLoanYear * 0.8),
    benLabel: (a) => usd(a.ancillaryPerLoanYear * 1.25),
    adv: (a) => ({ ...a, ancillaryPerLoanYear: +(a.ancillaryPerLoanYear * 0.8).toFixed(2) }),
    ben: (a) => ({ ...a, ancillaryPerLoanYear: +(a.ancillaryPerLoanYear * 1.25).toFixed(2) }),
  },
  {
    id: "fclRate",
    label: "Foreclosure rate 2×",
    baseLabel: (a) => p2(a.cdr),
    advLabel: (a) => p2(a.cdr * 2),
    benLabel: (a) => p2(a.cdr * 0.5),
    adv: (a) => ({ ...a, cdr: +(a.cdr * 2).toFixed(3) }),
    ben: (a) => ({ ...a, cdr: +(a.cdr * 0.5).toFixed(3) }),
  },
  {
    id: "fclCost",
    label: "Foreclosure cost +20%",
    baseLabel: (a) => usd(a.foreclosureCost),
    advLabel: (a) => usd(a.foreclosureCost * 1.2),
    benLabel: (a) => usd(a.foreclosureCost * 0.8),
    adv: (a) => ({ ...a, foreclosureCost: +(a.foreclosureCost * 1.2).toFixed(0) }),
    ben: (a) => ({ ...a, foreclosureCost: +(a.foreclosureCost * 0.8).toFixed(0) }),
  },
  {
    id: "delinq",
    label: "Delinquency rate 2×",
    baseLabel: (a) => p2(a.delinqRate),
    advLabel: (a) => p2(a.delinqRate * 2),
    benLabel: (a) => p2(a.delinqRate * 0.5),
    adv: (a) => ({ ...a, delinqRate: +(a.delinqRate * 2).toFixed(2) }),
    ben: (a) => ({ ...a, delinqRate: +(a.delinqRate * 0.5).toFixed(2) }),
  },
  {
    id: "loanSize",
    label: "Average loan size −20%",
    baseLabel: (a) => usd(a.avgLoanSize),
    advLabel: (a) => usd(a.avgLoanSize * 0.8),
    benLabel: (a) => usd(a.avgLoanSize * 1.25),
    adv: (a) => ({ ...a, avgLoanSize: +(a.avgLoanSize * 0.8).toFixed(0) }),
    ben: (a) => ({ ...a, avgLoanSize: +(a.avgLoanSize * 1.25).toFixed(0) }),
  },
];

export interface ShockRowResult {
  spec: ShockSpec;
  baseValue: number;
  advValue: number;
  benValue: number;
  advDelta: number;
  benDelta: number;
  advBps: number;
  benBps: number;
  advPct: number;
  benPct: number;
  advA: Assumptions;
  benA: Assumptions;
}

export interface ShockMatrix {
  base: ModelResult;
  rows: ShockRowResult[];
  combinedAdv: { a: Assumptions; res: ModelResult };
  combinedBen: { a: Assumptions; res: ModelResult };
}

export function computeShockMatrix(a: Assumptions): ShockMatrix {
  const base = runModel(a);
  const rows: ShockRowResult[] = SHOCKS.map((spec) => {
    const advA = spec.adv(a);
    const benA = spec.ben(a);
    const advValue = runModel(advA).value;
    const benValue = runModel(benA).value;
    const advDelta = advValue - base.value;
    const benDelta = benValue - base.value;
    return {
      spec,
      baseValue: base.value,
      advValue,
      benValue,
      advDelta,
      benDelta,
      advBps: a.upb > 0 ? (advDelta / a.upb) * 1e4 : 0,
      benBps: a.upb > 0 ? (benDelta / a.upb) * 1e4 : 0,
      advPct: base.value !== 0 ? (advDelta / Math.abs(base.value)) * 100 : 0,
      benPct: base.value !== 0 ? (benDelta / Math.abs(base.value)) * 100 : 0,
      advA,
      benA,
    };
  });

  const combinedAdvA = SHOCKS.reduce((acc, s) => s.adv(acc), { ...a });
  const combinedBenA = SHOCKS.reduce((acc, s) => s.ben(acc), { ...a });

  return {
    base,
    rows,
    combinedAdv: { a: combinedAdvA, res: runModel(combinedAdvA) },
    combinedBen: { a: combinedBenA, res: runModel(combinedBenA) },
  };
}

/* ------------------------------- heatmap ------------------------------- */

export interface HeatmapData {
  drs: number[];
  cprs: number[];
  cells: number[][]; // bps, [drIndex][cprIndex]
  min: number;
  max: number;
  baseDr: number;
  baseCpr: number;
}

export function computeHeatmap(a: Assumptions): HeatmapData {
  const drs = [7.5, 8.0, 8.5, 9.0, 9.5, 10.0, 10.5, 11.0, 11.5];
  const cprs = [6, 8, 10, 12, 14, 16, 18, 20];
  let min = Infinity;
  let max = -Infinity;
  const cells = drs.map((dr) =>
    cprs.map((cpr) => {
      const res = runModel({ ...a, discountRate: dr, cpr });
      const bps = res.valueBps;
      if (bps < min) min = bps;
      if (bps > max) max = bps;
      return bps;
    }),
  );
  return { drs, cprs, cells, min, max, baseDr: a.discountRate, baseCpr: a.cpr };
}

/* ------------------------------ formatting ----------------------------- */

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

export function fmtMoney(v: number): string {
  return `$${Math.round(v).toLocaleString("en-US")}`;
}

export function fmtCompact(v: number, digits = 2): string {
  const abs = Math.abs(v);
  const sign = v < 0 ? "−" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function fmtSignedCompact(v: number, digits = 2): string {
  const s = fmtCompact(Math.abs(v), digits).replace("−", "");
  return `${v < 0 ? "−" : "+"}${s}`;
}

export function fmtBps(v: number, digits = 1): string {
  return `${v.toFixed(digits)} bps`;
}

export function fmtSignedBps(v: number, digits = 1): string {
  return `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)} bps`;
}

export function fmtPct(v: number, digits = 1): string {
  return `${v.toFixed(digits)}%`;
}

export function fmtSignedPct(v: number, digits = 1): string {
  return `${v < 0 ? "−" : "+"}${Math.abs(v).toFixed(digits)}%`;
}

export function niceCeil(v: number): number {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const d = v / pow;
  const nice = d <= 1 ? 1 : d <= 2 ? 2 : d <= 2.5 ? 2.5 : d <= 5 ? 5 : 10;
  return nice * pow;
}

/* -------------------------------- export ------------------------------- */

export function buildCsv(a: Assumptions, res: ModelResult): string {
  const head = [
    "Month",
    "BegUPB",
    "Interest",
    "ScheduledPrincipal",
    "Prepayment",
    "Defaults",
    "EndUPB",
    "LoanCount",
    "ServicingFee",
    "AncillaryIncome",
    "EscrowFloat",
    "PIFloat",
    "BaseCost",
    "DelinquencyCost",
    "ForeclosureEvents",
    "ForeclosureCosts",
    "AdvanceLoss",
    "RecourseLoss",
    "NetCashFlow",
    "PresentValue",
    "CumulativePV",
  ].join(",");
  const body = res.rows
    .map((r) =>
      [
        r.m,
        r.begUpb.toFixed(2),
        r.interest.toFixed(2),
        r.scheduled.toFixed(2),
        r.prepay.toFixed(2),
        r.defaults.toFixed(2),
        r.endUpb.toFixed(2),
        r.loans.toFixed(1),
        r.fee.toFixed(2),
        r.ancillary.toFixed(2),
        r.floatEscrow.toFixed(2),
        r.floatPI.toFixed(2),
        r.baseCost.toFixed(2),
        r.delinqCost.toFixed(2),
        r.foreclosureEvents.toFixed(2),
        r.foreclosureCosts.toFixed(2),
        r.advanceLoss.toFixed(2),
        r.recourseLoss.toFixed(2),
        r.net.toFixed(2),
        r.pv.toFixed(2),
        r.cumPv.toFixed(2),
      ].join(","),
    )
    .join("\n");
  const meta = `# MSR Valuation Engine — monthly static pool cash flows\n# UPB,${a.upb}\n# DiscountRate,${a.discountRate}%\n# CPR,${a.cpr}%\n# CDR,${a.cdr}%\n`;
  return meta + head + "\n" + body + "\n";
}
