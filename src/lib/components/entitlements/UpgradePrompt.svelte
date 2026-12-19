<script context="module">
  import { planGrid, gridRows, planChanges, fromPrice } from '$lib/modules/billing/catalog';
  import { money, bpsPercent } from '$lib/modules/billing/format.js';

  /** How many gains to list before "and N more". */
  const MAX_GAINS = 4;

  /**
   * What to pitch to this account, or null when there is nothing to pitch.
   *
   * Only for someone on a free plan: not paying, and not on a beta or trial,
   * which already give more. Nor while a payment is pending, since they are
   * already on their way. The plan pitched is the one a live beta or trial
   * previews, else the first paid plan they can upgrade to, the same plan the
   * billing page opens on. Gains are what that plan adds over theirs, from the
   * same `planChanges` the billing page uses.
   */
  function pitch(billing) {
    if (!billing || billing.pending) return null;
    const mine = billing.plans?.find((p) => p.plan === billing.effective_plan?.plan);
    if (!mine || mine.kind !== 'free') return null;

    const grid = planGrid(billing);
    const target = grid.cards.find((c) => c.kind === 'paid' && grid.previewFor[c.plan]?.offered) ?? grid.cards.find((c) => c.kind === 'paid' && c.action === 'upgrade');
    if (!target) return null;

    const gains = planChanges(mine, target, gridRows(billing)).filter((c) => c.up);
    if (!gains.length) return null;

    const preview = grid.previewFor[target.plan];
    return {
      target,
      preview: preview?.offered ? preview : null,
      price: fromPrice(target),
      discount: Math.max(0, ...Object.values(target.discount_bps ?? {})) || null,
      gains: gains.slice(0, MAX_GAINS).map(({ row, was, now }) => ({
        // A limit reads "5,000 sends"; a yes/no feature reads its name.
        text: row.format === 'capacity' ? `${now.text} ${row.label}` : row.label,
        was: row.format === 'capacity' && was.on ? was.text : null
      })),
      more: Math.max(0, gains.length - MAX_GAINS)
    };
  }

  /** "From $8 / month", with "billed yearly" when yearly is the only way to buy it. */
  function priceText(price) {
    if (!price) return null;
    return `${price.from ? 'From ' : ''}${money(price.monthly)} / month${price.billedYearly ? ', billed yearly' : ''}`;
  }

  /** The button and the line beside it: the free way in first, when there is one. */
  function callToAction(p) {
    const name = p.target.display_name;
    const price = priceText(p.price);
    if (p.preview?.kind === 'beta') return { button: 'Join the beta', line: `${name} features, free during the beta.` };
    if (p.preview?.kind === 'trial') {
      const days = p.preview.days ? `${p.preview.days} days` : 'a while';
      return {
        button: p.preview.days ? `Try ${p.preview.days} days free` : 'Try free',
        line: price ? `Free for ${days}, then ${price.charAt(0).toLowerCase()}${price.slice(1)}.` : `Free for ${days}.`
      };
    }
    return { button: `Upgrade to ${name}`, line: price };
  }
</script>

<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';

  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Button from '$lib/components/common/Button.svelte';
  import Tag from '$lib/components/common/Tag.svelte';
  import CheckCircleIcon from '$lib/components/materialIcons/CheckCircleIcon.svelte';
  import { getBilling } from '$lib/modules/requests';

  /**
   * Put it on a product's page: <UpgradePrompt product="core" />. It loads that
   * product's billing, shows only for someone on the free plan, and sends them
   * to /billing/:product to upgrade.
   */
  export let product;

  let p = null;

  async function fetchBilling(product) {
    try {
      const res = await getBilling({ product });
      p = pitch(res.data);
    } catch (err) {
      console.error(err);
      p = null;
    }
  }

  onMount(async () => {
    await fetchBilling(product);
  });

  $: cta = p ? callToAction(p) : null;
</script>

{#if p}
  <aside aria-labelledby="upgrade-{product}">
    <FlexContainer column bgColor="var(--new-layer-color)" rounded border padding="1rem" gap="0.75rem">
      <FlexContainer align_items="center" justify_content="space-between" gap="0.5rem" wrap>
        <h4 id="upgrade-{product}" class="no-margin">Get more with {p.target.display_name}</h4>
        {#if p.discount}
          <Tag backgroundColor="var(--warning-color)">{bpsPercent(p.discount)} off</Tag>
        {/if}
      </FlexContainer>

      <GridContainer template_columns="18px auto" align_items="center" gap="0.4rem 0.5rem">
        {#each p.gains as g}
          <CheckCircleIcon dimension="18px" color="var(--positive-color)" />
          <span class="sm">
            {g.text}
            {#if g.was}<span class="muted">(you have {g.was})</span>{/if}
          </span>
        {/each}
      </GridContainer>
      {#if p.more}
        <span class="xs muted">and {p.more} more</span>
      {/if}

      <FlexContainer align_items="center" justify_content="space-between" gap="0.5rem" wrap>
        {#if cta.line}<span class="sm">{cta.line}</span>{/if}
        <Button on:click={() => goto(`/billing/${encodeURIComponent(product)}`)} rounded primary padding="0.4rem 1rem">
          {cta.button}
        </Button>
      </FlexContainer>
    </FlexContainer>
  </aside>
{/if}

<style>
  aside {
    width: 100%;
  }

  .muted {
    color: var(--disabled-color);
  }
</style>
