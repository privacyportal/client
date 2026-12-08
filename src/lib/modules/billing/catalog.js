/**
 * Plan grid rules, shared by the landing page comparison table and the in-app
 * plan picker.
 *
 * Pure: no account state, no store, no fetch. Both surfaces are handed the same
 * card shape, because catalogView builds the signed-in cards from the public
 * ones and appends `action` and `discount_bps`. Keeping the phase and ordering
 * rules here means the two grids can only disagree about which plans exist by
 * bypassing this file.
 *
 * The signed-in payload has two fields the public catalog does not, and both
 * are read defensively below:
 *   action         what this plan is relative to the account's current one
 *   discount_bps   a per-user grant applied to the list price
 */

import { gridCell, gridValue } from './format.js';

/**
 * Which phase the product is in.
 *
 * `beta.enrollable` is `betaConfig != null && !paid_plans_open`, so it is true
 * for exactly the window where beta can be joined and false forever after
 * sunset. `sunset_at` is null while the GA date is undecided, which is the
 * "pure beta" case: nothing paid is purchasable and there is no date to
 * advertise, so a grid of unavailable plans is noise.
 */
export function phase(catalog) {
  const betaOpen = Boolean(catalog?.beta?.enrollable);
  return { betaOpen, pureBeta: betaOpen && catalog.beta.sunset_at == null };
}

/**
 * Beta and trial are not plans the UI shows. They are PREVIEWS of another plan
 * (the service's own word; subscribing supersedes either one), and each sits
 * on its target plan's card:
 *   beta   catalog.beta.sunset_plan
 *   trial  the trial card's intended_plan
 * Both targets come from config and are checked at boot.
 *
 * A preview is live when it can be started or the account is on it. Starting
 * takes `available` (the pre-GA gate) and `action` (one per account; absent on
 * the public catalog, which offers it and lets signup enforce the rule). The
 * paid gate makes the two mutually exclusive, since beta needs paid plans
 * closed and trial needs them open, so a card carries at most one live preview.
 * If config ever points both at one card, the one the account is on wins.
 *
 * Returns { [targetPlan]: preview }.
 */
export function previews(catalog) {
  const byTarget = {};
  for (const card of catalog?.plans ?? []) {
    if (card.kind !== 'beta' && card.kind !== 'trial') continue;
    const target = card.kind === 'beta' ? catalog.beta?.sunset_plan : card.intended_plan;
    const current = card.action === 'current';
    const offered = card.available !== false && (card.action ?? 'available') === 'available';
    if (!target || !(current || offered)) continue;
    if (byTarget[target] && !current) continue;
    byTarget[target] = {
      kind: card.kind,
      card,
      current,
      offered,
      days: card.trial_days ?? null,
      ends_at: card.kind === 'beta' ? (catalog.beta?.sunset_at ?? null) : null
    };
  }
  return byTarget;
}

function isVisible(card, pureBeta, previewFor) {
  // Shown on their target plan's card instead, including when the account is
  // on one.
  if (card.kind === 'beta' || card.kind === 'trial') return false;

  // Never hide what the account is on, or what it is moving to. Absent on the
  // public catalog, where this simply never matches.
  if (card.action === 'current' || card.action === 'scheduled') return true;

  // A plan carrying a live preview stays, even during pure beta when the other
  // paid plans are hidden: it is where "Join the beta" lives.
  if (previewFor[card.plan]) return true;

  if (card.kind === 'paid') return !pureBeta;
  return true; // the free default plan, always
}

/** Everything a grid needs to decide what it draws, in one pass. */
export function planGrid(catalog) {
  const { betaOpen, pureBeta } = phase(catalog);
  const previewFor = previews(catalog);

  // Basic first, then config order.
  const cards = (catalog?.plans ?? [])
    .filter((card) => isVisible(card, pureBeta, previewFor))
    .sort((a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default)) || (a.order ?? 0) - (b.order ?? 0));

  return {
    betaOpen,
    pureBeta,
    previewFor,
    cards,
    // The card that lists `common_features`; every other card points back at
    // it. The default plan when there is one, otherwise the first card shown.
    base: cards.find((c) => c.is_default) ?? cards[0] ?? null,
    common: catalog?.common_features ?? []
  };
}

/**
 * The preview's cell for one row, or null when it matches the plan's own.
 * Compared as rendered text, so `false` and a missing key both read as
 * "Not included" and never show as a difference.
 */
export function previewCell(preview, card, row) {
  if (!preview) return null;
  const mine = gridCell(gridValue(preview.card, row.key, row.kind), row.format);
  const plan = gridCell(gridValue(card, row.key, row.kind), row.format);
  return mine.text === plan.text ? null : mine;
}

/**
 * Which plan the picker opens on. A paying customer sees their own plan. Anyone
 * else is choosing, and Free has nothing to act on, so they open on the plan
 * worth buying: the one their beta or trial previews, else the next paid tier.
 */
export function defaultSelection(grid, mine, isPaying) {
  const shown = (plan) => plan != null && grid.cards.some((c) => c.plan === plan);
  if (isPaying && shown(mine)) return mine;
  const previewTarget = Object.keys(grid.previewFor).find(shown);
  if (previewTarget) return previewTarget;
  const nextUp = grid.cards.find((c) => c.kind === 'paid' && c.action === 'upgrade');
  return nextUp?.plan ?? (shown(mine) ? mine : (grid.cards[0]?.plan ?? null));
}

