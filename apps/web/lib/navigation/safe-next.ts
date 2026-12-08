const LOCAL_PATH = /^\/[A-Za-z0-9][A-Za-z0-9_\-./]*$/;
const INVITE_PATH = /^\/invite\/[A-Za-z0-9_-]+$/;

export function safeNext(next: string | undefined): string | undefined {
  if (next === undefined || !LOCAL_PATH.test(next) || next.includes('..')) {
    return undefined;
  }
  return next;
}

export function getInviteNext(next: string | undefined): string | undefined {
  const safe = safeNext(next);
  return safe !== undefined && INVITE_PATH.test(safe) ? safe : undefined;
}

export function getLoginPath(currentPath: string): string {
  const next = safeNext(currentPath);
  return next === undefined ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
