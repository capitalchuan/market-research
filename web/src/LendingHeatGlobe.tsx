import { NBFC_STATS } from "./data/nbfcCountryStats";

/** 按国家汇总放贷 USD(bn) */
export function aggregateLendingUsdBn(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of NBFC_STATS.rows) {
    const bn = r.loan_book_usd_bn;
    if (bn == null || !(bn > 0)) continue;
    out[r.country_code] = (out[r.country_code] ?? 0) + bn;
  }
  return out;
}
