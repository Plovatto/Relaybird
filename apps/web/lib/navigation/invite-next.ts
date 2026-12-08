const INVITE_PATH = /^\/invite\/[A-Za-z0-9_-]+$/;

export function getInviteNext(next: string | undefined): string | undefined {
  return next !== undefined && INVITE_PATH.test(next) ? next : undefined;
}
