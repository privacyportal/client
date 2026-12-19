<script>
  import { page } from '$app/stores';
  import Button from '$lib/components/common/Button.svelte';
  import FlexContainer from '$lib/components/common/FlexContainer.svelte';
  import Form from '$lib/components/common/Form.svelte';
  import Input from '$lib/components/common/Input.svelte';
  import POW from '$lib/components/common/POW.svelte';
  import Section from '$lib/components/common/Section.svelte';
  import Logo from '$lib/components/svg/Logo.svelte';
  import { base64ToBuffer, bufferToBase64, clearBuffer } from '$lib/modules/auth';
  import { LANDING_CLIENT_URL } from '$lib/modules/constants';
  import { addE2EEKeyWithPasskey_PreAuthenticated, unwrapMasterKeyWithPasskey, unwrapMasterKeyWithPassword } from '$lib/modules/crypto/e2eeUtil';
  import { displayError } from '$lib/modules/errors';
  import { recoverAccount, recoverAccountChallenge, requestAccountRecoveryCode, resendCode, signIn, signInChallenge, signUp, signUpChallenge, verifyEmail } from '$lib/modules/requests';
  import { e2eeMasterKey, isDarkMode, session, storeMasterKey, loadingE2EEMasterKey, e2eePwdMkey } from '$lib/stores/account';
  import { showSnackbar } from '$lib/stores/snackbar';
  import InfoIcon from '../materialIcons/InfoIcon.svelte';
  import GridContainer from './GridContainer.svelte';

  export let allowSignUp = true;
  export let headerHeight = '50px';
  let email;
  let invitationCode;
  let code;
  let totpToken;
  let showSignIn = $page.url.pathname !== '/signup';
  let showAccountRecoveryButton = false;
  let showAccountRecovery = false;
  let showRecoveryForm = false;
  let showTOTP = false;
  let loading = false;
  let clientId = $page.url.searchParams.get('client_id');
  let powChallenge;
  let powResult;
  let password;
  let e2eePasskeyCandidate;
  let shouldSetupPasskey;

  $: isOAuth = $page.url.pathname === '/oauth/authorize' && clientId;

  async function handleCodeVerification() {
    loading = true;
    try {
      const res = await verifyEmail({ code });

      console.log(res, res.headers);
    } catch (err) {
      /* do nothing */
      console.error(err);
    } finally {
      loading = false;
    }
  }

  async function handleResendCode() {
    loading = true;
    try {
      await resendCode();
      console.log('code successfully re-sent');
      showSnackbar({ text: 'code successfully resent.' });
    } catch (err) {
      /* do nothing */
      console.error(err);
      displayError(err);
    } finally {
      loading = false;
    }
  }

  async function createCredential(options) {
    const credentialCreationOptions = options;
    credentialCreationOptions.challenge = base64ToBuffer(credentialCreationOptions.challenge);
    credentialCreationOptions.user.id = base64ToBuffer(credentialCreationOptions.user.id);

    console.log(credentialCreationOptions);
    return await navigator.credentials.create({
      publicKey: credentialCreationOptions
    });
  }

  function serializeCredential(credential) {
    return {
      id: credential.id,
      rawId: bufferToBase64(credential.rawId),
      response: {
        clientDataJSON: bufferToBase64(credential.response.clientDataJSON),
        attestationObject: bufferToBase64(credential.response.attestationObject)
      },
      ...(credential.getClientExtensionResults()?.prf?.enabled && { prf: true })
    };
  }

  async function handleSignUp(_, { isVerified } = {}) {
    loading = true;
    try {
      const { pow_challenge, data } = await signUpChallenge({ email, invitationCode }, { ...(powResult && { extraHeaders: { powResponse: powResult } }) }).catch((err) => {
        // intercept pow_challenge
        if (err?.body?.data?.pow_challenge) return { pow_challenge: err.body.data.pow_challenge };

        // handle all other errors normally
        showSnackbar({ text: err.message, type: 'error' });
        powChallenge = undefined;
        powResult = undefined;
        throw err;
      });

      if (pow_challenge) {
        // wait for pow to be computed
        powChallenge = pow_challenge;
      } else {
        const credential = await createCredential(data.options);
        console.log(credential);

        const res = await signUp({
          credential: serializeCredential(credential),
          token: data.token
        });

        console.log(res, res.headers);
      }
    } catch (err) {
      /* do nothing */
      console.error(err);
    } finally {
      if (isVerified) {
        loading = false;
        powChallenge = undefined;
        powResult = undefined;
      } else if (!powChallenge) {
        loading = false;
      }
    }
  }

  async function handlePOWVerificationFailed(e) {
    console.log('handlePOWVerificationFailed::e.detail.powResult:', e.detail.powResult);
    powResult = undefined;
    loading = false;
  }

  async function handlePOWVerified(e) {
    console.log('handlePOWVerified::e.detail.powResult:', e.detail.powResult);
    powResult = btoa(JSON.stringify(e.detail.powResult));
    // continue signup
    await handleSignUp(undefined, { isVerified: true });
  }

  async function handleRecoverAccount() {
    loading = true;
    try {
      await requestAccountRecoveryCode({ email });
      showRecoveryForm = true;
    } catch (err) {
      console.error(err);
      if (err?.body?.data?.accept_code) {
        showRecoveryForm = true;
      }
      showSnackbar({ text: err.message });
    } finally {
      loading = false;
    }
  }

  async function handleSubmitRecoveryCode() {
    loading = true;
    try {
      const { data } = await recoverAccountChallenge({ email, code, ...(totpToken && { totp_token: totpToken }) });

      const credential = await createCredential(data.attestation_opts);
      console.log('credential:', credential);

      const res = await recoverAccount({
        email,
        credential: serializeCredential(credential)
      });

      console.log(res, res.headers);
    } catch (err) {
      console.error(err);
      if (err?.body?.data?.totp_required) {
        showTOTP = true;
      } else {
        showSnackbar({ text: err.message });
        code = undefined;
        totpToken = undefined;
      }
    } finally {
      loading = false;
    }
  }

  function toggleShowSignIn() {
    showSignIn = !showSignIn;
  }

  function toggleAccountRecovery() {
    showAccountRecovery = !showAccountRecovery;
  }

  async function handleSignIn() {
    loading = true;
    try {
      const { data } = await signInChallenge();

      console.log('data:', data);

      const credentialRequestOptions = data.options;
      credentialRequestOptions.challenge = base64ToBuffer(credentialRequestOptions.challenge);

      if (credentialRequestOptions?.extensions?.prf) {
        const { prf } = credentialRequestOptions.extensions;
        if (prf?.eval?.first) prf.eval.first = base64ToBuffer(prf.eval.first);
        if (prf?.eval?.second) prf.eval.second = base64ToBuffer(prf.eval.second);
      }

      console.log(credentialRequestOptions);
      const credential = await navigator.credentials.get({
        publicKey: credentialRequestOptions
      });

      console.log(credential);

      const res = await signIn({
        credential: {
          id: credential.id,
          rawId: bufferToBase64(credential.rawId),
          response: {
            authenticatorData: bufferToBase64(credential.response.authenticatorData),
            clientDataJSON: bufferToBase64(credential.response.clientDataJSON),
            signature: bufferToBase64(credential.response.signature),
            userHandle: bufferToBase64(credential.response.userHandle)
          }
        },
        token: data.token
      });

      console.log(res, res.headers);

      const { mkey } = res.data;
      switch (mkey?.type) {
        case 'passkey': {
          let prfSecretBuffer = credential.getClientExtensionResults()?.prf?.results?.first;
          const masterKey = await unwrapMasterKeyWithPasskey(mkey, prfSecretBuffer);
          e2eeMasterKey.set(masterKey);
          storeMasterKey(masterKey);
          clearBuffer(prfSecretBuffer);
          prfSecretBuffer = undefined;
          break;
        }
        case 'pwd': {
          e2eePwdMkey.set(mkey);
          const prfSecret = credential.getClientExtensionResults()?.prf?.results?.first;
          if (prfSecret) {
            e2eePasskeyCandidate = {
              id: bufferToBase64(credential.rawId),
              prfSecret: credential.getClientExtensionResults()?.prf?.results?.first
            };
          }
          break;
        }
      }
    } catch (err) {
      /* do nothing */
      console.error(err);
      showAccountRecoveryButton = true;
    } finally {
      loading = false;
    }
  }

  async function handleE2EEPassword() {
    try {
      loading = true;
      const fullPwd = `${$session.sub}.${password}`;
      const masterKey = await unwrapMasterKeyWithPassword($e2eePwdMkey, fullPwd);
      e2eeMasterKey.set(masterKey);
      storeMasterKey(masterKey);

      if (shouldSetupPasskey && e2eePasskeyCandidate) {
        // configure authenticator
        await addE2EEKeyWithPasskey_PreAuthenticated($session.sub, fullPwd, $e2eePwdMkey, masterKey, e2eePasskeyCandidate.id, e2eePasskeyCandidate.prfSecret);
      }
    } catch (err) {
      displayError(err);
    } finally {
      loading = false;
      shouldSetupPasskey = false;
      if (e2eePasskeyCandidate?.prfSecret) {
        clearBuffer(e2eePasskeyCandidate.prfSecret);
      }
      e2eePasskeyCandidate = undefined;
    }
  }
