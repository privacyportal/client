<script>
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Select from '$lib/components/common/Select.svelte';
  import Button from '$lib/components/common/Button.svelte';
  import Radio from '$lib/components/common/Radio.svelte';
  import Section from '$lib/components/common/Section.svelte';
  import AnnouncementIcon from '$lib/components/materialIcons/AnnouncementIcon.svelte';
  import PlanValue from './PlanValue.svelte';
  import { run } from '$lib/stores/billing.js';
  import { changePlan, subscribe, startTrial, startBeta, cancelPlan, buyCrypto } from '$lib/modules/requests';
  import { money, day, gridCell, gridValue } from '$lib/modules/billing/format.js';
  import {
    planGrid,
    gridRows,
    groupedRows,
    headlinePrice,
    fromPrice,
    previewCell,
    planChanges,
    defaultSelection
  } from '$lib/modules/billing/catalog';
  import { slugify } from '$lib/modules/utils';
  import OfferBanner from './OfferBanner.svelte';


  export let billing;
  export let interval = 'month';
  /** Reloads the billing data, which the page owns. Called after every action. */
  export let fetchBilling;

  const BILLING_OPTIONS = [{ label: 'Monthly Billing', value: 'month' }, { label: 'Yearly Billing', value: 'year' }];

  /**
   * Prepaid (crypto) is the third way to pay, beside Monthly and Yearly, and is
   * offered wherever the product takes crypto, so it is always in view. Someone
   * already on prepaid time opens on it, since adding months is all they can buy.
   */
  $: billingOptions = billing.crypto
    ? [...BILLING_OPTIONS, { label: 'Prepaid (Crypto)', value: 'prepaid' }]
    : BILLING_OPTIONS;
  if (billing.current?.type === 'prepaid' && billing.crypto) interval = 'prepaid';
  $: if (interval === 'prepaid' && !billing.crypto) interval = 'month';

  /** Months and coin for a prepaid purchase. Values are what the request takes. */
  let months = billing.crypto?.min_months ?? 1;
  let coin = billing.crypto?.accepted?.[0] ? `${billing.crypto.accepted[0].currency}:${billing.crypto.accepted[0].chain}` : '';
  $: monthOptions = billing.crypto
    ? Array.from({ length: billing.crypto.max_months - billing.crypto.min_months + 1 }, (_, i) => {
        const m = billing.crypto.min_months + i;
        return { text: monthsText(m), value: m };
      })
    : [];
  $: coinOptions = (billing.crypto?.accepted ?? []).map((a) => ({
    text: `${a.currency} on ${a.chain[0].toUpperCase()}${a.chain.slice(1)}`,
    value: `${a.currency}:${a.chain}`
  }));

  $: product = billing.product;
  $: current = billing.current;

  /** Plan changes on a live subscription go through the provider. Everything
   *  else (no entitlement, a trial, a prepaid pack) starts a new one. */
  $: hasSubscription = current?.type === 'subscription' && Boolean(current.entitlement_id);

  /**
   * What is already set to happen at period end: a cancel, which lands on the
   * default plan, or a move to a lower plan. A new plan change or cancel
   * replaces it, so their buttons say so. `plan` is where it lands.
   */
  $: upcoming = upcomingChange(current);

  function upcomingChange(current) {
    const s = current?.scheduled_change;
    const cancel = Boolean(current?.cancel_at_end || s?.type === 'cancel');
    if (!cancel && s?.type !== 'downgrade') return null;
    const to = billing.plans.find((p) => p.plan === s?.to_plan)?.display_name ?? s?.to_plan;
    return {
      plan: cancel ? billing.default_plan : s.to_plan,
      at: s?.effective_at ?? current.period_end,
      replaces: cancel ? 'Resumes your subscription' : `Replaces your move to ${to}`
    };
  }

  /** On a beta or trial right now. Leaving one is immediate, not end of period. */
  $: onPreview = current?.type === 'beta' || current?.type === 'trial' ? current.type : null;

  /** Paying customers open on their own plan; everyone else on the one worth buying. */
  $: isPaying = current?.type === 'subscription' || current?.type === 'prepaid';
  $: mine = billing.effective_plan?.plan ?? null;

  $: grid = planGrid(billing);
  /**
   * The plan the account is on, for comparing. A beta or trial is an option of
   * its plan, not a plan of its own, so while on one this is the plan it
   * previews, shown with the preview's values.
   */
  $: home = Object.keys(grid.previewFor).find((k) => grid.previewFor[k].current) ?? mine;
  $: rows = gridRows(billing);
  $: groups = groupedRows(billing);

  /** The plan to open on, from a direct link, already checked by linkSelection.
   *  Anything this account cannot see falls through to the usual default below. */
  export let initialPlan = null;

  let selected = initialPlan;
  // Open on the right plan, and recover if a reload took the selected one away.
  $: if (!grid.cards.some((c) => c.plan === selected)) {
    selected = defaultSelection(grid, mine, isPaying);
  }
  $: card = grid.cards.find((c) => c.plan === selected) ?? null;
  /** Monthly or yearly only means something for a paid plan. */
  $: showInterval = !grid.pureBeta && card?.kind === 'paid';

  /**
   * On a beta or trial, looking at the plan it previews: when the two differ,
   * the preview is the current column and the full plan the new one, so
   * subscribing shows what changes. That column is the preview's own card,
   * titled with the plan's name and a "(trial)" or "(beta)" tag.
   */
  $: previewDiffers = Boolean(preview?.current) && rows.some((row) => previewCell(preview, card, row));

  /**
   * The left column: the plan the account is on now, Free for most. Picking any
   * other plan puts the two side by side, and colour marks only what would
   * change.
   */
  $: baseline = previewDiffers ? preview.card : (billing.plans.find((p) => p.plan === home) ?? null);
  $: compare = Boolean(card && baseline && card.plan !== baseline.plan);
  $: changeFor = compare ? new Map(planChanges(baseline, card, rows).map((c) => [c.row.key, c])) : new Map();
  $: cols = compare ? '1fr 1fr' : '1fr';
  $: columns = compare ? [baseline, card] : card ? [card] : [];


  $: preview = card ? grid.previewFor[card.plan] : null;
  $: text = preview ? previewText(preview) : null;

  /**
   * The beta or trial each column shows its values under: the new plan's when
   * one is on offer or the account is on it, the current plan's only when the
   * account is on it. Beta and trial never run at once, so at most one column.
   * None when the preview is a column of its own: its values are that column.
   */
  $: shown = columns.map((c, col) => {
    const p = grid.previewFor[c.plan];
    if (!p || previewDiffers) return null;
    return p.current || col === columns.length - 1 ? p : null;
  });
  $: shownKind = shown.find(Boolean)?.kind ?? null;
  $: differs = shown.some((p, col) => p && rows.some((row) => previewCell(p, columns[col], row)));

  /**
   * Looking at one plan alone, each feature it lacks or caps lower gets a button
   * to the first plan, in the dropdown's order, that does better on that row:
   * "Available on Pro Plan", or "50 on Pro Plan" for a limit. The button opens
   * that plan beside this one. Measured against the beta or trial values shown,
   * so nothing is offered that the preview already gives. { [key]: {plan, text} }
   */
  $: upgradeFor = compare || !card ? new Map() : new Map(
    rows.flatMap((row) => {
      const from = shown[0] && previewCell(shown[0], card, row) ? shown[0].card : card;
      for (const c of grid.cards) {
        if (c.plan === card.plan) continue;
        const ch = planChanges(from, c, [row])[0];
        if (!ch?.up) continue;
        const where = `${c.display_name} Plan`;
        const text = row.format === 'capacity' ? `${ch.now.text} on ${where}` : `Available on ${where}`;
        return [[row.key, { plan: c.plan, text }]];
      }
      return [];
    })
  );

  /** Prepaid only applies while its option is selected and in view. */
  $: prepaid = showInterval && interval === 'prepaid';
  $: act = card
    ? prepaid
      ? prepayAction(card, current, months, coin, billing.pending)
      : action(card, current, hasSubscription, onPreview, home, upcoming)
    : null;
  /** Whether the plan can be bought on the chosen interval. The server picks the
   *  provider, and `intervals` lists only what that provider sells. */
  $: sold = Boolean(card?.intervals?.includes(interval));
  /** What this picker has in flight, 'plan' or 'preview'. Either one locks the
   *  dropdown and both buttons, so the plan cannot change under it. */
  let busy = null;

  // A startable beta or trial is the main action. The plan's own action becomes
  // secondary, and "not available yet" is dropped: the preview is the way in,
  // and the notice above already says paid plans are closed.
  $: previewOffered = Boolean(preview?.offered && !preview.current);
  $: showState = act?.mode === 'none' && act.label && !(previewOffered && card.action === 'unavailable');

  /**
   * The server decides what each plan is RELATIVE to what this account holds.
   * This only turns that verdict into a label and a call; it never recomputes
   * it, because the comparison depends on plan order and launch gates the
   * client does not hold. Beta and trial never reach here: they are previews on
   * their target plan, started from `startPreview`.
   *
   * Inputs are passed in rather than closed over so the reactive dependency is
   * visible at the call site.
   */
  function action(card, current, hasSubscription, onPreview, home, upcoming) {
    const name = card.display_name;
    switch (card.action) {
      case 'current':
        // Monthly or Yearly on the plan your prepaid time is for would start a
        // subscription beside it, which the server refuses.
        return { mode: 'none', label: current?.type === 'prepaid' ? 'Available once your prepaid time ends' : null };
      case 'scheduled':
        return { mode: 'none', label: `Starts ${day(current?.scheduled_change?.effective_at)}` };
      case 'unavailable':
        return {
          mode: 'none',
          label: billing.paid_plans_open_at
            ? `Available from ${day(billing.paid_plans_open_at)}`
            : 'Not available yet'
        };
      case 'upgrade':
      case 'downgrade': {
        if (current?.type === 'prepaid') {
          // Prepaid time runs to its end: it cannot be cancelled, and the
          // server refuses a subscription beside it.
          return {
            mode: 'none',
            label: card.kind === 'free' ? 'Your prepaid time runs until it ends' : 'Available once your prepaid time ends'
          };
        }
        // Where a scheduled cancel lands: already on its way, nothing to do.
        if (card.plan === upcoming?.plan) return { mode: 'none', label: `Starts ${day(upcoming.at)}` };
        if (card.kind === 'free') {
          const label =
            onPreview === 'beta'
              ? 'Leave the beta'
              : onPreview === 'trial'
                ? 'End the trial'
                : `Cancel and return to ${name}`;
          return { mode: 'cancel', label, hint: upcoming?.replaces };
        }
        if (onPreview && card.plan === home) {
          // The plan this beta or trial previews: subscribing ends the preview.
          return { mode: 'subscribe', label: `Subscribe to ${name}`, hint: `Ends your ${onPreview} now` };
        }
        if (hasSubscription) {
          return {
            mode: 'change',
            label: card.action === 'upgrade' ? `Upgrade to ${name}` : `Downgrade to ${name}`,
            hint: upcoming?.replaces
          };
        }
        return {
          mode: 'subscribe',
          label: card.action === 'upgrade' ? `Choose ${name}` : `Switch to ${name}`
        };
      }
      default:
        return { mode: 'none', label: 'Not available' };
    }
  }

  /** The plan dropdown, in the shape `Select` takes. Labels follow the toggle. */
  $: planOptions = grid.cards.map((c) => ({ text: optionLabel(c, mine, interval, upcoming), value: c.plan }));

  /**
   * The main action while Prepaid is selected. Prepaid and a subscription never
   * run side by side, so each blocks the other. Worked out here from the current
   * plan's type; the server refuses anything else anyway. Only the product's
   * crypto tier is sold prepaid, and one payment at a time.
   */
  function prepayAction(card, current, months, coin, pending) {
    const offer = billing.crypto;
    const tier = billing.plans.find((p) => p.plan === offer.tier)?.display_name ?? offer.tier;
    if (card.plan !== offer.tier) return { mode: 'none', label: `Prepaid is for the ${tier} Plan only` };
    if (card.action === 'unavailable') return action(card, current);
    if (current?.type === 'subscription') return { mode: 'none', label: 'Available once your subscription ends' };
    if (pending) return { mode: 'none', label: 'Paused while a payment is in progress' };
    return {
      mode: 'prepay',
      label: current?.type === 'prepaid' ? `Add ${monthsText(months)}` : `Prepay ${monthsText(months)} of ${card.display_name}`,
      hint: `${money(cryptoRate(offer) * months)}, paid in ${coin.split(':')[0]}`
    };
  }

  /** The monthly crypto rate, after any offer. The service quotes the discounted
   *  rate itself, so this matches what the deposit intent will lock in. */
  const cryptoRate = (offer) => offer.discounted_rate_usd_cents_per_month ?? offer.rate_usd_cents_per_month;
  const monthsText = (m) => (Number(m) === 1 ? '1 month' : `${m} months`);

  /** A plan's entry in the dropdown: its name and the one fact that sets it apart. */
  function optionLabel(c, mine, interval, upcoming) {
    const p = grid.previewFor[c.plan];
    let note;
    if (p?.current) note = p.kind === 'beta' ? 'on the beta' : 'on the trial';
    else if (c.plan === mine) note = 'your plan';
    else if (c.plan === upcoming?.plan) note = `starts ${day(upcoming.at)}`;
    else if (p?.kind === 'beta' && c.kind === 'paid') note = 'free beta';
    else if (c.kind !== 'paid') note = 'free';
    else if (interval === 'prepaid') {
      note = c.plan === billing.crypto?.tier ? `${money(cryptoRate(billing.crypto))} per month` : 'subscription only';
    } else {
      // Fall back to the other interval when this plan is not sold on the chosen one.
      const h = headlinePrice(c, interval) ?? headlinePrice(c, interval === 'year' ? 'month' : 'year');
      note = h ? `${money(h.monthly)} per month` : null;
    }
    return note ? `${c.display_name} (${note})` : c.display_name;
  }

  /** The column's title over its plan name. Inputs passed in, so the template
   *  re-runs it when they change. */
  function titleOf(col, compare, c, home) {
    if (compare) return col === 0 ? 'Current Plan' : 'New Plan';
    return c.plan === home ? 'Current Plan' : 'Plan';
  }

  /**
   * The interval a column is priced at. Your own plan shows what you actually
   * pay: prepaid time at the crypto rate, a subscription at the interval it is
   * billed on. Every other plan follows the toggle.
   */
  function intervalOf(c, interval) {
    if (c.plan !== mine) return interval;
    if (current?.type === 'prepaid') return 'prepaid';
    const own = isPaying && (current?.interval === 'month' || current?.interval === 'year');
    return own ? current.interval : interval;
  }

  /**
   * What one column says about price: one or two amount lines, always per month,
   * then a billing line. A struck line is the price before a discount; on a
   * column showing the beta it is the price after the beta, with $0 in the beta
   * colour under it, like a beta value in the feature rows.
   */
  function priceOf(c, interval, shownPreview) {
    const unit = ' / month';
    if (c.kind === 'paid' && interval === 'prepaid') {
      const offer = billing.crypto;
      if (c.plan !== offer?.tier) return { lines: [{ text: 'Not sold prepaid' }], billing: null };
      const discounted = offer.discounted_rate_usd_cents_per_month != null;
      return {
        lines: [
          ...(discounted ? [{ text: money(offer.rate_usd_cents_per_month), unit, strike: true }] : []),
          { text: money(cryptoRate(offer)), unit }
        ],
        billing: 'Paid up front in crypto'
      };
    }
    if (c.kind === 'paid' && shownPreview?.kind === 'beta') {
      // No toggle beside it, so the lowest price. "(yearly)" when that is the
      // yearly one, so a monthly figure never hides an annual charge.
      const after = fromPrice(c);
      const yearly = after && (after.from || after.billedYearly);
      return {
        lines: [
          ...(after ? [{ text: money(after.monthly), unit: yearly ? `${unit} (yearly)` : unit, strike: true }] : []),
          { text: money(0), unit, beta: true }
        ],
        billing: after ? null : 'During the beta'
      };
    }
    if (c.kind !== 'paid') {
      // A beta or trial is only a column of its own while the account is on it.
      const during = c.kind === 'beta' || c.kind === 'trial' ? `During the ${c.kind}` : null;
      return { lines: [{ text: 'Free' }], billing: during };
    }

    const h = headlinePrice(c, interval);
    if (!h) return { lines: [{ text: `Not sold ${interval === 'year' ? 'yearly' : 'monthly'}` }], billing: null };
    return {
      lines: [
        ...(h.list ? [{ text: money(h.list), unit, strike: true }] : []),
        { text: money(h.monthly), unit }
      ],
      billing:
        interval === 'year'
          ? `Billed ${money(h.billed)} yearly${h.save ? `, save ${h.save}%` : ''}`
          : 'Monthly billing'
    };
  }

  /**
   * Button text, the small line under it, and the tag on rows that differ. No
   * line when there is nothing true to say: "no end date yet" under the main
   * button reads like a warning.
   */
  function previewText(preview) {
    if (preview.kind === 'beta') {
      return {
        button: 'Join the beta',
        hint: preview.ends_at ? `Free until ${day(preview.ends_at)}` : null
      };
    }
    return {
      button: preview.days ? `Try ${preview.days} days free` : 'Try free',
      hint: 'No card needed'
    };
  }

  /** Run one action, busy here until the page data has reloaded. */
  async function track(kind, call, done) {
    busy = kind;
    try {
      await run(call, done, () => fetchBilling(product));
    } finally {
      busy = null;
    }
  }

  function startPreview(preview) {
    if (preview.kind === 'beta') return track('preview', () => startBeta({ product }), 'You are in the beta.');
    return track(
      'preview',
      () => startTrial({ product }),
      preview.days ? `Your ${preview.days} day trial has started.` : 'Your trial has started.'
    );
  }

  function submit(card, act) {
    switch (act.mode) {
      case 'change':
        if (
          card.action === 'downgrade' &&
          !confirm(`Move to ${card.display_name} at the end of your current period?${upcoming ? ` ${upcoming.replaces}.` : ''}`)
        ) {
          return;
        }
        return track('plan', () => changePlan(current.entitlement_id, card.plan), (result) =>
          result?.entitlement?.scheduled_change
            ? 'Your plan changes at the end of this billing period.'
            : 'Your plan has been updated.'
        );

      case 'subscribe': {
        if (!sold) return;
        // No provider: the server decides which one takes new subscriptions.
        return track('plan', () => subscribe({ product, plan: card.plan, interval }), (result) =>
          result?.client_secret
            ? 'Confirm your card to finish starting this plan.'
            : 'Your plan has started.'
        );
      }

      case 'prepay': {
        const [currency, chain] = coin.split(':');
        return track(
          'plan',
          () => buyCrypto({ product, months: Number(months), currency, chain }),
          'Your deposit address is ready. Send the exact amount shown to finish.'
        );
      }

      case 'cancel':
        if (
          !confirm(
            onPreview
              ? 'Leave now? Access ends immediately.'
              : `Cancel your paid plan at the end of this period?${upcoming ? ` ${upcoming.replaces}.` : ''}`
          )
        ) {
          return;
        }
        return track(
          'plan',
          () => cancelPlan({ entitlement_id: current.entitlement_id }),
          onPreview
            ? 'Done. You are back on the free plan.'
            : 'Your plan will end when this period closes.'
        );
    }
  }
