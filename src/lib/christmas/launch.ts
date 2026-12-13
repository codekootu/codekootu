export const CHRISTMAS_UNLOCK_AT = new Date('2026-12-18T00:00:00+05:30');

export function isChristmasUnlocked(now = new Date()): boolean {
  return now.getTime() >= CHRISTMAS_UNLOCK_AT.getTime();
}

/** Early access is granted only to a verified Code Kootu workbench identity. */
export function hasChristmasEarlyAccess(user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined): boolean {
  const email = user?.email?.trim().toLowerCase() ?? '';
  return !!user?.email_confirmed_at && email.endsWith('@codekootu.com');
}

export function canAccessChristmasGame(user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined, now = new Date()): boolean {
  return isChristmasUnlocked(now) || hasChristmasEarlyAccess(user);
}
