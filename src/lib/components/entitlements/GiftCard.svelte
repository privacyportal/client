<script>
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Button from '$lib/components/common/Button.svelte';

  import { redeemGiftCard } from '$lib/modules/requests';
  import { run } from '$lib/stores/billing';
  import Form from '../common/Form.svelte';
  import Input from '../common/Input.svelte';

  /** Reloads the billing data, which the page owns. Called after every action. */
  export let fetchBilling;

  let code = '';

  let busy = false;

  async function redeem() {
    const entered = code.trim();
    if (!entered) return;

    busy = true;
    // On failure the code stays in the field, so a typo is quick to fix.
    try {
      const outcome = await run(
        () => redeemGiftCard({ code: entered }),
        (r) => `Redeemed. You are on ${r?.plan ?? 'your new plan'}.`,
        fetchBilling
      );
      if (outcome) code = '';
    } finally {
      busy = false;
    }
  }
</script>

<Form on:submit={redeem}>
  <FlexContainer gap="0.5rem" align_items="center" wrap>
    <Input
      id="gift-code"
      wide
      bind:value={code}
      placeholder="Enter code"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck="false"
      mono
      required
      focus
    />
    <Button type="submit" padding="0px 1rem" primary rounded disabled={busy || !code.trim()}>
      {busy ? 'Checking' : 'Redeem'}
    </Button>
  </FlexContainer>
</Form>
