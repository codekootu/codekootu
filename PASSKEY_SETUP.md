# Code Kootu passkey rollout

The website now uses Supabase Auth's experimental WebAuthn passkey APIs. Passkeys are registered to the existing Supabase user and can be used at both login doors.

## Supabase Dashboard setup (required)

In the Supabase project dashboard:

1. Open **Authentication → Passkeys**.
2. Enable **Passkey authentication**.
3. Set **Relying Party display name** to `Code Kootu`.
4. Set **Relying Party ID** to `codekootu.codes` (bare domain; no scheme, port, or path).
5. Set **Relying Party origins** to:
   - `https://codekootu.codes`
   - `https://www.codekootu.codes`
6. Save the configuration.

The relying-party ID is security-critical and should not be changed after users have enrolled passkeys: existing passkeys are cryptographically bound to it. If production uses a different canonical domain, decide that before enabling enrollment.

The website client explicitly opts in to the passkey API. `@supabase/supabase-js` is pinned by the lockfile to a release newer than the minimum required version.

## User experience

- Public Portal: users sign in with a passkey from `/login`; signed-in users manage passkeys in `/portal/profile`.
- Team Workbench: members sign in with a passkey from `/team/login`; signed-in members manage passkeys at `/team/security`.
- Existing Google, password and magic-link flows remain available as recovery / first-time authentication methods.
- Team routes now require an authenticated user with a non-public profile role. Missing profiles and public-only profiles are denied by middleware.

## Platform behaviour

The browser or operating system chooses the available authenticator. Depending on device and platform this may be Face ID, Touch ID, Android fingerprint, Windows Hello, a device PIN, or a synced credential provider such as iCloud Keychain / Google Password Manager. The website does not access or store biometric data.

Passkey support is experimental in Supabase Auth. Users need a supported browser and an existing confirmed Supabase account before enrolling. OAuth/SSO-only users may be unable to register a passkey according to current Supabase limitations.

## Release checklist

- [ ] Enable passkeys and set the RP ID/origins in Supabase Dashboard.
- [ ] Deploy this branch to production.
- [ ] Test enrollment and sign-in on iPhone Safari (Face ID / Touch ID).
- [ ] Test enrollment and sign-in on Android Chrome (fingerprint / device PIN).
- [ ] Test Windows Hello / macOS Touch ID on desktop.
- [ ] Test public-account denial on all `/team/*` routes.
- [ ] Keep password / Google / magic-link recovery until passkey rollout is verified.
