<script>
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Radio from '$lib/components/common/Radio.svelte';
  import Billing from '$lib/components/entitlements/Billing.svelte';
  import { gotoPage } from '$lib/modules/routingUtils';

  const OPTIONS = [
    { icon: { name: 'MailIcon', hero: true, opts: { dimension: 'min(13vw, 30px)' } }, label: 'Mail Relay', value: 'core' },
    { icon: { name: 'PassKeyIcon', hero: true, opts: { dimension: 'min(13vw, 30px)' } }, label: 'Privacy Portal SSO', value: 'sso' },
  ]

  let product;
  $: selected = product;

  $: {
    if (!OPTIONS.some(o => o.value === $page.params.product)) {
      goto(`/billing/${OPTIONS[0].value}`);
    } else {
      product = $page.params.product;
    }
  }

  /**
   * A direct link from the marketing site: ?plan=pro&interval=year.
   * Passed on as plain strings; Billing checks each one against the account's
   * own plans and drops anything it does not recognise. Other params are ignored.
   */
  $: wanted = {
    plan: $page.url.searchParams.get('plan'),
    interval: $page.url.searchParams.get('interval'),
  };
</script>

<FlexContainer column padding="1rem" align_items="flex-start" justify_content="flex-start" gap="1rem">
  <h1 class="no-margin">Billing</h1>
  <Radio on:change={gotoPage(`/billing/${selected}`)}
    width="min(100%, 600px)"
    options={OPTIONS}
    padding="0.2rem 0.3rem 0.3rem 0.3rem"
    bind:selected={selected}
  />
  {#if product}
    <Billing {product} {wanted} />
  {/if}
</FlexContainer>