</script>

<div id="login" style:--header-height={headerHeight}>
  <Section height="100%" bgColor={$isDarkMode ? 'var(--outer-bg-color)' : 'var(--primary-color)'} color="var(--primary-text-color)" textCentered="true">
    <FlexContainer column gap="2rem" width="auto" color="inherit">
      <div>
        <Logo dimension="12rem" color="var(--primary-color)" opacity="1" animated={loading || $session === undefined || $loadingE2EEMasterKey} />
        <h2>Privacy Portal</h2>
      </div>

      {#if $session !== undefined}
        <FlexContainer column gap="1.5rem" color="inherit">
          {#if $session?.email}
            {#if $session?.email_verified === false}
              <Form on:submit={handleCodeVerification}>
                <FlexContainer column gap="0.35rem" color="inherit">
                  <Input type="text" name="code" placeholder="Verification Code" autocomplete="off" bind:value={code} disabled={loading} />
                  <Button type="submit" disabled={loading} rounded>Submit</Button>
                  <p><a on:click={handleResendCode} href>resend code</a></p>
                </FlexContainer>
              </Form>
            {:else if $session?.e2ee && $e2eePwdMkey}
              <Form on:submit={handleE2EEPassword}>
                <FlexContainer column gap="0.35rem" color="inherit">
                  <Input type="password" name="pwd" placeholder="E2EE Password" autocomplete="off" bind:value={password} disabled={loading} />
                  <Button type="submit" disabled={loading} rounded>Unlock Account</Button>
                  {#if !!e2eePasskeyCandidate}
                    <FlexContainer align_items="center" color="inherit" padding="0.5rem" gap="0.5rem">
                      <input type="checkbox" bind:checked={shouldSetupPasskey} />
                      <span class="xs">Enable E2EE on this Passkey</span>
                    </FlexContainer>
                  {/if}
                </FlexContainer>
              </Form>
            {/if}
          {:else if showSignIn || !allowSignUp}
            {#if showAccountRecovery}
              {#if showRecoveryForm}
                <Form on:submit={handleSubmitRecoveryCode}>
                  <FlexContainer column gap="0.35rem">
                    <Input type="text" name="code" placeholder="Verification Code" autocomplete="off" bind:value={code} disabled={loading} />
                    {#if showTOTP}
                      <Input type="text" name="token" placeholder="2FA Token" autocomplete="off" bind:value={totpToken} disabled={loading} />
                    {/if}
                    <Button type="submit" disabled={loading} rounded>Submit</Button>
                    <p><a on:click={handleRecoverAccount} href>resend code</a></p>
                  </FlexContainer>
                </Form>
              {:else}
                <Form on:submit={handleRecoverAccount}>
                  <FlexContainer column gap="0.35rem">
                    <Input type="email" name="email" placeholder="Email" autocomplete="auto" bind:value={email} disabled={loading} />
                    <Button type="submit" disabled={loading} rounded strong border={$isDarkMode}>Recover Account</Button>
                  </FlexContainer>
                </Form>
              {/if}
              <span class="xs"><a on:click={toggleAccountRecovery} href>Back to Sign In</a></span>
            {:else}
              <Button height={isOAuth ? '45px' : '35px'} on:click={handleSignIn} disabled={loading} rounded strong border={$isDarkMode}>
                <FlexContainer column>
                  <span>Sign In</span>
                  {#if isOAuth}
                    <span class="xs">to continue to your application</span>
                  {/if}
                </FlexContainer>
              </Button>
              {#if allowSignUp}
                <p><a on:click={toggleShowSignIn} href>Create free account</a></p>
              {/if}

              {#if showAccountRecoveryButton}
                <span class="xs"><a on:click={toggleAccountRecovery} href>Recover Account</a></span>
              {/if}
            {/if}
          {:else}
            <Form on:submit={handleSignUp}>
              <FlexContainer column gap="0.35rem">
                <Input type="email" name="email" placeholder="Email" autocomplete="auto" bind:value={email} disabled={loading} />
                <POW {powChallenge} on:verified={handlePOWVerified} on:not_verified={handlePOWVerificationFailed} />
                <Button type="submit" disabled={loading} rounded strong border={$isDarkMode}>Sign Up</Button>
              </FlexContainer>
            </Form>
            <a on:click={toggleShowSignIn} href={$page.url.pathname === '/signup' ? '/' : undefined}>Sign in to existing account</a>

            <a href={`${LANDING_CLIENT_URL}/blog/introduction-to-passwordless-authentication`} target="_blank">
              <FlexContainer column align_items="center" color="var(--primary-text-color)">
                <GridContainer width="auto" align_items="center" justify_items="start" template_columns="15px auto" gap="0.3rem">
                  <InfoIcon dimension="15px" color="var(--primary-text-color)" />
                  <span class="xs">Passwordless and Private</span>
                </GridContainer>
              </FlexContainer>
            </a>
          {/if}
        </FlexContainer>
      {/if}
    </FlexContainer>
  </Section>
</div>

<style>
  #login {
    height: 100%;
  }

  a {
    color: var(--primary-text-color);
  }
</style>