/**
 * A direct link's choice (?plan=pro&interval=year), checked
 * against what this account can actually see. Returns { plan, interval }, with
 * null for anything dropped.
 *
 * Every value is untrusted: it comes from a URL anyone can write. Each one is
 * kept only when it names something real here, and otherwise dropped on its
 * own, so an old, mistyped or hostile link opens the page as usual instead of
 * failing. The values are compared, never used as keys, sent anywhere or shown.
 * A link only preselects: starting a trial or paying always takes a click.
 *
 *   plan      a plan shown in the picker; beta and trial are not plans
 *   interval  'month' or 'year', when the plan (or, with no plan, any paid
 *             plan) is sold on it
 *
 * No ?preview=: the picker already opens on the plan an offered trial or beta
 * is for, with its button first. Links that still carry one work as before.
 */
export function linkSelection(catalog, wanted = {}) {
  const grid = planGrid(catalog);
  const asText = (v) => (typeof v === 'string' ? v : null);
  const plan = asText(wanted?.plan);
  const interval = asText(wanted?.interval);
  const card = grid.cards.find((c) => c.plan === plan) ?? null;

  const sold = (c) => (c.intervals ?? []).includes(interval);
  const okInterval =
    (interval === 'month' || interval === 'year') &&
    (card ? sold(card) : grid.cards.some((c) => c.kind === 'paid' && sold(c)));

  return { plan: card?.plan ?? null, interval: okInterval ? interval : null };
}

/** Unlimited beats any amount, any amount beats none. Zero counts as none. */
const rank = (v) => (v === true ? Infinity : typeof v === 'number' && v > 0 ? v : -Infinity);

/**
 * What changes moving from plan `from` to plan `to`, row by row, compared as
 * rendered text so `false` and a missing key are the same thing. Unchanged rows
 * are dropped.
 *   gained   not included -> included
 *   lost     included -> not included
 *   changed  included on both, different amount; `up` when it grows
 */
export function planChanges(from, to, rows) {
  const out = [];
  for (const row of rows) {
    const a = gridValue(from, row.key, row.kind);
    const b = gridValue(to, row.key, row.kind);
    const was = gridCell(a, row.format);
    const now = gridCell(b, row.format);
    if (was.text === now.text) continue;
    const type = was.on && now.on ? 'changed' : now.on ? 'gained' : 'lost';
    out.push({ row, was, now, type, up: type === 'gained' || (type === 'changed' && rank(b) > rank(a)) });
  }
  return out;
}

/**
 * The one price to show for a billing interval. Always a monthly amount, so the
 * two intervals compare at a glance; yearly adds what is actually billed and
 * the saving against paying monthly. Null when the plan is not sold on that
 * interval. All amounts are integer cents.
 */
export function headlinePrice(card, interval) {
  const m = priceFor(card, 'month');
  if (interval !== 'year') {
    return m ? { monthly: m.net, list: m.bps ? m.list : null, billed: null, save: null } : null;
  }
  const y = priceFor(card, 'year');
  if (!y) return null;
  const save = m?.net > 0 ? Math.round((1 - y.net / (12 * m.net)) * 100) : null;
  return {
    monthly: Math.round(y.net / 12),
    list: y.bps ? Math.round(y.list / 12) : null,
    billed: y.net,
    save: save > 0 ? save : null
  };
}

/**
 * The lowest price a plan can be had for, as a monthly amount, for places that
 * show one number with no billing toggle beside it (the beta's plan, while the
 * beta runs). `from` is set when a dearer option exists, so the copy says
 * "from"; `billedYearly` when yearly is the only option, so a monthly figure
 * never hides an annual charge. Null when no price is set.
 */
export function fromPrice(card) {
  const m = headlinePrice(card, 'month');
  const y = headlinePrice(card, 'year');
  if (!m && !y) return null;
  if (!y) return { monthly: m.monthly, from: false, billedYearly: false };
  if (!m) return { monthly: y.monthly, from: false, billedYearly: true };
  return y.monthly < m.monthly
    ? { monthly: y.monthly, from: true, billedYearly: false }
    : { monthly: m.monthly, from: false, billedYearly: false };
}

/** Feature rows in config order, skipping keys config left deliberately unnamed. */
export function gridRows(catalog) {
  return (catalog?.row_order ?? [])
    .filter((key) => catalog?.feature_meta?.[key])
    .map((key) => ({ key, ...catalog.feature_meta[key] }));
}

/**
 * Feature rows split under their headings: [{ label, rows }], groups in config
 * order. Rows in no group come last with `label: null`, so a product with no
 * `feature_groups` renders one unlabelled group, exactly as before. Common
 * features are rows like any other (kind 'common'), ordered by feature_names.
 */
export function groupedRows(catalog) {
  const rows = gridRows(catalog);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const groups = (catalog?.feature_groups ?? [])
    .map((g) => ({ label: g.label, rows: g.keys.map((k) => byKey.get(k)).filter(Boolean) }))
    .filter((g) => g.rows.length);
  const placed = new Set(groups.flatMap((g) => g.rows.map((r) => r.key)));
  const rest = rows.filter((r) => !placed.has(r.key));
  return rest.length ? [...groups, { label: null, rows: rest }] : groups;
}

/**
 * List price and net price for one interval, or null where config declares no
 * price. `discount_bps` is absent publicly, so the public grid quotes list.
 */
export function priceFor(card, interval) {
  const list = card?.price_cents?.[interval] ?? null;
  if (list == null) return null;
  const bps = card.discount_bps?.[interval] ?? null;
  return { list, bps, net: bps ? Math.round((list * (10_000 - bps)) / 10_000) : list };
}