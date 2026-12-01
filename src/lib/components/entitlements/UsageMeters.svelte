<script>
  import GridContainer from '$lib/components/common/GridContainer.svelte';

  import { count, day, meterPercent } from '$lib/modules/billing/format.js';
  import Section from '../common/Section.svelte';

  export let usage;
  export let period;
  export let featureMeta;
  

  /**
   * `limit` here is the only correct denominator: it is resolved at this
   * account's pinned terms version and prorated for the current window, which
   * is the same number the service compares against when it admits a request.
   * The plan's advertised figure can legitimately differ from it in both
   * directions.
   */
  $: rows = Object.entries(usage ?? {})
    .filter(([key]) => featureMeta?.[key])
    .map(([key, row]) => ({
      key,
      label: featureMeta[key].label,
      ...row,
      percent: meterPercent(row.used, row.limit)
    }));
</script>

{#if rows.length}
  <Section align_items="start" aria-labelledby="usage-heading">
    <h5 id="usage-heading" class="no-margin">This period</h5>
    <p class="sub sm">
      {day(period?.start)} to {day(period?.end)}. Counters reset at the end of it.
      {#if period?.prorated}
        This window is shorter than a full month, so the allowances below are scaled to match.
      {/if}
    </p>

    <ul class="meters">
      {#each rows as row (row.key)}
        <li class:limited={row.rate_limited}>
          <GridContainer template_columns="1fr auto" align_items="baseline" gap="1rem">
            <span class="label sm">{row.label}</span>
            <span class="figure sm">
              {count(row.used)}
              {#if typeof row.limit === 'number'}
                <span class="of sm">of {count(row.limit)}</span>
              {:else if row.limit === true}
                <span class="of sm">used, no cap</span>
              {/if}
            </span>
          </GridContainer>

          {#if row.percent != null}
            <div
              class="bar"
              role="progressbar"
              aria-valuenow={row.percent}
              aria-valuemin="0"
              aria-valuemax="100"
              aria-label={row.label}
            >
              <span style:width={`${row.percent}%`} />
            </div>
          {/if}

          {#if row.rate_limited}
            <p class="note">
              You have hit this limit. It frees up on {day(row.resets_at)}, or right away if you
              move to a larger plan.
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  </Section>
{/if}

<style>
  /* h2 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 620;
  } */

  .sub {
    margin: 0.375rem 0 1.5rem;
    color: var(--disabled-color);
    max-width: 62ch;
  }

  .meters {
    list-style: none;
    margin: 0;
    padding: 0;
    /* max-width: 40rem; */
    width: 100%;
  }
  .meters li + li {
    margin-top: 1.25rem;
  }

  .label {
    font-weight: 560;
  }

  .figure {
    font-variant-numeric: tabular-nums;
  }
  .of {
    color: var(--disabled-color);
  }

  .bar {
    margin-top: 0.5rem;
    height: 6px;
    border-radius: 3px;
    background: var(--disabled-color);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--primary-color);
  }
  .limited .bar span {
    background: var(--warning-color);
  }

  .note {
    margin: 0.5rem 0 0;
    color: var(--warning-color);
    max-width: 58ch;
  }
</style>
