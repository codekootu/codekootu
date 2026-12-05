export interface PublicProject {
  id: string;
  idea_id: string;
  title: string;
  description: string;
  wing: string | null;
  category: string | null;
  idea_status: string;
  is_visible: boolean;
  github_url: string | null;
  demo_url: string | null;
  tech_stack: string[];
  credits: { name: string; role: string }[];
  report_markdown: string | null;
  prototype_html: string | null;
  generated_at: string | null;
  approved_at: string;
  updated_at: string;
}

// Lifecycle shared with portal/track and CurrentProjectWidget
export const ACCEPTED_STATUSES = ['Approved', 'Building', 'QA', 'Deployed'] as const;
export const ALL_STATUSES = ['Received', 'In Review', ...ACCEPTED_STATUSES, 'Rejected'] as const;

export const STATUS_LABEL: Record<string, { label: string; color: string }> = {
  Approved: { label: 'Greenlit', color: '#2dd4bf' },
  Building: { label: 'Building', color: '#f59e0b' },
  QA: { label: 'Testing', color: '#8b5cf6' },
  Deployed: { label: 'Live', color: '#22c55e' },
};

export const WING_COLOR: Record<string, string> = {
  'Software Wing': '#2dd4bf',
  'Hardware Wing': '#f59e0b',
  'Operations Wing': '#8b5cf6',
  'Cyber Wing': '#e0231c',
};

/** Only allow http(s) links — blocks javascript: / data: URLs. */
export function safeUrl(u?: string | null): string | null {
  if (!u) return null;
  try {
    const p = new URL(u);
    return p.protocol === 'http:' || p.protocol === 'https:' ? p.toString() : null;
  } catch {
    return null;
  }
}

/** Wraps AI-generated prototype HTML with a strict CSP (no network, no forms to outside). */
export function wrapPrototype(html: string): string {
  const csp =
    "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'";
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${html}</body></html>`;
}
