import type { Locale } from "@/types/tender";

/**
 * Approximate, static currency-to-USD rates. NOT live/real-time — nothing
 * here is fetched at request time; these are hand-set approximations,
 * refreshed occasionally, not a precise conversion. Good
 * enough for a consistent USD-only display and for "is this a big-ticket
 * tender" triage (lib/relevance.ts), not for anything that needs exact
 * figures — the UI should read as "approximately" even where it doesn't
 * say so literally.
 *
 * Refreshed 2026-12-01 by the monthly FX Routine: only the rows more than 5%
 * off moved:
 *
 *   MXN 18.49 -> 19.70   (6.5%: open.er-api.com 19.6917 / frankfurter (ECB)
 *                         2026-11-30 19.6989; Mexican amounts read about 6%
 *                         too high in dollars)
 *   COP 3289  -> 3493    (6.2%: open.er-api.com 3490.53 / Banco de la
 *                         República TRM 2026-12-01 3495.77, datos.gov.co)
 *
 * The rest stayed inside 5%: CLP 1033.1 (5.0% on the line, not over it:
 * 1031.27 market / 1034.97 dólar observado 2026-12-01, mindicador.cl),
 * ARS 1610 (4.2%, BCRA Comunicación A 3500 2026-11-30 / open.er-api.com
 * 1608.5), EUR 1.0894 (2.7%: 1.0890 / ECB 1.0894), GBP 1.3046 (1.5%),
 * PEN 3.478 (1.1%, single source), BRL 5.559 (0.9%: 5.558 / ECB 5.5593),
 * DOP 60.33, BOB 11.88 (market rate as agreed 2026-10-09), GYD 209.2,
 * GTQ 7.66; UF 41,446.78 and UTM 72,802 CLP (mindicador.cl 2026-12-01) /
 * 1033 give 40.12 and 70.48 dollars (4.1% and 3.9%).
 *
 * Refreshed 2026-11-13 (user: 刷新一下网站的汇率), on the 2026-10-15 rule —
 * every row more than 1.5% off moved:
 *
 *   BRL 5.41  -> 5.61    (3.6%: BCB PTAX 2026-11-12 venda 5.6143 /
 *                         frankfurter (ECB) 5.6169 / open.er-api.com 5.6102)
 *   COP 3200  -> 3289    (2.7%, single source: open.er-api.com 3288.65;
 *                         ECB carries no COP)
 *   ARS 1513  -> 1545    (2.1%: BCRA Comunicación A 3500 2026-11-12 1545.5 /
 *                         open.er-api.com 1544.4)
 *
 * The rest stayed inside 1%: MXN 18.655 (0.9%: 18.620 / ECB 18.691),
 * PEN 3.411 (0.9%), EUR 1.1075 (1.0%: 1.1068 / ECB 1.1081), GBP 1.325,
 * CLP 984.1 (983.70 market / 984.49 dólar observado 2026-11-12, sii.cl),
 * GYD 209.4, DOP 61.10, BOB 11.82 (0.9%), GTQ 7.67; UF 41,322.93 CLP
 * (2026-11-13) and UTM 72,440 CLP (November), both sii.cl since mindicador.cl
 * timed out, give 41.99 and 73.62 dollars (0.4%).
 *
 * Refreshed 2026-11-01 by the monthly FX Routine: BRL alone was more than
 * 5% off, and only it moved:
 *
 *   BRL 5.05  -> 5.41    (7.1%: Banco Central do Brasil PTAX 2026-10-30
 *                         venda 5.4212 / open.er-api.com 2026-11-01 5.396;
 *                         Brazilian amounts read about 7% too high in dollars)
 *
 * The rest stayed inside 2.5%: MXN 18.82 (1.8%), COP 3164 (1.1%), PEN 3.458,
 * EUR 1.1166, GBP 1.3388, CLP 986.2, GYD 209.5, ARS 1534 (BCRA Comunicación
 * A 3500, 2026-10-30; 1.4%), DOP 60.96, BOB 12.01 (2.5%, market rate as
 * agreed 2026-10-09), GTQ 7.64; UF ≈ 41,250 CLP and UTM 72,440 CLP for
 * November (sii.cl — mindicador.cl answered empty that day) give 41.83 and
 * 73.47 dollars.
 *
 * Refreshed 2026-10-15 (user: 调整一下现网的汇率，我感觉墨西哥偏差比较大),
 * against open.er-api.com and frankfurter (ECB), midpoint where both carry
 * the pair; CLP, UF and UTM against mindicador.cl (Banco Central de Chile).
 * Every row more than 1.5% off moved:
 *
 *   MXN 17.53 -> 18.49   (5.2% off: 18.464 / 18.523; Mexican amounts read
 *                         about 5% too high in dollars)
 *   CLP 953   -> 984     (3.2%: 981.8 market / 987.03 dólar observado)
 *   DOP 59.6  -> 61.3    (2.8%, single source)
 *   PEN 3.35  -> 3.44    (2.7%, single source; ECB carries no PEN)
 *   BRL 5.16  -> 5.05    (2.2%: 5.036 / 5.057)
 *   BOB 11.95 -> 11.72   (1.9%, single source, same market rate as before)
 *   EUR 1.138 -> 1.119   (1.7%: 1.1180 / 1.1208)
 *   UF  43.03 -> 41.83, UTM 75.26 -> 73.32 (41,162.73 and 72,151 CLP / 984)
 *
 * COP (0.5%), GBP, GYD and ARS (under 0.2%) stayed. The amounts shown on the
 * site follow at once; a tender's stored tier (大型/中型…) was set when it was
 * imported and is not recomputed by this change.
 *
 * Refreshed 2026-09-24 against two independent live sources on the same day
 * (open.er-api.com and frankfurter.app/ECB), taking the midpoint where both
 * carry the pair. Four rows moved, two deliberately did not:
 *
 *   MXN 16.9  -> 17.53   (was -3.6% off; the largest gap, and Mexico is the
 *                         biggest source, so it mattered most)
 *   COP 3140  -> 3200    (-2.0%; single-source, ECB carries no COP)
 *   EUR 1.16  -> 1.138   (+1.9%)
 *   GBP 1.354 -> 1.324   (+2.3%)
 *
 * PEN (0.9% off) and BRL (0.2%) were LEFT ALONE on this file's own precedent:
 * the 2026-09-11 note below kept every row inside ~1.3% rather than chase
 * noise. BRL earns a second reason — the two sources disagreed with each
 * other by 1.24%, six times the drift being corrected, so there is no
 * measurement here that justifies moving a number the platform owner quoted
 * by hand.
 *
 * Note the environment changed: this container CAN now reach an FX host, so
 * a future refresh no longer has to be quoted in by hand. CLP and the two
 * Chilean indexed units were added 2026-09-24 that way — measured here, not
 * quoted in — see their own note below.
 *
 * Re-verified 2026-09-11 (Wise/XE/Investing.com, cross-checked): PEN 3.3545,
 * MXN 16.94, COP 3,099 spot against a 7-day average of 3,140 — every existing
 * row within ~1.3% of real, so none were changed; EUR and GBP were added.
 *
 * Last refreshed 2026-09-05 against real current rates (Investing.com,
 * XE.com, Wise — cross-checked across sources, not a single quote): the
 * previous MXN/COP/PEN values had drifted meaningfully from real rates
 * (MXN off by ~16%, COP by ~25-34%, PEN by ~9%) — a real, user-reported
 * gap, not a guess. A monthly Claude Code Routine re-checks these against
 * live rates and updates+pushes this file when drift exceeds ~5% — see
 * the Routine named "Monthly FX rate refresh" (or ask this session's
 * owner to look it up via list_triggers if this comment outlives it).
 */
