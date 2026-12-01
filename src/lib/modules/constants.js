export {
  PUBLIC_ENDPOINT as ENDPOINT,
  PUBLIC_LANDING_CLIENT_URL as LANDING_CLIENT_URL,
  PUBLIC_CLIENT_URL as CLIENT_URL,
  PUBLIC_ORIGIN_DOMAIN as ORIGIN_DOMAIN
} from '$env/static/public';

export const ORGANIZATION = 'Privacy Portal';
export const PROVIDER_URL = 'https://privacyportal.org';

export const RT_HEADER = 'x-pp-rt';
export const AT_HEADER = 'x-pp-at';
export const E2EE_AUTH_HASH_HEADER = 'x-pp-auth-hash';

export const STORAGE_SA = 'x-pp-sa';
export const STORAGE_E2EE_MKEY = 'x-pp-mkey';
export const STORAGE_E2EE_SERVICE_KEYS = 'x-pp-service-keys';
export const STORAGE_TOKEN_KEY = 'x-pp-token';

export const TURN_SERVERS = ['turns:turn-1.privacyportal.org:5349'];

export const DEFAULT_PRODUCT = 'core';
