<script>
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Section from '$lib/components/common/Section.svelte';

  import { bpsPercent, day, fromNow, discountDuration } from '$lib/modules/billing/format';

  export let offer;
  export let plans;

  /**
   * Terms are listed per interval because a campaign's monthly and yearly
   * economics genuinely differ. Collapsing them to one percentage is how a
   * customer ends up reading 20% and being charged 5%.
   */
  $: terms = Object.entries(offer?.terms ?? {}).map(([interval, t]) => ({ interval, ...t }));

  $: planNames = (offer?.applies_to_plans ?? []).map(
    (plan) => plans.find((p) => p.plan === plan)?.display_name ?? plan
  );
</script>

{#if offer && terms.length}
  <Section globalClass={["offer"]} align_items="start" margin="2rem 0;" gap="0.5rem" bgColor="var(--new-layer-color)" padding="1rem 1rem" border rounded aria-labelledby="offer-heading">
    <h3 id="offer-heading" class="no-margin">{offer.description ?? 'You have a discount waiting'}</h3>

    <ul>
      {#each terms as t (t.interval)}
        <li>
          <strong>{bpsPercent(t.bps)} off</strong>
          {t.interval === 'year' ? 'yearly billing' : 'monthly billing'}
          {discountDuration(t.duration, t.interval) ?? ''}
        </li>
      {/each}
      {#if offer.crypto_bps}
        <li>
          <strong>{bpsPercent(offer.crypto_bps)} off</strong> prepaid time bought with crypto
          {#if offer.budget_months}
            , for the first {offer.budget_months} month{offer.budget_months === 1 ? '' : 's'}
          {/if}
        </li>
      {/if}
    </ul>

    <p class="fine sm">
      {#if planNames.length}
        Applies to {planNames.join(' and ')}.
      {:else}
        Applies to any paid plan.
      {/if}
      Choose a plan by {day(offer.expires_at)} ({fromNow(offer.expires_at)}) to get it. There is
      nothing to claim: it is applied when you pay, and the prices in the plan picker already
      include it.
    </p>
  </Section>
{/if}

<style>
  /* The accent sits on the section so the FlexContainer keeps its own border. */
  :global(.offer) {
    /* border-left: 4px solid var(--info-color); */
    border-color: var(--info-color) !important;
    border-width: 2px !important;
  }

  ul {
    margin: 0;
    padding-left: 1.1rem;
    max-width: 62ch;
  }
  li {
    font-size: small;
    padding: 0.15rem 0;
  }

  .fine {
    margin: 0;
    color: var(--billing-muted);
    max-width: 62ch;
  }
</style>