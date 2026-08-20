# MSR Valuation Engine

A **mortgage servicing rights (MSR) valuation engine** — a monthly static-pool discounted cash flow model with a full input-assumption shock battery, built on the methodology published in the Wilary Winn white paper, [*Mortgage Servicing Rights Valuation — Input Assumption & Shocks*](https://wilwinn.com/resources/mortgage-servicing-rights-valuation-input-assumption-shocks-white-paper/) (April 2026).

Every assumption is live-editable, and every shock recalculates the entire portfolio in real time.

---

## What it does

- **Static-pool DCF engine** — projects monthly net servicing cash flows over the life of a $500M pool and discounts them to fair value (in $ and bps of UPB), plus weighted average life, year-1 net income, and income multiple.
- **21 editable assumptions** across five groups: Pool, Prepayment & Credit, Servicing Economics, Float & Earnings, and Discount.
- **Six investor presets** modeled on the white paper's sample loans:
  | Preset | Fee | CPR | Discount |
  |---|---|---|---|
  | Fannie Mae 30-yr Fixed (escrow) | 25 bps | 11.079% | 9.50% |
  | Freddie Mac 30-yr Fixed (escrow) | 25 bps | 11.079% | 9.50% |
  | Fannie Mae ARM | 37.5 bps | 23.289% | 11.50% |
  | Fannie Mae 30-yr (non-escrow) | 25 bps | 11.079% | 9.50% |
  | Ginnie Mae FHA 30-yr | 44 bps | 19.221% | 12.25% |
  | Ginnie Mae VA 30-yr | 44 bps | 15.654% | 12.25% |
- **Shock battery** — each input shocked in isolation, adverse or beneficial, mirroring the paper's exact magnitudes:
  - Loan size −20% · Ancillary income −20% · Servicing cost +20%
  - Foreclosure rate 2× · Foreclosure cost +20% · Delinquency rate 2×
  - Escrow payment −20% · SOFR curve flat 2.00%
  - Discount rate +20% (9.50% → 11.40%)
  - Prepayment speed +20% · Mortgage rates −50 bps (MIAC speed 11.079% → 19.111%)
- **Scenario loading** — click any shocked scenario (or the combined all-adverse / all-beneficial stacks) to load it straight into the engine.
- **Sensitivity tornado** — ranks all assumptions by impact on fair value in bps of UPB.
- **Fair-value surface** — discount rate × prepayment speed heatmap (72 full valuations per render).
- **Charts** — projected net cash flow (stacked gross vs. costs), pool run-off (UPB with prepayment/default bars), and discounted value build-up, all with hover crosshair tooltips.
- **CSV export** — the complete monthly cash-flow tape.

## Engine mechanics

Each month, for each surviving loan cohort:

1. **Survival** — CPR → SMM = 1 − (1 − CPR)<sup>1/12</sup>; CDR → MDR likewise. The pool sheds scheduled principal, then voluntary prepayments off survivors, then defaults.
2. **Fee** — servicing fee accrues on beginning UPB.
3. **Per-loan economics** — ancillary income and base cost run in $/loan/year, so loan-size shocks move value through unit count.
4. **Credit** — one-time foreclosure loss per event, advance-interest loss on defaulted UPB (scheduled/scheduled GNMA), recourse severity share, and incremental cost on delinquent loans.
5. **Float** — escrow T&I balances plus P&I remittance lag (2 days actual/actual, 17 days scheduled/actual) earn the SOFR-based float rate, net of any rate paid to mortgagors.
6. **Discount** — net monthly cash flow discounted at rate/12 (5y/10y Treasury build-up plus risk spread).

## Getting started

```bash
npm install
npm run dev        # local dev server
npm run build      # production build
npm run typecheck  # TypeScript check
```

## Tech stack

- **React 18 + TypeScript** — UI and engine
- **Vite 6** — build tooling
- **Tailwind CSS 4** — design system
- **Framer Motion** — count-up tickers, spring-animated charts, scroll reveals
- **Hand-rolled SVG charts** — no chart library; crosshair tooltips, tornado, heatmap, and build-up curve are bespoke

## Project structure

```
src/
├── App.tsx                        # layout, KPI readouts, sections
├── lib/
│   └── model.ts                   # DCF engine, presets, shocks, heatmap, CSV
├── components/
│   ├── AssumptionsPanel.tsx       # editable assumption groups
│   ├── Charts.tsx                 # cash flow, run-off, build-up charts
│   ├── ShockViz.tsx               # shock table, tornado, heatmap, stacks
│   └── ui.tsx                     # ticker, reveals, section heads
```

## Disclaimer

Illustrative analytics for education and scenario exploration. Not a fair-value opinion under ASC 860 / ASC 350-50, and not investment, accounting, or audit advice.

## License

[MIT](LICENSE)
