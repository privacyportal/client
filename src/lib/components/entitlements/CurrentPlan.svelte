<script>
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Button from '$lib/components/common/Button.svelte';
  import Tag from '$lib/components/common/Tag.svelte';

  import {
    money,
    applyBps,
    bpsPercent,
    day,
    fromNow,
    discountDuration,
    statusLabel,
    gridCell
  } from '$lib/modules/billing/format';
  import { cancelPlan, revertChange } from '$lib/modules/requests';
  import { previews } from '$lib/modules/billing/catalog';
  import { run } from '$lib/stores/billing';
  import Section from '../common/Section.svelte';

  export let billing;
  /** Reloads the billing data, which the page owns. Called after every action. */
  export let fetchBilling;

  $: product = billing.product;
  $: effective = billing.effective_plan;
  $: current = billing.current;
  $: card = billing.plans.find((p) => p.plan === effective?.plan) ?? null;

  /** No entitlement row means the product is serving the default plan. */
  $: onDefault = effective?.source === 'default';

  /**
   * A beta or trial is an option of the plan it previews, not a plan of its
   * own: the title is that plan and the tag says which preview, so "trial" is
   * said once. `card` stays the preview's own card for the price, which is
   * free while it runs.
   */
  $: previewFor = previews(billing);
  $: previewOf = Object.keys(previewFor).find((k) => previewFor[k].current) ?? null;
  $: titleCard = previewOf ? (billing.plans.find((p) => p.plan === previewOf) ?? card) : card;
  $: tag = previewOf
    ? { text: previewFor[previewOf].kind === 'beta' ? 'Beta' : 'Trial', color: 'var(--beta-color)' }
    : current
      ? { text: statusLabel(current.status), color: TAG_COLOR[current.status] ?? 'var(--disabled-color)' }
      : onDefault
        ? { text: 'Free plan', color: 'var(--primary-color)' }
        : null;

  $: interval = current?.interval ?? 'month';
  $: listCents = card?.price_cents?.[interval] ?? null;
  $: paidCents = current?.discount ? applyBps(listCents, current.discount.bps) : listCents;

  $: scheduled = current?.scheduled_change ?? null;
  $: endsSoon = Boolean(current?.cancel_at_end || scheduled?.type === 'cancel');
  let busy = false;

  const TAG_COLOR = {
    active: 'var(--positive-color)',
    trialing: 'var(--beta-color)',
    past_due: 'var(--warning-color)',
    incomplete: 'var(--warning-color)',
    pending: 'var(--warning-color)'
  };

  /**
   * Keys where this account is pinned above what the plan sells today.
   *
   * Keys absent from feature_meta are deliberately unnamed in config, which is
   * how an internal flag is kept off customer-facing tables. Drop them here
   * too rather than falling back to the raw key.
   */
  $: overrides = Object.entries(billing.entitled_overrides ?? {})
    .filter(([key]) => billing.feature_meta?.[key])
    .map(([key, value]) => ({
      key,
      label: billing.feature_meta[key].label,
      cell: gridCell(value, billing.feature_meta[key].format)
    }));

  /** Arguments rather than closed-over state, so the dependencies are visible
   *  to the reactive statement below. */
  $: when = whenLine(billing, current, onDefault, endsSoon);

  function whenLine(billing, current, onDefault, endsSoon) {
    if (!current) return onDefault ? 'No charge. Upgrade whenever you need more.' : null;
    if (current.type === 'beta' && current.period_end == null) {
      const sunset = billing.beta?.sunset_at;
      return sunset
        ? `Free while the beta runs, until ${day(sunset)}.`
        : 'Free while the beta runs.';
    }
    if (current.period_end == null) return null;
    if (endsSoon) return `Access ends ${day(current.period_end)}.`;
    if (current.type === 'prepaid') return `Prepaid through ${day(current.period_end)}.`;
    if (current.type === 'trial') return `Trial ends ${day(current.period_end)}.`;
    return `Renews ${day(current.period_end)}.`;
  }

  async function undo() {
    busy = true;
    await run(() => revertChange({ entitlement_id: current.entitlement_id }), 'Your plan continues as it is.', () => fetchBilling(product));
    busy = false;
  }

  async function cancel() {
    if (!confirm('Cancel at the end of this billing period?')) return;
    busy = true;
    await run(() => cancelPlan({ entitlement_id: current.entitlement_id }), 'Your plan will end when this period closes.', () => fetchBilling(product));
    busy = false;
  }
</script>

