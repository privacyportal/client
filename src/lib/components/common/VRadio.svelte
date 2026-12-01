<script>
  import { createEventDispatcher } from "svelte";
  import FlexContainer from "./FlexContainer.svelte";
  import { randomUUID } from "@privacyportal/client-e2ee";

  const dispatch = createEventDispatcher();

  export let width = undefined;
  export let margin = undefined;
  export let options;
  export let selected = options?.[0]?.value;
  export let bgColor = 'var(--basic-color)';
  
  const UUID = randomUUID();
  let firstUpdate = true;

  $: if (selected !== undefined || !firstUpdate) {
    dispatch('change', { value: selected });
    firstUpdate = false;
  }
</script>

<FlexContainer {width} {margin} {bgColor} column rounded border nooverflow>
  {#each options as { value, label, description, disabled }, index}
    <input type="radio" id={`${UUID}_${index}`} {value} {disabled} bind:group={selected} />
    <label for={`${UUID}_${index}`} class="button" class:disabled class:selected={value === selected}>
      <FlexContainer column {bgColor} width='100%' padding="0.5rem" gap="0.3rem" align_items="flex-start">
        <span class="sm start"><strong>{label}</strong></span>
        {#if description}
          <span class="xs start">{description}</span>
        {/if}
      </FlexContainer>
    </label>
  {/each}
</FlexContainer>

<style>
  input {
    display: none;
  }

  .button {
    --padding: 0.7rem !important;
    flex-direction: column;
    gap: 0rem;
    border-style: solid;
    border-color: transparent;
    border-top-width: 0px;
    border-right-width: 0px;
    border-bottom-width: 0px;
    border-left-width: 0.5rem;
  }

  .button.selected {
    border-color: var(--primary-color) !important;
    background-color: var(--new-layer-color);
  }

  .button:not(.selected):not(.disabled):hover {
    border-color: var(--new-layer-x2-color);
    transition-duration: 0.2s;
    cursor: pointer;
  }
</style>