export const USD_RATES: Record<string, number> = {
  USD: 1,
  MXN: 1 / 19.7,
  COP: 1 / 3493,
  PEN: 1 / 3.44,
  // Added 2026-09-11: Peru's OECE data is genuinely multi-currency and a real
  // import turned up 7 EUR and 2 GBP tenders. Without a rate, convertToUsd()
  // returns null and the classifier reads a real amount as "no value
  // published" — the one outcome that table is meant to prevent. Quoted the
  // other way round from the rows above (these are worth MORE than a dollar),
  // hence no reciprocal.
  EUR: 1.119,
  GBP: 1.324,
  // Added 2026-09-18 for Brazil. PNCP quotes everything in reais, and without
  // a rate here convertToUsd() returns null — so a real R$ 7,494,680.99 road
  // contract would reach lib/relevance.ts as "no value published", the exact
  // outcome the EUR/GBP note above exists to prevent.
  //
  // Verified 2026-09-18 at 1 USD = 5.16 BRL, quoted by the user — this
  // sandbox reaches no FX host, so unlike the rows above it was not
  // cross-checked here against Wise/XE/Investing.com. It replaces a 5.4
  // placeholder that was ~4.5% off; the monthly FX Routine re-checks it like
  // every other row from here on. 5.05 from 2026-10-15; 5.41 from 2026-11-01
  // (BCB PTAX 5.4212 / open.er-api.com 5.396); 5.61 from 2026-11-13 (see the
  // header).
  BRL: 1 / 5.61,
  // Added 2026-09-24 for Chile, the last thing blocking that source: the
  // busca export carries a currency on 4,055 of 4,055 rows, 3,918 of them CLP,
  // and without a rate convertToUsd() returns null — so a real 690,000,000
  // peso contract reaches lib/relevance.ts as "no value published", the
  // outcome the EUR/GBP note above exists to prevent.
  //
  // Two independent LIVE sources, both read 2026-09-24:
  //   open.er-api.com                946.50   (market composite)
  //   mindicador.cl / Banco Central  959.39   ("dólar observado", the official
  //                                            figure, one business day behind
  //                                            by definition)
  // They disagree by 1.36%, so the midpoint 952.9 is stored as 953 and the
  // third digit is the last one this measurement can carry. It lands inside
  // the 900–1000 band the Chile round-2 report used for estimating and
  // explicitly refused to write into this file without a real measurement.
  CLP: 1 / 984,
  // Added 2026-09-27 for Guyana (eprocure.gov.gy, staged). Its notices quote
  // Guyana dollars — "EE$36,086,600" in a title is an engineer's estimate in
  // GYD — so without a rate a GY$6.14 billion water plant would read as "no
  // value published". open.er-api.com, read 2026-09-27: 209.09; the Bank of
  // Guyana has held the currency near 208–210 for years.
  GYD: 1 / 209,
  // Added 2026-09-27 for Argentina (staged). The BCRA's own reference rate
  // (Comunicación A 3500, api.bcra.gob.ar estadisticascambiarias), read
  // 2026-09-27: 1513. The peso moves several percent a month, which is inside
  // what a $1M floor can tell apart; refresh it when the gap grows. 1545
  // from 2026-11-13 (BCRA 1545.5, see the header).
  ARS: 1 / 1545,
  // Added 2026-10-04 for the Dominican Republic (DGCP). open.er-api.com,
  // read 2026-10-04: 59.59. The Banco Central has let the peso drift a few
  // percent a year, well inside what a $1M floor can tell apart.
  DOP: 1 / 61.3,
  // Added 2026-10-09 for Bolivia (SICOES paste, staged). open.er-api.com,
  // read 2026-10-09: 11.95. The Banco Central's old peg was 6.96; which of
  // the two Bolivian contracts are priced against is still to be confirmed,
  // and it decides whether a Bs 7–12M contract clears the $1M floor.
  BOB: 1 / 11.72,
  // Added 2026-10-16 for Guatemala (Guatecompras paste, staged). open.er-api.com,
  // read 2026-10-16: 7.64. The Banco de Guatemala has held the quetzal near
  // 7.6–7.8 for years. Guatecompras publishes no amounts today; this is for
  // an amount an admin enters or a document states.
  GTQ: 1 / 7.64,
  // The two Chilean INDEXED UNITS, not currencies — and both appear in the
  // Moneda column as if they were: CLF 47 rows, UF 37 (the same unit under its
  // ISO code and its Spanish name), UTM 6. Ninety real amounts that would
  // otherwise read as "no value published".
  //
  // Published in pesos by the Banco Central (mindicador.cl, read 2026-09-24):
  // UF = 41,008.1 CLP dated the same day, UTM = 71,721 CLP dated 2026-09-01.
  // Converted through the CLP rate above, so they inherit its 1.36% spread —
  // 41008.1/953 = 43.03 and 71721/953 = 75.26. Quoted the same way round as
  // EUR/GBP, since one of either is worth many dollars.
  //
  // THESE DRIFT FASTER THAN A CURRENCY, and for a different reason: UF is
  // re-published DAILY against Chilean inflation and UTM monthly, so they move
  // even on a day the peso does not. The monthly FX Routine re-checks them
  // like every other row, which is the right cadence for UTM and a month
  // behind for UF — acceptable while this table is explicitly a triage aid and
  // not an accounting figure, and worth knowing before anyone quotes one.
  //
  // A UTM RATE DOES NOT RESCUE THE 1,808 BAND ROWS. Those carry a phrase —
  // "Igual o superior a 5.000 UTM" — which is a floor, not an amount. The
  // mapper refuses to turn a range into a number, and a rate does not change
  // that; it would only dress the floor up as a value.
  CLF: 41.83,
  UF: 41.83,
  UTM: 73.32,
};

