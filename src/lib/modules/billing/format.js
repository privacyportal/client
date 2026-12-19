/**
 * Pure display helpers for the billing page.
 *
 * Rule for this file: it FORMATS server-computed numbers and never derives new
 * ones. The single exception is applyBps, which mirrors the server's rounding
 * exactly (see billingView.cryptoView) so a preview price and the price the
 * checkout rail quotes cannot differ by a cent.
 *
 * In particular there is no crypto amount math here. The service computes
 * `amount_base_units` in BigInt precisely because 10^18 for ETH/DAI overflows
 * Number.MAX_SAFE_INTEGER; baseUnits() below renders that string against
 * `decimals` with BigInt division and nothing else.
 */

const moneyCache = new Map();

/** Integer cents to a currency string. Whole amounts drop the ".00". */
export function money(cents, currency = 'USD') {
  if (cents == null) return null;
  const whole = cents % 100 === 0;
  const key = `${currency}:${whole}`;
  if (!moneyCache.has(key)) {
    moneyCache.set(
      key,
      new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        minimumFractionDigits: whole ? 0 : 2,
        maximumFractionDigits: 2
      })
    );
  }
  return moneyCache.get(key).format(cents / 100);
}

/**
 * Apply a discount in basis points. Same expression and same rounding as the
 * server uses when it quotes a discounted crypto rate.
 */
export function applyBps(cents, bps) {
  if (cents == null || bps == null) return cents ?? null;
  return Math.round((cents * (10_000 - bps)) / 10_000);
}

/** 2000 bps reads as "20% off". */
export function bpsPercent(bps) {
  if (bps == null) return null;
  return `${Number((bps / 100).toFixed(2))}%`;
}

/** What a yearly price works out to per month, for comparison only. */
export function perMonth(yearCents) {
  return yearCents == null ? null : Math.round(yearCents / 12);
}

const dayFmt = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});
const timeFmt = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit'
});
const relFmt = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function day(ms) {
  return ms == null ? null : dayFmt.format(new Date(ms));
}

export function dayTime(ms) {
  return ms == null ? null : timeFmt.format(new Date(ms));
}

/** "in 6 days", "in 3 hours", "12 minutes ago". */
export function fromNow(ms, now = Date.now()) {
  if (ms == null) return null;
  const diff = ms - now;
  const units = [
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000]
  ];
  for (const [unit, size] of units) {
    if (Math.abs(diff) >= size) return relFmt.format(Math.round(diff / size), unit);
  }
  return relFmt.format(Math.round(diff / 1000), 'second');
}

/**
 * Render `amount_base_units` (a stringified BigInt) against `decimals`.
 *
 * BigInt throughout, no division into a Number at any point. The two values
 * always travel together in the API payload and are only meaningful together.
 */
export function baseUnits(amount, decimals) {
  if (amount == null || decimals == null) return null;
  try {
    const units = BigInt(amount);
    const scale = 10n ** BigInt(decimals);
    const whole = units / scale;
    const frac = (units % scale).toString().padStart(Number(decimals), '0').replace(/0+$/, '');
    return frac ? `${whole}.${frac}` : `${whole}`;
  } catch {
    return null;
  }
}

const numFmt = new Intl.NumberFormat();

/**
 * One cell of the plan grid. `format` comes from feature_meta and is either
 * 'capacity' (numeric, where `true` means no cap) or 'boolean'.
 */
export function gridCell(value, format) {
  if (value === undefined || value === null) return { text: 'Not included', on: false };
  if (value === true) return { text: format === 'capacity' ? 'Unlimited' : 'Included', on: true };
  if (value === false) return { text: 'Not included', on: false };
  if (typeof value === 'number') return { text: numFmt.format(value), on: value > 0 };
  return { text: String(value), on: true };
}

/**
 * Value lookup routed by the key's kind, per the feature_meta contract. A
 * 'common' key is in every plan by definition and has no per-plan value, so it
 * reads as included everywhere: it never differs between plans or previews,
 * and never shows as an upgrade.
 */
export function gridValue(plan, key, kind) {
  if (kind === 'common') return true;
  return kind === 'feature' ? plan?.features?.[key] : plan?.resources?.[key];
}

export function count(n) {
  return n == null ? null : numFmt.format(n);
}

/** Bar fill for a usage meter. `limit` of 0 or a non-number means no bar. */
export function meterPercent(used, limit) {
  if (typeof limit !== 'number' || limit <= 0) return null;
  return Math.min(100, Math.round((used / limit) * 100));
}

/**
 * How long a discount runs, in billing periods.
 *
 * The provider owns this clock and decrements it, so there is no end DATE to
 * show for the 'periods' kind. Saying "for 3 more months" when the provider
 * counts invoices would be a guess, so the wording counts what is counted.
 */
export function discountDuration(duration, interval) {
  if (!duration) return null;
  const unit = interval === 'year' ? 'year' : 'month';
  if (duration.kind === 'forever') return 'for as long as you stay subscribed';
  if (duration.kind === 'once') return 'on your next invoice';
  if (duration.kind === 'periods') {
    const n = duration.periods ?? 0;
    return `for ${n} ${unit}${n === 1 ? '' : 's'}`;
  }
  return null;
}

const STATUS = {
  active: 'Active',
  trialing: 'Trial',
  past_due: 'Payment failed',
  pending: 'Waiting for payment',
  incomplete: 'Payment not finished',
  canceled: 'Canceled',
  expired: 'Expired'
};

export function statusLabel(status) {
  return STATUS[status] ?? status;
}
