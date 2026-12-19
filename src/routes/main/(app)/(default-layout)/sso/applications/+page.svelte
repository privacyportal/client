<script>
  import Button from '$lib/components/common/Button.svelte';
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Modal from '$lib/components/common/Modal.svelte';
  import Tag from '$lib/components/common/Tag.svelte';
  import { capitalize } from '$lib/modules/utils';
  import { sessionPlans } from '$lib/stores/account';
  import { applications as applicationsStore } from '$lib/stores/applications';
  import { onDestroy, onMount } from 'svelte';
  import ApplicationList from './ApplicationList.svelte';
  import NewApplication from './NewApplication.svelte';
  import { homeButton } from '$lib/stores/nav';

  const PRODUCT = 'sso';

  let newApplicationModalOpened = false;

  async function openNewApplicationModal() {
    newApplicationModalOpened = true;
  }

  onMount(() => {
    homeButton.set('/sso/authorized-apps');
  });

  onDestroy(() => {
    homeButton.set(null);
  });
</script>

<Modal bind:open={newApplicationModalOpened} header minWidth="300px" maxWidth="500px">
  <NewApplication handleClose={() => (newApplicationModalOpened = false)} />
</Modal>

<FlexContainer column padding="1rem" align_items="flex-start" justify_content="flex-start" gap="1rem">
  <FlexContainer wrap align_items="baseline" gap="0.2rem 0.7rem">
    <h1 style="display:inline-block;" class="no-margin oneline">SSO for Developers</h1>
    {#if $sessionPlans?.[PRODUCT]?.plan_dn}
      <a href={`/billing/${PRODUCT}`}>
        <Tag oneline backgroundColor={$sessionPlans[PRODUCT]?.color}>{capitalize($sessionPlans[PRODUCT].plan_dn)}</Tag>
      </a>
    {/if}
  </FlexContainer>
  <FlexContainer column padding="1rem" bgColor="var(--new-layer-color)" gap="0.5rem" rounded>
    <h4 class="no-margin">OAuth Applications</h4>
    <span class="sm">Easily register your applications for "Sign in with Privacy Portal".</span>

    <ApplicationList {openNewApplicationModal} />
    {#if $applicationsStore?.length === 0}
      <Button on:click={openNewApplicationModal} primary rounded><small>New Application</small></Button>
    {/if}
  </FlexContainer>
</FlexContainer>
