<script>
  import { slugify } from '$lib/modules/utils';
  import { createEventDispatcher } from 'svelte';
  import GridContainer from './GridContainer.svelte';

  const dispatch = createEventDispatcher();

  export let options;
  export let name = undefined;
  export let selected = undefined;
  export let xs = false;
  export let height = undefined;
  export let width = undefined;
  export let margin = undefined;
  export let wrap = undefined; // this works for buttons with 2 words max (for more than 2 words, use non-breaking spaces and only keep a single space)
  export let padding = xs ? '0.1rem 0.3rem' : '0.3rem';

  let firstUpdate = true;

  $: if (selected !== undefined || !firstUpdate) {
    dispatch('change', { value: selected });
    firstUpdate = false;
  }
</script>

<GridContainer {height} {width} {margin} template_columns={`repeat(${options.length}, 1fr)`} align_items="stretch" rounded border nooverflow>
  {#each options as { value, label, icon, color, disabled }}
    {@const id = slugify(`${name ?? ''}-${label}`)}
    <input type="radio" {id} {name} {value} bind:group={selected} {disabled} />
    <label
      data-label={label}
      class:wrap
      class="button unselectable"
      class:xs
      for={id}
      class:icon={icon?.name}
      class:hero-icon={icon?.hero}
      style:--padding={padding}
      style:--bg-color={color ?? 'var(--base-color)'}
    >
      {#if icon?.name}
        {#await import(`../materialIcons/${icon.name}.svelte`)}
          <span></span>
        {:then Icon}
          <Icon.default {...icon?.opts} rounded disabled={disabled || selected !== value} transition />
        {:catch}
          <span></span>
        {/await}
      {/if}
      <span class="layer" data-label={label}><span>{label}</span></span>
    </label>
  {/each}
</GridContainer>

<style>
  label {
    padding: var(--padding) !important;
  }

  input:not(:checked):not(:disabled) + .button {
    cursor: pointer !important;
  }

  .button {
    display: grid;
    grid-template-columns: 1fr;
    align-items: center;
    justify-content: flex-start;
    flex: 1 1 0px;
    color: var(--text-color);
    background-color: var(--bg-color, var(--base-color));
    gap: 0.5rem;
    font-size: 0.9rem;
    text-align: center;
    line-height: 1.25;
  }

  .button.wrap {
    position: relative;
  }

  .button.wrap::before,
  .button:not(.wrap) > .layer::after {
    /* hidden bold copy: sets the size */
    content: attr(data-label);
    content: attr(data-label) / '';
    display: block;
    visibility: hidden;
    overflow: hidden;
    font-weight: 900;
  }

  .button:not(.wrap) > .layer::after {
    /* hidden bold copy: sets the size */
    height: 0;
  }

  .button.wrap > .layer {
    position: absolute;
    inset: 0;
    padding: inherit;
    container-type: size;
    display: grid;
    place-items: center; /* centers both ways */
    text-align: center; /* centers the two lines against each other when wrapped */
  }

  .button.wrap > .layer > span {
    white-space: nowrap;
  }

  .layer > span {
    font-weight: inherit;
  }

  .button.xs {
    font-size: 0.7rem;
  }

  .button.icon {
    text-align: left;
  }

  .button.hero-icon {
    grid-template-columns: 1fr !important;
    justify-items: center !important;
    gap: 0px;
    color: var(--disabled-color);
    transition: 0.3s ease;
  }

  .button.hero-icon > span {
    height: 100%;
    font-size: x-small;
    font-weight: 900;
    padding-top: 0px;
  }

  .button.icon {
    grid-template-columns: auto 1fr;
    padding: 0.1rem 0.3rem;
  }

  .button:not(:last-of-type) {
    border-right: 1px solid var(--border-color);
  }

  .button:not(:first-of-type) {
    border-left: 1px solid var(--border-color);
  }

  input {
    display: none;
  }

  input:checked + .button span {
    font-weight: 900;
    transition: 0.3s ease;
  }

  input:checked + .button {
    background-color: var(--border-color);
    color: var(--text-color);
    transition: 0.3s ease;
  }

  input:not(:checked) + .button:hover {
    filter: brightness(var(--base-hover-brightness));
    transition-duration: 0.2s;
  }

  /* Row taller than one line means some sizer wrapped, so every label breaks at its space */
  @container (min-height: 1.51lh) {
    .button.wrap > .layer > span {
      white-space: normal;
      width: min-content;
    }
  }
</style>
