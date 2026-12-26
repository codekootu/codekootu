/**
 * Permanently deny access to the Christmas game for explicitly blocked email
 * addresses. Keep this list server-side; never expose it to client bundles.
 */
const BLOCKED_CHRISTMAS_EMAILS = new Set([
  'b62057065@gmail.com',
  '0xsanjays.ai@gmail.com',
]);

export function isBlockedChristmasEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && BLOCKED_CHRISTMAS_EMAILS.has(email.trim().toLowerCase());
}
