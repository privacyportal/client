<script context="module">
  let actionHandler = () => console.log('action button pressed');
  let printHandler = () => console.log('print button pressed');

  export function setNavActionHandler(handler) {
    actionHandler = handler;
  }

  export function setPrintHandler(handler) {
    printHandler = handler;
  }
</script>

<script>
  import { page } from '$app/stores';
  import CloseIcon from '$lib/components/materialIcons/CloseIcon.svelte';
  import ShareIcon from '$lib/components/materialIcons/ShareIcon.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Button from '$lib/components/common/Button.svelte';
  import Dropdown from '$lib/components/common/Dropdown.svelte';
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Modal from '$lib/components/common/Modal.svelte';
  import Tag from '$lib/components/common/Tag.svelte';
  import AppsIcon from '$lib/components/materialIcons/AppsIcon.svelte';
  import BackIcon from '$lib/components/materialIcons/BackIcon.svelte';
  import Burger from '$lib/components/svg/Burger.svelte';
  import Logo from '$lib/components/svg/Logo.svelte';
  import PersonIcon from '$lib/components/materialIcons/PersonIcon.svelte';
  import { LANDING_CLIENT_URL } from '$lib/modules/constants';
  import { gotoExt, gotoPage } from '$lib/modules/routingUtils';
  import { endSession, isDarkMode, isSignedInBasic, isSignedInUnlocked, session, sessionPlans } from '$lib/stores/account';
  import { headerButton, homeButton, navBackButton, navConfig } from '$lib/stores/nav';
  import { getContext, setContext } from 'svelte';
  import NavDrawer from '$lib/components/common/NavDrawer.svelte';
  import PrintIcon from '$lib/components/materialIcons/PrintIcon.svelte';
  import SettingsIcon from '$lib/components/materialIcons/SettingsIcon.svelte';
  import AddFilledIcon from '$lib/components/materialIcons/AddFilledIcon.svelte';

  let accountModalOpened;
  let appsModalOpened;
  let installInstructionsModalOpened;
  let drawerOpened;
  let isOffline = false;
  let canInstallApp = false;
  let deferredInstallPrompt;

  $: homeBtn = $homeButton || '/';

  const PAGES = [
    { url: '/mail-relay', icon: 'MailIcon', label: 'Mail Relay', product: 'core' },
    { url: '/file-sharing/sender', icon: 'LinkIcon', label: 'PDF Sharing' },
    { url: '/sso/authorized-apps', icon: 'PassKeyIcon', label: 'Privacy Portal SSO', product: 'sso' }
  ];

  setContext('nav-button-actions', {
    handleNavButtonAction: () => {
      actionHandler();
    },
    handlePrintButtonAction: () => {
      printHandler();
    }
  });

  const { handleNavButtonAction, handlePrintButtonAction } = getContext('nav-button-actions');

  function closeOnExit(next) {
    return () => {
      if (drawerOpened) drawerOpened = false;
      if (accountModalOpened) accountModalOpened = false;
      if (appsModalOpened) appsModalOpened = false;
      if (installInstructionsModalOpened) installInstructionsModalOpened = false;
      next();
    };
  }

  async function handleAppInstall() {
    if (deferredInstallPrompt) {
      // Show the install prompt
      deferredInstallPrompt.prompt();
      // wait for the user choice
      await deferredInstallPrompt.userChoice;
      // install prompt can only be called once
      deferredInstallPrompt = undefined;
      canInstallApp = false;
    }
  }

  $: emailLocalPart = $session?.email?.split('@')?.[0] || '';
</script>

<svelte:window
  on:offline={() => (isOffline = true)}
  on:onLine={() => (isOffline = false)}
  on:beforeinstallprompt|preventDefault={(e) => {
    deferredInstallPrompt = e;
    canInstallApp = true;
  }}
  on:appinstalled={() => {
    canInstallApp = false;
  }}
/>

