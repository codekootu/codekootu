// Shared by the browser form and the server route. The DB repeats these as CHECK constraints.

const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}\p{N} .'’-]{1,39}$/u;
const PHONE_RE = /^\+?[0-9]{10,15}$/;

export function normalizeName(raw: string): string {
  return raw.normalize('NFC').replace(/\s+/g, ' ').trim();
}

export function normalizePhone(raw: string): string {
  return raw.replace(/[\s().-]/g, '');
}

export function validateName(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') return { ok: false, error: 'Enter your name.' };
  const v = normalizeName(raw);
  if (v.length < 2 || v.length > 40) return { ok: false, error: 'Name must be 2–40 characters.' };
  if (!NAME_RE.test(v)) return { ok: false, error: 'Use letters, numbers, spaces, . \' or - only.' };
  return { ok: true, value: v };
}

export function validatePhone(raw: unknown): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') return { ok: false, error: 'Enter your phone number.' };
  const v = normalizePhone(raw);
  if (!PHONE_RE.test(v)) return { ok: false, error: 'Enter 10–15 digits, optionally starting with +.' };
  return { ok: true, value: v };
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
