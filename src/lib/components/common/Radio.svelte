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
  export let padding = xs ? '0.1rem 0.3rem' : '0.3rem';

  let firstUpdate = true;

  $: if (selected !== undefined || !firstUpdate) {
    dispatch('change', { value: selected });
    firstUpdate = false;
  }
</script>

<GridContainer {height} {width} {margin} template_columns={`repeat(${options.length}, 1fr)`} rounded border nooverflow>
  {#each options as { value, label, icon, color, disabled }}
    {@const id = slugify(`${name ?? ''}-${label}`) }
    <input type="radio" {id} {name} {value} bind:group={selected} disabled={disabled} />
    <label class="button" for={id} class:icon={icon?.name} class:hero-icon={icon?.hero} style:--padding={padding} style:--bg-color={color ?? 'var(--base-color)'}>
      {#if icon?.name}
        {#await import(`../materialIcons/${icon.name}.svelte`)}
          <span></span>
        {:then Icon}
          <Icon.default {...icon?.opts} rounded disabled={selected !== value} />
        {:catch}
          <span></span>
        {/await}
      {/if}
      <span class="label" class:xs>{label}</span>
    </label>
  {/each}
</GridContainer>

<style>
  label {
    padding: var(--padding) !important;
  }

  .label {
    text-align: center;
    width: auto;
    font-size: 0.9rem;
  }

  .button.icon > .label {
    text-align: left;
  }

  .label.xs {
    font-size: 0.7rem;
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
  }

  .button.hero-icon {
    grid-template-columns: 1fr !important;
    justify-items: center !important;
    gap: 0px;
  }

  .button.hero-icon > span {
    font-size: x-small;
    font-weight: bold;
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

  input:checked + .button {
    filter: brightness(var(--base-selection-brightness));
  }
</style>
