<script>
  import { onMount } from 'svelte';
  import { invalidateAll } from '$app/navigation';

  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Button from '$lib/components/common/Button.svelte';
  import Section from '$lib/components/common/Section.svelte';
  import QrCode from '$lib/components/common/QrCode.svelte';

  import AnnouncementIcon from '$lib/components/materialIcons/AnnouncementIcon.svelte';
  import CopyIcon from '$lib/components/materialIcons/CopyIcon.svelte';

  import { baseUnits, money, dayTime, fromNow, count } from '$lib/modules/billing/format';
  import { writeValueToClipboard } from '$lib/modules/utils';

  export let pending;
  export let plans;

  $: planName = plans.find((p) => p.plan === pending.plan)?.display_name ?? pending.plan;

  /**
   * The amount to send, rendered from the server's BigInt base units against
   * the `decimals` that travels with them. Never recomputed from the USD price
   * and a rate: the quote was locked when the intent was created, and a token
   * price that has moved since must not change the number on this screen.
   */
  $: amount = baseUnits(pending.amount_base_units, pending.decimals);

  /**
   * What the QR code holds, for paying from a phone wallet. Bitcoin (BIP 21)
   * and Monero have payment links wallets agree on, so those carry the amount
   * too. Tokens (USDC, USDT, DAI) have no link wallets read reliably, and a
   * wrong one could pre-fill the wrong coin, so their code holds the address
   * alone and the amount is entered from the screen.
   */
  const PAYMENT_LINK = {
    'BTC:bitcoin': (address, amount) => `bitcoin:${address}?amount=${amount}`,
    'XMR:monero': (address, amount) => `monero:${address}?tx_amount=${amount}`
  };
  $: link = PAYMENT_LINK[`${pending.currency?.toUpperCase()}:${pending.chain}`];
  $: withAmount = Boolean(link && amount);
  let url = '';
  $: url = !pending.deposit_address ? '' : withAmount ? link(pending.deposit_address, amount) : pending.deposit_address;

  let copied = false;
  let copyTimeout;

  let ticker = Date.now();

  $: expired = pending.expires_at != null && pending.expires_at <= ticker;

  async function copyToClipboard() {
    clearTimeout(copyTimeout);
    writeValueToClipboard(pending.deposit_address);
    copied = true;
    copyTimeout = setTimeout(() => {
      copied = false;
    }, 3000);
  }
  /**
   * Poll while a payment is outstanding.
   *
   * invalidateAll re-runs the browser's own load, so this is a real
   * conditional request: the service answers `private, no-cache` with a strong
   * ETag, the browser revalidates, and an unchanged poll is a 304 with no
   * payload. Polling pauses when the tab is hidden and stops on unmount, which
   * is the moment the scanner credits the deposit and the intent leaves the
   * payload.
   */
  onMount(() => {
    const id = setInterval(() => {
      ticker = Date.now();
      if (document.visibilityState === 'visible') invalidateAll();
    }, 15_000);
    return () => clearInterval(id);
  });
</script>

