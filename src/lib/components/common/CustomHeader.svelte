<script>
  import { isDarkMode, isSignedInUnlocked } from '$lib/stores/account';
  import { navConfig } from '$lib/stores/nav';
  import Header from './Header.svelte';
</script>

{#if !$isSignedInUnlocked}
  <!-- Fallback to normal header in case we're not signed in -->
  <Header />
{:else}
  <header class:dark-mode={$isDarkMode} class:full-width={$navConfig.fullWidth}>
    <div class="wrapper">
      <nav>
        <div>
          <slot name="left" />
        </div>
        <div>
          <slot name="center" />
        </div>
        <div>
          <slot name="right" />
        </div>
      </nav>
    </div>
  </header>
{/if}

<style>
  header {
    width: 100%;
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
  }

  header > .wrapper {
    max-width: 960px;
    margin-left: auto;
    margin-right: auto;
    background-color: var(--base-color);
    box-shadow: inset 0 -1px 0 var(--base-border-color);
  }

  header.full-width > .wrapper {
    max-width: 100%;
  }

  nav {
    height: 50px;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
    width: 100%;
    display: grid;
    grid-template-columns: 40% 20% 40%;
    justify-items: start;
  }

  nav > * {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
  }

  nav > *:nth-child(2):not(:last-child) {
    grid-column: 2;
    justify-self: center;
  }

  nav > *:last-child {
    justify-self: end;
  }
</style>
