/**
 * Run an action and tell the user how it went, in the app's snackbar.
 *
 * The store keeps only what the page needs afterwards: the card secret for the
 * payment form. What is in flight stays in each component (its own `busy`),
 * since only the one that started an action shows it.
 */

import { writable } from 'svelte/store';

import { displayError } from '$lib/modules/errors';
import { showSnackbar } from '$lib/stores/snackbar';

const DONE_MS = 5000;

export const status = writable({
  /**
   * Stripe's default-incomplete flow hands back a short-lived PaymentIntent
   * secret. Held here only until the card is confirmed, never persisted. Clear
   * it from your Payment Element integration once the provider confirms.
   */
  clientSecret: null
});

/**
 * Run one mutation, show its outcome, and on success refresh the billing data
 * with the caller's `refresh` (the page's fetchBilling). Never throws; resolves
 * after the refresh, so a caller's busy flag covers the whole round trip.
 * Returns the result, or null on failure.
 *
 * A failure changed nothing on the server, so there is nothing to reload.
 *
 * @param {() => Promise<any>} call
 * @param {string | ((result: any) => string)} done  message shown on success
 * @param {() => Promise<any>} refresh  reloads the billing data
 */
export async function run(call, done, refresh) {
  try {
    const result = await call();
    status.set({ clientSecret: result?.client_secret ?? null });
    showSnackbar({ text: typeof done === 'function' ? done(result) : done, ttl: DONE_MS });
    await reload(refresh);
    return result;
  } catch (err) {
    console.error(err);
    displayError(err);
    return null;
  }
}

/** A failed refresh is reported, never mistaken for a failed action. */
async function reload(refresh) {
  try {
    await refresh?.();
  } catch (err) {
    console.error(err);
    displayError(err);
  }
}