</script>

<Section align_items="auto" justify_content="auto" bgColor="var(--new-layer-color)" gap="0.75rem" rounded aria-labelledby="plans-heading">
  <h4 id="plans-heading" class="no-margin">{billing.display_name ? `Edit ${billing.display_name} Plan` : 'Edit Plan'}</h4>

  {#if billing.offer}
    <OfferBanner offer={billing.offer} plans={billing.plans} />
  {/if}

  <!-- The whole comparison in one bubble: the selector at the top, the bordered
       comparison in the middle, the buttons at the bottom. `sm`, `xs`, `beta`,
       `strikethrough`, `no-margin` and `full-row` are the app's global utilities. -->
  <!-- Two controls that fit any number of plans on a phone: which plan, and
        how it is billed. Each option names its price, so the dropdown still
        shows what every plan costs. -->
  <GridContainer template_columns={showInterval ? "1fr auto" : "1fr"} mobile_template_columns="1fr" align_items="stretch" gap="0.5rem">
    {#if grid.cards.length > 1}
      <!-- Locked while an action runs, so the plan cannot change under it. -->
      <Select bind:value={selected} options={planOptions} disabled={Boolean(busy)} />
    {:else}
      <strong>{card?.display_name ?? ''}</strong>
    {/if}
    {#if showInterval}
      <Radio
        height="100%"
        width="auto"
        name={`${slugify(`${product}-interval`)}`}
        options={billingOptions}
        bind:selected={interval}
        xs
        aria-label="Billing interval"
      />
    {/if}
  </GridContainer>

  {#if card}
    <div aria-live="polite">
      <FlexContainer column bgColor="var(--new-layer-color)" rounded border padding="0.5rem" gap="0.5rem">
        <!-- Column titles with the plan names. Same side padding as the
              bubbles, so they sit over their columns. -->
        <GridContainer template_columns={cols} padding="0 0.5rem" gap="0.3rem 1rem">
          {#each columns as c, col (c.plan)}
            {@const ownColumn = c.kind === 'beta' || c.kind === 'trial'}
            {@const sp = shown[col]}
            {@const tag = ownColumn ? c.kind : sp && (sp.current || sp.kind === 'beta') ? sp.kind : null}
            <!-- "(trial)" or "(beta)" wherever the account is on one, and on an offered beta. -->
            <FlexContainer column gap="0.1rem">
              <span class="xs">{titleOf(col, compare, c, home)}</span>
              <strong class="sm">{ownColumn ? card.display_name : c.display_name}
                {#if tag}
                  <small class="beta">({tag})</small>
                {/if}
              </strong>
            </FlexContainer>
          {/each}
          {#each columns as c, col (c.plan)}
            {@const p = priceOf(c, intervalOf(c, interval), shown[col])}
            {@const bold = compare && col === 1}
            <FlexContainer column gap="0.1rem" relative>
              <span class="sr-only">{c.display_name}: </span>
              {#each p.lines as l}
                <span class="sm" class:bold class:strikethrough={l.strike} class:muted={l.strike} class:beta={l.beta}>
                  {l.text}{#if l.unit}<small>{l.unit}</small>{/if}
                </span>
              {/each}
              {#if p.billing}
                <span class="xs" class:bold>{p.billing}</span>
              {/if}
            </FlexContainer>
          {/each}
        </GridContainer>

        <!-- One bubble per feature group, heading inside, a divider between
              features. The new plan's column names every feature, so it reads as
              the full list of what you'd get; the current column says "Included"
              or "Not Included". Limits read "50 aliases" on both. A beta value
              goes under the struck value of the column showing the beta. -->
        {#each groups as g (g.label ?? '')}
          <GridContainer template_columns={cols} bgColor="var(--new-layer-color)" padding="0.5rem" gap="0.5rem 1rem" rounded>
            {#if g.label}<h6 class="no-margin full-row">{g.label}</h6>{/if}
            {#each g.rows as row, i (row.key)}
              {@const cells = columns.map((c) => gridCell(gridValue(c, row.key, row.kind), row.format))}
              {@const ch = changeFor.get(row.key)}
              {#if i > 0}<hr class="divider full-row" />{/if}
              {#each columns as c, col (c.plan)}
                {@const last = col === columns.length - 1}
                {@const during = shown[col] ? previewCell(shown[col], c, row) : null}
                {@const up = upgradeFor.get(row.key)}
                <FlexContainer align_items="center" justify_content="space-between" gap="0.5rem" margin={i === 0 ? '0.3rem 0 0 0' : '0'}>
                  <FlexContainer width="auto" column={compare || col > 0 || shownKind} gap="0.1rem" relative>
                    <span class="sr-only">{c.display_name}: </span>
                    <PlanValue
                      cell={cells[col]}
                      format={row.format}
                      label={row.label}
                      mode={compare && col === 0 ? 'word' : 'named'}
                      bold={compare && last}
                      tone={compare && last && ch && !ch.up ? 'down' : null}
                      preview={during}
                      previewKind={shownKind ?? 'beta'}
                    />
                  </FlexContainer>
                  {#if up}
                    <Button globalClass={['primary-color']} type="button" height="auto" xsmall rounded blendin disabled={Boolean(busy)} on:click={() => (selected = up.plan)}>
                      {up.text}
                    </Button>
                  {/if}
                </FlexContainer>
              {/each}
            {/each}
          </GridContainer>
        {/each}

        <!-- Same colour as the beta values it explains. -->
        {#if differs}
          <GridContainer template_columns="18px auto" align_items="center" margin="0 0 0 0" gap="0.5rem" padding="0 0.5rem">
            <AnnouncementIcon color="var(--beta-color)" dimension="18px" />
            <span class="note beta">
              Some limits differ during the {shownKind}. They are shown in this colour.
            </span>
          </GridContainer>
        {/if}
      </FlexContainer>
    </div>

    <FlexContainer column gap="0.4rem">
      {#if previewOffered}
        <Button
          type="button"
          rounded
          height={text.hint ? "auto" : "35px"}
          width="100%"
          primary
          disabled={Boolean(busy)}
          on:click={() => startPreview(preview)}
        >
          <FlexContainer column align_items="center" padding="0.2rem 0px" gap="0.1rem">
            <span>{busy === 'preview' ? 'Starting' : text.button}</span>
            {#if text.hint}<span class="xs">{text.hint}</span>{/if}
          </FlexContainer>
        </Button>
        <!-- Why the beta and not the plan: paid plans are not open yet. -->
        {#if preview.kind === 'beta' && !billing.paid_plans_open}
          <GridContainer template_columns="18px auto" align_items="center" margin="0 0 0 0" gap="0.5rem">
            <AnnouncementIcon color="var(--icon-color)" dimension="18px" />
            <span class="note muted">
              Paid plans are not open yet{billing.paid_plans_open_at
                ? `, they open on ${day(billing.paid_plans_open_at)}`
                : ''}. Until then the beta is the way in.
            </span>
          </GridContainer>
        {/if}
      {/if}
      {#if act.mode === 'none'}
        {#if showState}<p class="state">{act.label}</p>{/if}
      {:else}
        {#if act.mode === 'prepay'}
          <GridContainer template_columns="1fr 1fr" gap="0.5rem">
            <Select bind:value={months} options={monthOptions} disabled={Boolean(busy)} />
            <Select bind:value={coin} options={coinOptions} disabled={Boolean(busy)} />
          </GridContainer>
        {/if}
        <Button
          type="button"
          rounded
          width="100%"
          height={act.hint && !busy ? 'auto' : '35px'}
          padding={act.hint ? '0.3rem' : '0px'}
          primary={act.mode !== 'cancel' && !previewOffered}
          basic={act.mode !== 'cancel' && previewOffered}
          danger={act.mode === 'cancel'}
          disabled={Boolean(busy) || (act.mode === 'subscribe' && !sold)}
          on:click={() => submit(card, act)}
        >
          {#if busy === 'plan'}
            Working
          {:else if act.mode === 'subscribe' && !sold}
            Not sold {interval === 'year' ? 'yearly' : 'monthly'}
          {:else if act.hint}
            <FlexContainer column align_items="center" gap="0.1rem">
              <span>{act.label}</span>
              <span class="xs">{act.hint}</span>
            </FlexContainer>
          {:else}
            {act.label}
          {/if}
        </Button>
      {/if}
    </FlexContainer>
  {/if}
  <GridContainer template_columns="18px auto" align_items="center" margin="0.5rem 0 0 0" gap="0.5rem">
    <AnnouncementIcon color="var(--icon-color)" dimension="18px" />
    {#if act.mode === 'prepay'}
      <span class="note muted">
        No renewal and no card. You get a one-time deposit address, and the coin's price is locked
        when you start, not when you send.
      </span>
    {:else}
      <span class="note muted">
        Prices are shown in US dollars. Taxes, where they apply, are added by the payment provider at
        checkout and appear on your receipt.
      </span>
    {/if}
  </GridContainer>
</Section>

<style>
  .muted {
    color: var(--disabled-color) !important;
  }

  /* 600 reads as regular in the app font; bold matches <strong>. */
  .bold {
    font-weight: bold;
  }

  .divider {
    width: 100%;
    margin: 0;
    border: 0;
    border-top: 0.5px solid var(--new-layer-x3-color);
  }

  /* Size only: the colour comes from `beta` or `muted` beside it. */
  .note.beta {
    color: var(--info-contrasted-color);
  }

  .state {
    margin: 0;
    padding: 0.4rem 0;
    color: var(--disabled-color);
    text-align: center;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  :global(.primary-color) {
    color: var(--primary-color) !important;
    filter: brightness(150%);
  }
</style>