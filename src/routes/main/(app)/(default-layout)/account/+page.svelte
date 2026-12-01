<script>
  import Button from '$lib/components/common/Button.svelte';
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import GridContainer from '$lib/components/common/GridContainer.svelte';
  import Modal from '$lib/components/common/Modal.svelte';
  import Billing from '$lib/components/entitlements/Billing.svelte';
  import AnnouncementIcon from '$lib/components/materialIcons/AnnouncementIcon.svelte';
  import CloseIcon from '$lib/components/materialIcons/CloseIcon.svelte';
  import { deleteAccount } from '$lib/modules/requests';
  import DataExport from './DataExport.svelte';
  import E2EEncryption from './E2EEncryption.svelte';
  import EmailSubscriptions from './EmailSubscriptions.svelte';
  import Preferences from './Preferences.svelte';
  import PrimaryEmailAddress from './PrimaryEmailAddress.svelte';

  let deleting = false;
  let deletionModalOpened = false;

  async function handleDeleteAccount(withConfirmation = false) {
    if (withConfirmation && !confirm('Are you sure you want to delete your account?')) return;

    try {
      deleting = true;
      await deleteAccount();
    } finally {
      deleting = false;
    }
  }
</script>

<Modal bind:open={deletionModalOpened} maxWidth="500px" header>
  <FlexContainer column gap="0.7rem">
    <FlexContainer align_items="center" justify_content="space-between">
      <h4 class="no-margin">Account Deletion Confirmation</h4>
      <Button height="auto" on:click={() => (deletionModalOpened = false)} blendin rounded>
        <CloseIcon dimension="25px" />
      </Button>
    </FlexContainer>
    <span><small>Deleting your account completely wipes any reference to your personal email address from our services.</small></span>
    <FlexContainer column gap="0.5rem">
      <Button on:click={() => handleDeleteAccount()} disabled={deleting} danger rounded flexgrow>Delete Account</Button>
    </FlexContainer>
    <GridContainer template_columns="18px auto" align_items="center" margin="0 0 0 0" gap="0.5rem">
      <AnnouncementIcon color="var(--icon-color)" dimension="18px" />
      <span class="note">Your personal email address could stay up to 30 days in database backups post account deletion.</span>
    </GridContainer>
  </FlexContainer>
</Modal>

<FlexContainer column padding="1rem" align_items="flex-start" justify_content="flex-start" gap="1rem">
  <h1 class="no-margin">Account</h1>
  <FlexContainer column padding="1rem" bgColor="var(--new-layer-color)" gap="0.5rem" rounded>
    <PrimaryEmailAddress />
  </FlexContainer>
  <E2EEncryption />
  <Preferences />
  <EmailSubscriptions />
  <DataExport />
  <FlexContainer column padding="1rem" bgColor="var(--new-layer-color)" gap="0.5rem" rounded>
    <FlexContainer column gap="1rem">
      <h4 class="no-margin danger">Delete account</h4>
      <span class="sm">Account deletion allows you to completely wipe any reference to your personal email address from our services.</span>
      <Button on:click={() => (deletionModalOpened = true)} disabled={deleting} danger rounded flexgrow>Delete Account</Button>
      <GridContainer template_columns="18px auto" align_items="center" margin="0 0 0 0" gap="0.5rem">
        <AnnouncementIcon color="var(--icon-color)" dimension="18px" />
        <span class="note">All account deletions are permanent and cannot be reverted.</span>
      </GridContainer>
    </FlexContainer>
  </FlexContainer>
</FlexContainer>
