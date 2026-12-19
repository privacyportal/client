<script>
  import CheckCircleIcon from '$lib/components/materialIcons/CheckCircleIcon.svelte';
  import DoNotDisturbIcon from '$lib/components/materialIcons/DoNotDisturbIcon.svelte';
  import WarningIcon from '$lib/components/materialIcons/WarningIcon.svelte';

  /** One value in the plan comparison. */
  export let cell;
  export let format;
  /** The feature's name. For a limit it is the noun itself: "50 aliases". */
  export let label;
  /**
   * 'named'  the feature's name beside the icon
   * 'word'   "Included" / "Not Included": the other column names it
   * A limit always reads "amount name".
   */
  export let mode = 'named';
  /** The new plan's column is bold, in the normal colour. */
  export let bold = false;
  /**
   * 'down' marks what a downgrade takes away, on the icon only: a lost feature
   * gets a danger-coloured dash beside its greyed name, a smaller limit a
   * warning icon beside its normal text.
   */
  export let tone = null;
  /**
   * The beta or trial value where it differs from this plan's. The plan's value
   * is struck and this one goes under it in the beta colour, in words.
   */
  export let preview = null;
  export let previewKind = 'beta';

  $: amount = format === 'capacity';
  $: text = describe(cell, mode, amount, label);
  $: previewText = preview ? describe(preview, 'word', amount, label) : '';

  function describe(c, m, amount, label) {
    if (!c.on) return m === 'word' ? 'Not Included' : label;
    if (amount) return `${c.text} ${label}`;
    return m === 'word' ? 'Included' : label;
  }

  // `sm`, `beta` and `strikethrough` are the app's global utilities.
</script>

<span class="value sm" class:off={!cell.on} class:bold>
  <span class="row" class:strikethrough={Boolean(preview)}>
    {#if mode === 'word' && !amount}<span class="sr-only">{label}: </span>{/if}
    {#if !amount || !cell.on}
      <span class="icon" aria-hidden="true">
        {#if cell.on}
          <CheckCircleIcon dimension="16px" disabled={Boolean(preview)} />
        {:else if tone === 'down'}
          <DoNotDisturbIcon dimension="16px" color="var(--danger-color)" />
        {:else}
          <DoNotDisturbIcon dimension="16px" disabled />
        {/if}
      </span>
    {:else if tone === 'down'}
      <span class="icon" aria-hidden="true"><WarningIcon dimension="16px" color="var(--warning-color)" /></span>
    {/if}{text}
  </span>
  {#if amount && cell.on && tone === 'down'}<span class="sr-only">, less than now</span>{/if}
  {#if mode === 'named' && (!amount || !cell.on)}<span class="sr-only">, {cell.on ? 'included' : 'not included'}</span>{/if}
</span>

{#if preview}
  <span class="value sm beta row" class:bold>
    {#if !amount || !preview.on}
      <span class="icon" aria-hidden="true">
        {#if preview.on}
          <CheckCircleIcon dimension="16px" color="var(--beta-color)" />
        {:else}
          <DoNotDisturbIcon dimension="16px" color="var(--beta-color)" />
        {/if}
      </span>
    {/if}{previewText}<span class="sr-only"> during the {previewKind}</span>
  </span>
{/if}

<style>
  /* Icons take their colour from `disabled` / `color`; the text colours stay here. */
  .value {
    font-variant-numeric: tabular-nums;
  }
  /* Icon and text centred on each other, whatever the font's line height. */
  .row {
    display: inline-flex;
    align-items: center;
  }
  .icon {
    display: inline-block;
    line-height: 0;
    margin-right: 0.3rem;
  }
  .off,
  .strikethrough {
    color: var(--disabled-color);
  }
  /* 600 reads as regular in the app font; bold matches <strong>. */
  span.bold,
  .bold span {
    font-weight: bold;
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
</style>
