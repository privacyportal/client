import { goto } from '$app/navigation';

export function gotoExt(path) {
  return () => {
    window.location.href = path;
  };
}

export function gotoPage(path, opts) {
  const { replaceState } = { replaceState: true, ...opts };
  return () => {
    goto(path, { replaceState });
  };
}