<Section globalClass={["action"]} align_items="start" margin="2rem 0;" gap="0.5rem" bgColor="var(--new-layer-color)" padding="1rem 1rem" border rounded aria-labelledby="offer-heading">
  {#if pending.kind === 'crypto_intent'}
    <h3 id="pending-heading" class="no-margin">Waiting for your payment</h3>
    <FlexContainer column margin="0.5rem 0 0 0" gap="0.5rem">
      <span class="sm">
        {count(pending.months)} month{pending.months === 1 ? '' : 's'} of {planName}, reserved for
        you. Access starts once the network confirms the transfer.
      </span>

      {#if expired}
        <span class="sm">
          This payment window has closed. Start a new purchase below. If you already sent funds,
          contact support with your transaction hash and we will credit it.
        </span>
      {:else}
        <GridContainer template_columns="1fr 2fr" mobile_template_columns="1fr" padding="0 0 0.5rem 0" gap="2rem 3rem">
          {#if url}
            <FlexContainer column align_items="center">
              <div id="qr-code">
                <FlexContainer column align_items="center" justify_content="center" textCentered gap="0.3rem">
                  <QrCode bind:value={url} />

                  <span class="sm muted">
                    {withAmount
                      ? 'Scan with your wallet. The address and amount are both in the code.'
                      : 'Scan with your wallet for the address, then enter the amount shown above.'}
                  </span>
                </FlexContainer>
              </div>
            </FlexContainer>
          {/if}

          <FlexContainer column justify_content="center">
            <GridContainer
              template_columns="minmax(7rem, max-content) auto"
              align_items="center"
              justify_items="stretch"
              margin="0"
              padding="0.5rem 0"
              gap="0.3rem 1rem"
            >
              <span class="sm muted"><strong>Send exactly</strong></span>
              <FlexContainer globalClass={['btn-height']} bgColor="var(--down-layer-color)" align_items="center" padding="0.3rem 1rem" rounded>
                <span class="sm">
                  {#if amount}
                    <span class="mono big">{amount}</span>
                    <span class="unit">{pending.currency?.toUpperCase()}</span>
                    {#if pending.amount_usd_cents}
                      <span class="muted">about {money(pending.amount_usd_cents)}</span>
                    {/if}
                  {:else}
                    <span class="muted">Amount unavailable. Contact support before sending anything.</span>
                  {/if}
                </span>
              </FlexContainer>

              <span class="sm muted"><strong>On network</strong></span>
              <FlexContainer globalClass={['btn-height']} bgColor="var(--down-layer-color)" align_items="center" padding="0.3rem 1rem" rounded>
                <span>{pending.chain}</span>
              </FlexContainer>

              <span class="sm muted"><strong>To address</strong></span>
              {#if pending.deposit_address}
                <Button width="100%" on:click={copyToClipboard} padding="0px 0.5rem" margin="0px" rounded>
                  <GridContainer height="35px" width="100%" template_columns="1fr auto" align_items="center" justify_items="flex-start" padding="0.3rem 0.5rem" gap="0.1rem">
                    <code class="oneline mono" style:--text-length={(pending.deposit_address || '-').length}>{pending.deposit_address || '-'}</code>
                    {#if copied}
                      <span class="note">copied</span>
                    {:else}
                      <CopyIcon dimension="16px" />
                    {/if}
                  </GridContainer>
                </Button>
              {:else}
                <FlexContainer globalClass={['btn-height']} bgColor="var(--down-layer-color)" align_items="center" padding="0.3rem 1rem" rounded>
                  <span class="sm">
                    This address can no longer be shown. Contact support to finish this payment.
                  </span>
                </FlexContainer>
              {/if}

              {#if pending.expires_at}
                <span class="sm muted"><strong>Send by</strong></span>
                <FlexContainer globalClass={['btn-height']} bgColor="var(--down-layer-color)" align_items="center" padding="0.3rem 1rem" rounded>
                  <span>
                    {dayTime(pending.expires_at)}
                    <span class="muted">({fromNow(pending.expires_at, ticker)})</span>
                  </span>
                </FlexContainer>
              {/if}
            </GridContainer>
          </FlexContainer>
        </GridContainer>

        <span class="sm">
          Send the full amount in one transfer from a wallet you control. This address is used once,
          for this purchase only.
          {#if pending.min_confirmations}
            We credit your account after {count(pending.min_confirmations)} network confirmation{pending.min_confirmations ===
            1
              ? ''
              : 's'}, so expect a short wait after you send.
          {/if}
          {#if pending.locked_rate_usd_cents_per_month}
            Your rate of {money(pending.locked_rate_usd_cents_per_month)} per month is locked for
            this payment and will not change while you send.
          {/if}
        </span>
        <GridContainer template_columns="18px auto" align_items="center" margin="0.5rem 0 0 0" gap="0.5rem">
          <AnnouncementIcon color="var(--icon-color)" dimension="18px" />
          <span class="note">This page updates itself. You can close it and come back.</span>
        </GridContainer>
      {/if}
    </FlexContainer>
  {:else}
    <h3 id="pending-heading" class="no-margin">Finish your payment</h3>
    <FlexContainer column margin="0.5rem 0 0 0" gap="0.5rem">
      <span class="sm">
        Your {planName} subscription is set up but the card payment was not completed, so it is not
        active yet.
      </span>
      <span class="sm muted">
        Complete the payment with your provider to start the plan. If you closed the payment window,
        start the plan again below and you will be asked for your card once more.
      </span>
    </FlexContainer>
  {/if}
</Section>

<style>
  :global(.action) {
    /* border-left: 4px solid var(--info-color); */
    border-color: var(--info-color) !important;
    border-width: 2px !important;
  }

  :global(.btn-height) {
    min-height: 35px !important;
  }

  #qr-code {
    width: 100%;
    max-width: 300px;
  }

  .muted {
    color: var(--disabled-color) !important;
  }

  .big {
    font-size: large;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  .unit {
    font-weight: 560;
  }
</style>