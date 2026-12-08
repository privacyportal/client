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
  import { linkSelection } from "$lib/modules/billing/catalog";

  export let product;
  /**
   * A direct link's ?plan= and ?interval=, as raw strings from the
   * URL. Checked by linkSelection against the loaded billing; whatever it does
   * not recognise is ignored.
   */
  export let wanted = {};

  let billing;
  let interval;
  let initialPlan = null;
  let giftCardModalOpened = false;
  let loading = true;

  /**
   * The link sets up the first view only. Every action reloads this component's
   * data, and re-applying the link then would undo what the user has since
   * picked. Switching product does not re-apply it either: it was for the
   * product it named.
   */
  let linkUsed = false;

  $: product && fetchBilling(product);

  function reset() {
    billing = undefined;
    interval = undefined;
    initialPlan = null;
    giftCardModalOpened = false;
  }

  async function fetchBilling(product) {
    loading = true;
    reset();
    try {
      const res = await getBilling({ product });
      billing = res.data;
      const link = linkUsed ? {} : linkSelection(billing, wanted);
      linkUsed = true;
      initialPlan = link.plan;
      interval = link.interval ?? (billing?.current?.interval === 'year' ? 'year' : 'month');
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
      <PlanPicker {billing} {fetchBilling} {initialPlan} bind:interval />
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