<Section align_items="start" justify_content="start" aria-labelledby="plan-heading">
  <h4 class="no-margin">{billing.display_name ? `Your ${billing.display_name} Plan` : 'Your Plan'}</h4>
  <FlexContainer gap="0.75rem" margin="0.2rem 0 0 0" align_items="baseline" wrap>
    <h2 id="plan-heading">{titleCard?.display_name ?? effective?.plan ?? 'No plan'}</h2>
    {#if tag}<Tag backgroundColor={tag.color}>{tag.text}</Tag>{/if}
  </FlexContainer>

  {#if current?.type === 'prepaid'}
    <p class="amount">Paid up front</p>
  {:else if paidCents != null && current}
    <p class="amount">
      <strong>{money(paidCents)}</strong>
      <span class="muted">per {interval === 'year' ? 'year' : 'month'}</span>
      {#if current.discount}
        <s class="muted">{money(listCents)}</s>
      {/if}
    </p>
  {:else if onDefault}
    <p class="amount"><strong>{money(0)}</strong> <span class="muted">per month</span></p>
  {/if}

  {#if when}
    <p class="when">{when}</p>
  {/if}

  {#if current?.status === 'past_due'}
    <p class="alarm">
      Your last payment failed.
      {#if current.grace_until}
        Access continues until {day(current.grace_until)} while we retry.
      {/if}
      Update your card with your payment provider to keep this plan.
    </p>
  {/if}

  {#if current?.discount}
    <p class="applied">
      {bpsPercent(current.discount.bps)}
      off {discountDuration(current.discount.duration, current.discount.interval) ?? ''}, from the
      {current.discount.campaign} offer.
    </p>
  {/if}

  {#if scheduled?.type === 'downgrade'}
    <p class="scheduled">
      Changing to {billing.plans.find((p) => p.plan === scheduled.to_plan)?.display_name ??
        scheduled.to_plan} on {day(scheduled.effective_at)}. You keep everything on this plan until
      then.
    </p>
  {:else if endsSoon}
    <p class="scheduled">
      Set to end {fromNow(scheduled?.effective_at ?? current.period_end)}. Nothing more will be
      charged.
    </p>
  {/if}

  {#if overrides.length}
    <div class="pinned">
      <p class="when">Your account keeps terms this plan no longer offers to new customers:</p>
      <ul>
        {#each overrides as row (row.key)}
          <li>
            <GridContainer template_columns="1fr auto" align_items="baseline" gap="1rem">
              <span>{row.label}</span>
              <span class="figure">{row.cell.text}</span>
            </GridContainer>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if current}
    <FlexContainer gap="0.75rem" margin="0.5rem 0 0 0" wrap>
      {#if scheduled || current.cancel_at_end}
        <Button type="button" primary rounded padding="0px 0.5rem" disabled={busy} on:click={undo}>
          {#if busy}
            Working
          {:else if scheduled?.type === 'downgrade'}
            Keep my current plan
          {:else}
            Resume my subscription
          {/if}
        </Button>
      {:else if current.type !== 'prepaid'}
        <Button type="button" height="auto" danger rounded padding="0.5rem" disabled={busy} xsmall on:click={cancel}>
          {busy ? 'Working' : 'Cancel plan'}
        </Button>
      {/if}
    </FlexContainer>
  {/if}
</Section>

<style>
  /* .statement {
    padding-bottom: 2rem;
    border-bottom: 1px solid var(--border-color);
  } */

  h2 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 620;
    letter-spacing: -0.02em;
  }

  .amount {
    margin: 0.75rem 0 0;
    font-variant-numeric: tabular-nums;
  }
  .amount strong {
    font-size: 1.5rem;
    font-weight: 600;
    letter-spacing: -0.03em;
  }
  .amount s {
    margin-left: 0.5rem;
  }

  .muted {
    color: var(--disabled-color);
  }

  .when,
  .applied,
  .scheduled,
  .alarm {
    margin: 0.5rem 0 0;
    max-width: 62ch;
  }
  .when {
    color: var(--disabled-color);
  }
  .applied {
    color: var(--info-color);
  }
  .scheduled {
    border-left: 3px solid var(--warning-color);
    padding-left: 0.75rem;
    margin-top: 1rem;
  }
  .alarm {
    border-left: 3px solid var(--danger-color);
    padding-left: 0.75rem;
    margin-top: 1rem;
    color: var(--danger-color);
  }

  .pinned {
    margin-top: 1.25rem;
    max-width: 62ch;
  }
  .pinned ul {
    margin: 0.375rem 0 0;
    padding: 0;
    list-style: none;
  }
  .pinned li {
    padding: 0.25rem 0;
    border-bottom: 1px dotted var(--border-color);
  }

  .figure {
    font-variant-numeric: tabular-nums;
  }
</style>