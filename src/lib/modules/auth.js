export function parseJwtBody(token) {
  const body = token.split('.', 3)[1];
  const bodyObj = JSON.parse(atob(body));
  console.log('JWT', bodyObj);
  return {
    ...bodyObj
  };
}

export function bufferToBase64(buffer, { url } = { url: false }) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  const result = btoa(binary);
  return url ? base64ToBase64Url(result) : result;
}

export function base64ToBuffer(string, { url } = { url: false }) {
  return new Uint8Array(
    atob(url ? base64UrlToBase64(string) : string)
      .split('')
      .map((c) => c.charCodeAt(0))
  ).buffer;
}

export function bufferToUUID(buffer) {
  return [...new Uint8Array(buffer)]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')
    .padStart(32, '0')
    .replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5');
}

export function base64ToBase64Url(input) {
  return input.replace(/\//g, '_').replace(/\+/g, '-').replace(/=+$/, '');
}

export function base64UrlToBase64(input) {
  return input.replace(/\-/g, '+').replace(/_/g, '/');
}

export function stringToBase64(input, { url } = { url: false }) {
  const base64Value = btoa(input);
  return url ? base64ToBase64Url(base64Value) : base64Value;
}

// works for both base64 and base64url
export function base64ToString(input) {
  return atob(base64UrlToBase64(input));
}

export function clearBuffer(bufferSource) {
  const uint8Array = bufferSource instanceof ArrayBuffer ? new Uint8Array(bufferSource) : new Uint8Array(bufferSource.buffer, bufferSource.byteOffset, bufferSource.byteLength);
  uint8Array.fill(0);
}
