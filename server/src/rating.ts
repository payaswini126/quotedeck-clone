import { PLANS, type Line, type Plan } from './catalog.js';

export interface Member { rel: 'self' | 'spouse' | 'child'; age: number; tobacco: boolean }
export interface Household { zip: string; members: Member[]; income: number; lifeAmount?: number }

/** CMS federal default standard age curve for individual-market premiums (45 CFR 147.102), age 21 = 1.000. */
const AGE_CURVE: Record<number, number> = {
  14: 0.765, 15: 0.833, 16: 0.859, 17: 0.885, 18: 0.913, 19: 0.941, 20: 0.970, 21: 1.0, 22: 1.0, 23: 1.0, 24: 1.0, 25: 1.004, 26: 1.024, 27: 1.048, 28: 1.087, 29: 1.119,
  30: 1.135, 31: 1.159, 32: 1.183, 33: 1.198, 34: 1.214, 35: 1.222, 36: 1.230, 37: 1.238, 38: 1.246, 39: 1.262, 40: 1.278, 41: 1.302, 42: 1.325, 43: 1.357, 44: 1.397,
  45: 1.444, 46: 1.500, 47: 1.563, 48: 1.635, 49: 1.706, 50: 1.786, 51: 1.865, 52: 1.952, 53: 2.040, 54: 2.135, 55: 2.230, 56: 2.333, 57: 2.437, 58: 2.548, 59: 2.603,
  60: 2.714, 61: 2.810, 62: 2.873, 63: 2.952, 64: 3.0,
};
export const ageFactor = (age: number) => AGE_CURVE[Math.max(14, Math.min(64, Math.round(age)))];
/** SYNTHETIC rating-area factor from the first ZIP digit. */
const AREA = [1.12, 1.1, 1.0, 0.95, 0.92, 0.97, 0.98, 0.93, 1.0, 1.15];
export const areaFactor = (zip: string) => AREA[Number(zip[0]) || 0] ?? 1;

/** 2025 HHS poverty guidelines (48 contiguous states), which set 2026 marketplace subsidies. */
export const fpl = (size: number) => 15650 + 5500 * (Math.max(1, size) - 1);
/** 2026 applicable percentage table (IRS Rev. Proc. 2025-25): share of income expected for the benchmark plan. */
const BANDS: [number, number, number, number][] = [[0, 133, 2.10, 2.10], [133, 150, 3.14, 4.19], [150, 200, 4.19, 6.60], [200, 250, 6.60, 8.44], [250, 300, 8.44, 9.96], [300, 400, 9.96, 9.96]];
export function applicablePct(fplPct: number): number | null {
  if (fplPct < 100 || fplPct > 400) return null;
  for (const [lo, hi, a, b] of BANDS) if (fplPct < hi || hi === 400) return a + ((Math.min(fplPct, hi) - lo) / (hi - lo)) * (b - a);
  return null;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Medical premium for a household: age curve x tobacco (1.2 for adults) x area; at most the 3 oldest under-21 children are charged (ACA rule). */
export function medicalPremium(plan: Plan, h: Household) {
  const under65 = h.members.filter((m) => m.age < 65);
  const kids = under65.filter((m) => m.age < 21).sort((a, b) => b.age - a.age);
  const charged = [...under65.filter((m) => m.age >= 21), ...kids.slice(0, 3)];
  const total = charged.reduce((s, m) => s + plan.base * ageFactor(m.age) * (m.tobacco && m.age >= 21 ? 1.2 : 1), 0) * areaFactor(h.zip);
  return { premium: r2(total), covered: under65.length, charged: charged.length };
}

export function subsidy(h: Household) {
  const size = h.members.length;
  const pct = (h.income / fpl(size)) * 100;
  const ap = applicablePct(pct);
  const silver = PLANS.filter((p) => p.line === 'medical' && p.metal === 'Silver').map((p) => medicalPremium(p, h).premium).sort((a, b) => a - b);
  const benchmark = silver[1] ?? silver[0] ?? 0; // second-lowest-cost silver plan
  const expected = ap === null ? null : (h.income * ap) / 100 / 12;
  const credit = expected === null || !h.members.some((m) => m.age < 65) ? 0 : Math.max(0, benchmark - expected);
  return { fplPct: Math.round(pct), applicablePct: ap === null ? null : r2(ap), benchmark: r2(benchmark), expectedMonthly: expected === null ? null : r2(expected), credit: r2(credit) };
}

export interface Priced { plan: Plan; gross: number; credit: number; net: number; note: string }

/** Price every plan in the chosen lines for a household. */
export function priceAll(h: Household, lines: Line[]): { plans: Priced[]; subsidy: ReturnType<typeof subsidy> } {
  const sub = subsidy(h); const out: Priced[] = [];
  const seniors = h.members.filter((m) => m.age >= 65); const adults = h.members.filter((m) => m.age >= 18); const kids = h.members.filter((m) => m.age < 18);
  for (const plan of PLANS) {
    if (!lines.includes(plan.line)) continue;
    if (plan.line === 'medical') {
      const m = medicalPremium(plan, h); if (!m.covered) continue;
      const credit = Math.min(sub.credit, m.premium);
      out.push({ plan, gross: m.premium, credit: r2(credit), net: r2(m.premium - credit), note: `${m.charged} of ${m.covered} members rated${credit ? ' · premium tax credit applied' : ''}` });
    } else if (plan.line === 'medicare') {
      if (!seniors.length) continue;
      const gross = seniors.reduce((s, m) => s + plan.base * (1 + Math.max(0, m.age - 65) * 0.03) * (m.tobacco ? 1.1 : 1), 0) * areaFactor(h.zip);
      out.push({ plan, gross: r2(gross), credit: 0, net: r2(gross), note: `${seniors.length} on Medicare` });
    } else if (plan.line === 'dental' || plan.line === 'vision') {
      const gross = (adults.length + kids.length * 0.6) * plan.base;
      out.push({ plan, gross: r2(gross), credit: 0, net: r2(gross), note: `${h.members.length} members` });
    } else if (plan.line === 'life') {
      const self = h.members.find((m) => m.rel === 'self'); if (!self || self.age > 70) continue;
      const amount = h.lifeAmount ?? 250000;
      const gross = (amount / 1000) * plan.base * Math.pow(1.085, self.age - 35) * (self.tobacco ? 2.4 : 1);
      out.push({ plan, gross: r2(gross), credit: 0, net: r2(gross), note: `$${amount.toLocaleString('en-US')} cover for the primary applicant` });
    }
  }
  return { plans: out.sort((a, b) => a.plan.line.localeCompare(b.plan.line) || a.net - b.net), subsidy: sub };
}
