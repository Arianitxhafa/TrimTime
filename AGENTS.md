This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Studio Burimi

The app serves one barbershop only: **Studio Burimi**. (The Expo slug, the Android/iOS package id, the storage keys and `lokalet.burimi` still use the old name `trimtime`: changing them would break installed apps, Firebase or EAS. Never show that name to users. Until 26.11.2026 it was a catalog of every barbershop in Kosovo.) Built by Arianit Xhafa.

- The shop is one row in `lokalet`; its id is `STUDIO_ID` in `src/lib/studio.ts`. Don't add multi-shop features back (discovery, map of shops, shop creation).
- **Client:** opens the Studio tab (services, prices, barbers, hours, reviews), books, cancels or reschedules, rates visits and earns loyalty rewards.
- **Staff (owner / barber):** manages the shop, services, hours, staff, calendar, clients (CRM), promotions and analytics.
- **Roles come from the database:** an account is staff when it is an active member of Studio Burimi in `anetaret_e_lokalit` (`useModiAktiv`). Everyone signs up as a client; barbers sign in or sign up through “Punon te Studio Burimi?”, which sends a request (`kerkesat_e_stafit`) that the owner accepts in Stafi.
- **Payment happens at the shop;** cash only, and staff mark the appointment as paid (no card payments; the database still has the unused `karte` value). Online payments come later, because Stripe doesn't support businesses in Kosovo.

### Conventions

- Code identifiers, file names and commit messages are in Albanian. Keep new code consistent with them.
- All user-facing text goes in `src/i18n/sq.ts` (default) and `src/i18n/en.ts`, never hardcoded in a screen. Names, descriptions and the address from the database go through `useEmratNeGjuhe()`: React Compiler would keep the old language if a screen called the functions in `src/lib/emratNeGjuhe` directly.
- Styling uses `useStilet` and `useTema` with tokens from `src/theme`, so every screen works in dark and light mode.
- Data access goes through the React Query hooks in `src/api/`.

### Supabase

- Copy `.env.example` to `.env`. It holds only the project URL and the publishable (anon) key. Never put a `service_role`/secret key or the database password in the app, in the repo or in chat.
- Schema changes go in a **new** file in `supabase/migrations/`. Never edit a migration that has already been run. Migrations are run by hand, in filename order, in Supabase → SQL Editor. Every new table needs RLS and explicit grants.
- Prices, booking times and discounts are calculated on the server, not in the app.
- Appointment reminders (24 h and 2 h before) and the rating request are sent by the database (`dergo_kujtesat()`, pg_cron every 5 minutes). Never schedule them on the phone: a cancelled appointment would still ring.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