<header class:login-screen={!$isSignedInUnlocked} class:dark-mode={$isDarkMode} class:full-width={$navConfig.fullWidth}>
  <Modal bind:open={accountModalOpened} minWidth="250px">
    <h5 class="no-margin oneline">{emailLocalPart}</h5>
    <p class="no-margin oneline">{$session?.email}</p>
    <div>
      <Tag backgroundColor={$sessionPlans?.core?.color || 'var(--primary-color)'}>{$sessionPlans?.core?.plan_dn || 'Basic Protection'}</Tag>
    </div>
    <hr class="divider" />
    <FlexContainer column gap="0.5rem">
      {#if $isSignedInBasic}
        <FlexContainer column rounded overflowhidden gap="1px">
          {#if $isSignedInUnlocked}
            <Button on:click={gotoPage('/account', { replaceState: false })} basic>Account</Button>
            <Button on:click={gotoPage('/settings/security', { replaceState: false })} basic>Security</Button>
            <Button on:click={gotoPage('/billing/core', { replaceState: false })} basic>Billing</Button>
          {/if}
          <Button on:click={gotoPage('/support', { replaceState: false })} basic>Get Help</Button>
        </FlexContainer>
      {/if}
      <Button on:click={closeOnExit(endSession)} primary rounded>Sign Out</Button>
    </FlexContainer>
  </Modal>
  <Modal bind:open={appsModalOpened} minWidth="250px">
    <FlexContainer column gap="0.5rem">
      <h5 class="no-margin">Go To</h5>
      <GridContainer template_columns="120px 120px" align_items="stretch" justify_items="stretch" gap="0.7rem">
        {#each PAGES as { url, icon, label, product }}
          {@const planConfig = product ? $sessionPlans?.[product] : undefined}
          <Button width="100%" height="120px" on:click={gotoPage(url, { replaceState: false })} border={$page.url.pathname === url} basic rounded>
            <FlexContainer column align_items="center" justify_content="center" color="inherit" padding="0.5rem" gap="0.5rem" relative>
              {#await import(`../materialIcons/${icon}.svelte`)}
                <AppsIcon dimension="30px" opacity="0" />
              {:then Icon}
                <Icon.default dimension="30px" color="var(--basic-text-color)" />
              {:catch}
                <AppsIcon dimension="30px" color="var(--basic-text-color)" opacity="0" />
              {/await}
              <span class="xs"><strong>{label}</strong></span>
              {#if planConfig?.plan && !planConfig?.default}
                <div class="plan-indicator">
                  <AddFilledIcon dimension="15px" color={planConfig?.color} />
                </div>
              {/if}
            </FlexContainer>
          </Button>
        {/each}
      </GridContainer>
    </FlexContainer>
  </Modal>
  <Modal bind:open={installInstructionsModalOpened} minWidth="250px">
    <FlexContainer align_items="center" justify_content="space-between" padding="0 0 1rem 0">
      <h4 class="no-margin">Install App (on iOS)</h4>
      <Button height="auto" on:click={() => (installInstructionsModalOpened = false)} blendin rounded>
        <CloseIcon dimension="25px" />
      </Button>
    </FlexContainer>
    <span class="sm">Get the full experience by installing the Privacy Portal app in two easy steps:</span>
    <ol>
      <li>
        <FlexContainer align_items="center" gap="0.5rem">
          <span>Tap on the browser Share button.</span>
          <ShareIcon dimension="18px" />
        </FlexContainer>
      </li>
      <li>
        <span>Then select "Add to Home Screen".</span>
      </li>
    </ol>
  </Modal>
  <NavDrawer bind:open={drawerOpened} mobile>
    {#if $isSignedInBasic}
      <FlexContainer column height="calc(100vh - 50px - 2rem)" padding="0 0 0.5rem 0" justify_content="space-between">
        <FlexContainer column gap="1.5rem">
          <FlexContainer column gap="0.5rem">
            <h5 class="no-margin">General Settings</h5>
            <FlexContainer column rounded border overflowhidden zeroFlexShrink gap="2px">
              {#if $isSignedInUnlocked}
                <Button on:click={closeOnExit(gotoPage('/account', { replaceState: false }))} flexgrow ascolumn align_items="flex-start">Account</Button>
                <Button on:click={closeOnExit(gotoPage('/settings/security', { replaceState: false }))} flexgrow ascolumn align_items="flex-start">Security</Button>
                <Button on:click={closeOnExit(gotoPage('/billing/core', { replaceState: false }))} flexgrow ascolumn align_items="flex-start">Billing</Button>
              {/if}
              <Button on:click={closeOnExit(gotoPage('/support', { replaceState: false }))} flexgrow ascolumn align_items="flex-start">Get Help</Button>
            </FlexContainer>
          </FlexContainer>

          {#if $isSignedInUnlocked}
            <FlexContainer column gap="0.5rem" padding="0 0 0 0rem">
              <h5 class="no-margin">Go To</h5>
              <FlexContainer column rounded border overflowhidden zeroFlexShrink gap="2px">
                {#each PAGES as { url, icon, label }}
                  <Button on:click={closeOnExit(gotoPage(url, { replaceState: false }))} flexgrow ascolumn align_items="flex-start">
                    <FlexContainer align_items="center" gap="0.5rem">
                      {#await import(`../materialIcons/${icon}.svelte`)}
                        <AppsIcon dimension="23px" opacity="0" />
                      {:then Icon}
                        <Icon.default dimension="23px" />
                      {:catch}
                        <AppsIcon dimension="23px" opacity="0" />
                      {/await}
                      <span>{label}</span>
                    </FlexContainer>
                  </Button>
                {/each}
              </FlexContainer>
            </FlexContainer>
          {/if}
        </FlexContainer>
        <FlexContainer column>
          <Button on:click={closeOnExit(endSession)} flexgrow primary rounded>Sign Out</Button>
        </FlexContainer>
      </FlexContainer>
    {:else}
      {#if !$session?.email}
        <h3>Links</h3>
        <FlexContainer column rounded border overflowhidden zeroFlexShrink gap="2px">
          <Button on:click={closeOnExit(gotoExt(`${LANDING_CLIENT_URL}`))} flexgrow ascolumn align_items="flex-start">Home</Button>
          <Button on:click={closeOnExit(gotoExt(`${LANDING_CLIENT_URL}/support`))} flexgrow ascolumn align_items="flex-start">Support</Button>
          <Button on:click={closeOnExit(gotoExt(`${LANDING_CLIENT_URL}/blog`))} flexgrow ascolumn align_items="flex-start">Blog</Button>
          <Button on:click={closeOnExit(gotoExt(`${LANDING_CLIENT_URL}/privacy`))} flexgrow ascolumn align_items="flex-start">Privacy Policy</Button>
        </FlexContainer>
        <br />
      {/if}
      {#if canInstallApp && deferredInstallPrompt}
        <FlexContainer column>
          <Button on:click={handleAppInstall} flexgrow primary light border rounded>Install App</Button>
        </FlexContainer>
        <br />
      {/if}
      {#if $session?.email}
        <FlexContainer column>
          <Button on:click={closeOnExit(endSession)} flexgrow primary rounded>Sign Out</Button>
        </FlexContainer>
      {/if}
    {/if}
  </NavDrawer>
  <div class="wrapper">
    <nav>
      <div class="nav-section mobile">
        <!-- used only on mobile -->
        {#if $navBackButton}
          <Button on:click={handleNavButtonAction} margin="0px 0px 0px -4px" padding="0px"><BackIcon /></Button>
        {:else}
          <Button on:click={() => (drawerOpened = true)} margin="0px" padding="0px 2px" blendin rounded>
            <Burger color={$isDarkMode ? 'var(--text-color)' : $navConfig.logoColor} />
          </Button>
        {/if}
      </div>
      <a class="nav-section" href={homeBtn} rel="home">
        <Logo on:click={gotoPage(homeBtn)} dimension="34" color={isOffline ? 'var(--disabled-color)' : $navConfig.logoColor} opacity={'1'} />
        <span class="brand-name no-wrap no-mobile">Privacy Portal</span>
      </a>
      <div class="nav-section">
        {#if !$session?.email}
          <FlexContainer width="100%" align_items="center" justify_content="flex-end" nomobile gap="1rem">
            {#if $navConfig.showPrintButton}
              <Button on:click={handlePrintButtonAction} width="auto" height="auto" padding="0.2rem 0.3rem" light border rounded>
                <FlexContainer align_items="center" gap="0.2rem">
                  <PrintIcon dimension="16px" />
                  <span class="sm">Print</span>
                </FlexContainer>
              </Button>
            {:else}
              <a href={`${LANDING_CLIENT_URL}`}><span>Home</span></a>
              <a href={`${LANDING_CLIENT_URL}/support`}><span>Support</span></a>
              <a href={`${LANDING_CLIENT_URL}/blog`}><span>Blog</span></a>
              <a href={`${LANDING_CLIENT_URL}/privacy`}><span>Privacy</span></a>
            {/if}
            {#if canInstallApp && deferredInstallPrompt}
              <Button on:click={handleAppInstall} width="auto" height="auto" padding="0.2rem 0.3rem" primary light border rounded>
                <span class="sm">Install App</span>
              </Button>
            {:else}
              <Button on:click={() => (installInstructionsModalOpened = true)} globalClass={['ios-browser']} width="auto" height="auto" padding="0.2rem 0.3rem" primary light border rounded>
                <span class="sm">Install App</span>
              </Button>
            {/if}
          </FlexContainer>

          <FlexContainer width="100%" align_items="center" justify_content="flex-end" gap="0.5rem" onlymobile>
            {#if $navConfig.showPrintButton}
              <Button on:click={handlePrintButtonAction} width="auto" height="auto" padding="0.2rem" light border rounded>
                <FlexContainer align_items="center" gap="0.2rem">
                  <PrintIcon dimension="16px" />
                </FlexContainer>
              </Button>
            {/if}
            {#if canInstallApp && deferredInstallPrompt}
              <Button on:click={handleAppInstall} height="auto" padding="0.2rem 0" flexgrow primary light border rounded>
                <span class="sm">Install App</span>
              </Button>
            {:else}
              <Button on:click={() => (installInstructionsModalOpened = true)} globalClass={['ios-browser']} height="auto" padding="0.2rem 0" flexgrow primary light border rounded>
                <span class="sm">Install App</span>
              </Button>
            {/if}
          </FlexContainer>
        {:else}
          <div class="menu-group no-mobile" />
        {/if}
        <div class="menu-group">
          {#if $session?.email}
            {#if $navConfig.showPrintButton}
              <Button on:click={handlePrintButtonAction} height="28px" margin="0px" padding="0px 0.3rem" border rounded mobile>
                <FlexContainer align_items="center" gap="0.2rem">
                  <PrintIcon dimension="24px" />
                  <span>Print</span>
                </FlexContainer>
              </Button>
            {/if}
            {#if $headerButton?.url}
              <Button on:click={gotoPage($headerButton.url, { replaceState: false })} height="28px" margin="0px" padding="1px" border rounded mobile>
                <FlexContainer align_items="center" gap="0.2rem">
                  <SettingsIcon dimension="22px" />
                  <!-- <span class="xs no-mobile"><strong>Settings</strong></span> -->
                </FlexContainer>
              </Button>
            {/if}
            {#if $isSignedInUnlocked}
              <Button on:click={() => (appsModalOpened = true)} height="28px" margin="0px" padding="0" border rounded mobile>
                <AppsIcon dimension="24px" />
              </Button>
            {/if}
            <Button on:click={() => (accountModalOpened = true)} height="28px" margin="0px" padding="0" border rounded mobile>
              <PersonIcon dimension="24px" />
            </Button>
            {#if $navConfig.showPrintButton}
              <Button on:click={handlePrintButtonAction} height="34px" margin="0px" padding="0px 0.3rem" border rounded noMobile>
                <FlexContainer align_items="center" gap="0.2rem">
                  <PrintIcon dimension="24px" />
                  <span>Print</span>
                </FlexContainer>
              </Button>
            {/if}
            {#if $isSignedInUnlocked}
              {#if $headerButton?.url}
                <Button on:click={gotoPage($headerButton.url, { replaceState: false })} height="34px" margin="0px" padding="0px 0.3rem" border rounded noMobile>
                  <FlexContainer align_items="center" gap="0.2rem">
                    <SettingsIcon dimension="24px" />
                    <span class="xs"><strong>{$headerButton.name || ''}<br />Settings</strong></span>
                  </FlexContainer>
                </Button>
              {/if}
              <Dropdown height="34px" width="calc(240px + 2.4rem)" noMobile>
                <AppsIcon dimension="24px" slot="title" />
                <FlexContainer column gap="0.5rem">
                  <GridContainer template_columns="120px 120px" align_items="stretch" justify_items="stretch" gap="0.7rem">
                    {#each PAGES as { url, icon, label, product }}
                      {@const planConfig = product ? $sessionPlans?.[product] : undefined}
                      <Button width="100%" height="120px" on:click={gotoPage(url, { replaceState: false })} border={$page.url.pathname === url} basic rounded>
                        <FlexContainer column align_items="center" justify_content="center" color="inherit" padding="0.5rem" gap="0.5rem" relative>
                          {#await import(`../materialIcons/${icon}.svelte`)}
                            <AppsIcon dimension="30px" opacity="0" />
                          {:then Icon}
                            <Icon.default dimension="30px" color="var(--basic-text-color)" />
                          {:catch}
                            <AppsIcon dimension="30px" color="var(--basic-text-color)" opacity="0" />
                          {/await}
                          <span class="xs"><strong>{label}</strong></span>
                          {#if planConfig?.plan && !planConfig?.default}
                            <div class="plan-indicator">
                              <AddFilledIcon dimension="15px" color={planConfig?.color} />
                            </div>
                          {/if}
                        </FlexContainer>
                      </Button>
                    {/each}
                  </GridContainer>
                </FlexContainer>
              </Dropdown>
            {/if}
            <Dropdown height="34px" noMobile>
              <PersonIcon dimension="24px" slot="title" />
              <h5 class="no-margin oneline">{emailLocalPart}</h5>
              <p class="no-margin oneline">{$session?.email}</p>
              <div>
                <Tag margin="0.3rem 0 0 0" backgroundColor={$sessionPlans?.core?.color || 'var(--primary-color)'}>{$sessionPlans?.core?.plan_dn || 'Basic Protection'}</Tag>
              </div>
              <hr class="divider" />
              <FlexContainer column gap="0.5rem">
                {#if $isSignedInBasic}
                  <FlexContainer column rounded overflowhidden gap="1px">
                    {#if $isSignedInUnlocked}
                      <Button on:click={gotoPage('/account', { replaceState: false })} basic>Account</Button>
                      <Button on:click={gotoPage('/settings/security', { replaceState: false })} basic>Security</Button>
                      <Button on:click={gotoPage('/billing/core', { replaceState: false })} basic>Billing</Button>
                    {/if}
                    <Button on:click={gotoPage('/support', { replaceState: false })} basic>Get Help</Button>
                  </FlexContainer>
                {/if}
                <Button on:click={endSession} primary rounded>Sign Out</Button>
              </FlexContainer>
            </Dropdown>
          {/if}
        </div>
      </div>
    </nav>
  </div>
</header>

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

  header.login-screen > .wrapper {
    max-width: 100%;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  nav {
    height: 50px;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
    width: 100%;
    display: grid;
    grid-template-columns: 0px 20% 80%;
    justify-items: start;
  }

  nav > .nav-section:last-child {
    justify-self: stretch;
    justify-content: space-between;
    grid-column: 3;
  }

  .nav-section {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
  }

  .menu-group {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 0.5rem;
  }

  header .brand-name {
    font-weight: 400;
    font-size: 1.17rem;
    letter-spacing: 0px;
  }

  header a {
    color: var(--text-color);
  }

  a:hover {
    text-decoration: none;
  }

  ol {
    font-size: small;
    line-height: 200%;
  }

  .plan-indicator {
    position: absolute;
    top: 0.2rem;
    right: 1.7rem;
  }

  @media screen and (max-width: 979px) {
    nav {
      grid-template-columns: 40% 20% 40%;
    }

    nav > .nav-section:nth-child(2):not(:last-child) {
      grid-column: 2;
      justify-self: center;
    }

    nav > .nav-section:last-child {
      justify-self: end;
    }
  }
</style>
