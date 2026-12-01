<script>
  import GridContainer from "$lib/components/common/GridContainer.svelte";
  import FlexContainer from "$lib/components/common/FlexContainer.svelte";
  import Button from "$lib/components/common/Button.svelte";
  import Modal from "$lib/components/common/Modal.svelte";
  import RedeemGiftCardIcon from "$lib/components/materialIcons/RedeemGiftCardIcon.svelte";
  import CloseIcon from "$lib/components/materialIcons/CloseIcon.svelte";

  import CurrentPlan from "./CurrentPlan.svelte";
  import UsageMeters from "./UsageMeters.svelte";
  import PlanPicker from "./PlanPicker.svelte";
  import GiftCard from "./GiftCard.svelte";
  import PendingPayment from "./PendingPayment.svelte";

  import { getBilling } from "$lib/modules/requests";
  import { displayError } from "$lib/modules/errors";

  export let product;
  let billing;
  let interval;
  let giftCardModalOpened = false;
  let loading = true;

  $: product && fetchBilling(product);

  function reset() {
    billing = undefined;
    interval = undefined;
    giftCardModalOpened = false;
  }

  async function fetchBilling(product) {
    loading = true;
    reset();
    try {
      const res = await getBilling({ product });
      billing = res.data;
      interval = billing?.current?.interval === 'year' ? 'year' : 'month';
    } catch (err) {
      displayError(err);
    } finally {
      loading = false;
    }
  }
</script>

{#if loading}
  <span>Loading...</span>
{:else}
  <Modal bind:open={giftCardModalOpened} header minWidth="300px" maxWidth="500px">
    <FlexContainer column gap="0.7rem">
      <FlexContainer align_items="center" justify_content="space-between">
        <h4 class="no-margin">Redeem a gift card</h4>
        <Button height="auto" on:click={() => (giftCardModalOpened = false)} blendin rounded>
          <CloseIcon dimension="25px" />
        </Button>
      </FlexContainer>
      <span><small>The card decides the plan and how much time it adds, so the code is all we need.</small></span>
      <GiftCard {fetchBilling} />
    </FlexContainer>
  </Modal>

  <GridContainer template_columns="1fr 2fr" mobile_template_columns="1fr" gap="1rem" nooverflow zeroFlexShrink>
    <FlexContainer globalClass={['dividers']} column bgColor="var(--new-layer-color)" rounded gap="0rem" overflowhidden zeroFlexShrink>
      <CurrentPlan {billing} {fetchBilling} />
      <FlexContainer align_items="flex-end" padding="0px 1rem 1rem 1rem">
        <Button on:click={() => (giftCardModalOpened = true)} height="28px" width="auto" margin="0px" padding="0.3rem" border xsmall rounded>
          <RedeemGiftCardIcon dimension="20px" /> Redeem Gift Card
        </Button>
      </FlexContainer>
      <UsageMeters
        usage={billing.usage}
        period={billing.usage_period}
        featureMeta={billing.feature_meta}
      />
    </FlexContainer>
    <FlexContainer globalClass={['dividers']} column rounded gap="1rem" overflowhidden zeroFlexShrink>
      {#if billing.pending}
        <PendingPayment pending={billing.pending} plans={billing.plans} />
      {/if}
      <PlanPicker {billing} {fetchBilling} bind:interval />
    </FlexContainer>
  </GridContainer>
{/if}

<style>
  :global(.dividers > *:not(:last-child):not(:first-child) ) {
    border-bottom: 1px;
    border-bottom-color: var(--transparent-border-color);
    border-bottom-style: solid;
  }
</style>