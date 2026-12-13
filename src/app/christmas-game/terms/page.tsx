import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Christmas Game · Terms & Conditions | Code Kootu', robots: { index: false, follow: false } };

export default function ChristmasTermsPage() {
  return <main className="min-h-screen bg-[#080d09] px-5 py-12 text-[#eee8d6] sm:py-20"><article className="mx-auto max-w-3xl">
    <Link href="/christmas-game" className="text-[10px] uppercase tracking-[.25em] text-amber-200/60 hover:text-amber-100">← Back to Christmas</Link>
    <p className="mt-10 text-[10px] uppercase tracking-[.4em] text-amber-200/60">Code Kootu · Christmas Edition</p><h1 className="mt-3 font-serif text-4xl font-light sm:text-5xl">Terms & Conditions</h1><p className="mt-4 text-sm text-white/45">Please read these rules before participating.</p>
    <div className="mt-10 space-y-8 text-sm leading-7 text-white/70">
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">1. Instagram participation requirements</h2><p>Before playing, participants must like the official Christmas announcement reel, share it as requested, comment on the reel, and follow the official Code Kootu Instagram account. By proceeding to play, you confirm that you have completed these actions. Instagram does not provide Code Kootu with a reliable automatic way to verify every like, share, or follow, so confirmation may be checked manually where reasonably possible. Entries that do not meet the stated requirements may be treated as invalid.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">2. Accurate participant information</h2><p>Use your real name and a valid contact number when creating your player profile. Accounts using false names, incorrect contact details, impersonation, disposable identities, or other deliberately misleading information may be disqualified and their entries or scores voided. Code Kootu may request reasonable clarification before accepting an entry.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">3. Fair play</h2><p>One person should participate through one genuine account. Do not exploit bugs, automate gameplay, manipulate requests, interfere with the service, or attempt to alter scores. Scores may be rejected when server-side verification identifies an invalid or incomplete run. Code Kootu's verified server records will be used to determine leaderboard standings.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">4. Leaderboard and eligibility</h2><p>The leaderboard ranks each eligible player by their best verified score. Display names and scores may be shown publicly on the leaderboard. Email addresses and phone numbers are not displayed. Code Kootu may remove duplicate, abusive, fraudulent, or otherwise ineligible entries.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">5. Availability and changes</h2><p>The game is provided as a seasonal community activity. Early access may be limited to verified Code Kootu team accounts before the public launch date. Code Kootu may pause the game, correct errors, update these terms, or disqualify entries where necessary to protect fairness, security, or the experience.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">6. Privacy</h2><p>Player profile information is used to associate a participant with their game account and leaderboard entry. Do not submit another person's information. For privacy questions, contact Code Kootu through its official channels.</p></section>
      <section><h2 className="mb-2 text-base font-semibold text-amber-100">7. Acceptance</h2><p>By continuing to play, you confirm that you have read and agree to these terms. If you do not agree, please do not participate.</p></section>
    </div>
    <div className="mt-12 border-t border-white/10 pt-6"><a href="https://www.instagram.com/code_kootu" target="_blank" rel="noreferrer" className="text-xs text-amber-200/70 hover:text-amber-100">@code_kootu on Instagram ↗</a></div>
  </article></main>;
}