/** Returns null (not the raw value) when the currency isn't in the rate table, so callers can distinguish "genuinely converted" from "unknown currency, don't display a number that looks precise but isn't even the right unit." */
export function convertToUsd(value: number, currency: string | undefined): number | null {
  if (!currency) return null;
  const rate = USD_RATES[currency];
  return rate !== undefined ? value * rate : null;
}

/**
 * A short disclosure line for any USD amount that was actually converted
 * from a non-USD source currency using USD_RATES above — since that table
 * is a static approximation, not a live rate, a reader shouldn't mistake
 * the displayed USD figure for an officially-quoted amount. Returns null
 * for a tender whose source already quotes USD (currency === "USD") or an
 * unrecognized currency (nothing was actually converted to show a rate
 * for), so callers can skip rendering entirely in those cases.
 */
export function exchangeRateNote(currency: string | undefined, locale: Locale): string | null {
  if (!currency || currency === "USD") return null;
  const rate = USD_RATES[currency];
  if (!rate) return null;
  const perUsd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(1 / rate);
  const text = {
    zh: `按 1 USD ≈ ${perUsd} ${currency} 折算，为本平台采用的固定近似汇率，非官方或实时汇率，仅供参考。`,
    en: `Converted at 1 USD ≈ ${perUsd} ${currency}, a fixed approximate rate this platform uses — not an official or live rate, for reference only.`,
    es: `Convertido a 1 USD ≈ ${perUsd} ${currency}, una tasa aproximada fija que usa esta plataforma — no es una tasa oficial ni en tiempo real, solo de referencia.`,
  };
  return text[locale];
}
