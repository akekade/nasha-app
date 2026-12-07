# Nasha

The official source of truth for Indian dance competitions: schedules, live alerts and
day-of information for everyone involved, from directors and liaisons to captains and dancers.

Chat stays on Discord. This app is where the board **publishes**: each team's schedule, every
change to it, urgent alerts ("Tech rehearsal running 20 min late"), and the "email blast" style
pages dancers actually need on the day - how to get to the venue, the competition-day
workflow, mixer rules, after-party rules and what to expect.

## Features

- **Multi-competition**: any host can run a competition.
- **Email invites**: paste a team's roster (Gmail, Outlook, any address); each person gets an
  email and joins the right team just by signing in with that address. Invite codes work too.
- **Roles**: director, board, liaison, production, captain, dancer - enforced by Postgres
  row-level security, not just the UI.
- **Per-team schedule** with change history ("moved 2:00 PM -> 2:30 PM") and live updates.
- **Targeted alerts** to everyone, specific roles or specific teams, with push notifications
  and acknowledgements for urgent alerts.
- **Info pages**: directions, competition-day workflow, mixer and after-party rules, FAQ.
- **Contacts**: dancers always know who their liaison is and how to reach the board.

## Tech stack

| Layer   | Choice                                                                              |
| ------- | ----------------------------------------------------------------------------------- |
| App     | Expo (React Native, iOS + Android + web), Expo Router, TypeScript, TanStack Query   |
| Backend | Supabase: Postgres + RLS, email OTP auth, Realtime, Edge Functions                  |
| Push    | Expo Push API via a Supabase Edge Function                                          |
| Quality | ESLint, Prettier, `tsc`, Jest + React Native Testing Library, pgTAP, GitHub Actions |

## Getting started

Prerequisites: Node 22+, Docker (for the local Supabase stack).

```bash
npm install
npm run db:start        # starts local Supabase (Postgres, Auth, Realtime, Mailpit)
npm run db:reset        # applies migrations and seeds the demo "Nasha 2027" competition
cp .env.example .env    # then paste the anon/publishable key printed by db:start
npm run web             # or: npm run android / npm run ios
```

Sign in with any seeded account; the 6-digit code arrives in Mailpit at http://127.0.0.1:54324.

| Email                   | Role                                             |
| ----------------------- | ------------------------------------------------ |
| `director@nasha.test`   | Director                                         |
| `liaison@nasha.test`    | Liaison for Team Tarang                          |
| `production@nasha.test` | Production                                       |
| `captain@nasha.test`    | Captain, Team Tarang                             |
| `dancer@nasha.test`     | Dancer, Team Tarang                              |
| `dancer2@nasha.test`    | Dancer, Team Laya                                |
| `invited@nasha.test`    | Invited by email to Team Laya, not signed up yet |

New accounts join with invite codes: `NASHAB` (board), `TARANG` / `LAYAAA` (dancers), `TARCAP` / `LAYCAP` (captains).

## How access works

Every rule lives in Postgres row-level security (`supabase/migrations`), so the app cannot show or post
anything a role is not allowed to:

- **Board** (director, board, liaison, production) see everything in their competition and publish schedule items, alerts and info pages. Only directors manage teams, roles and liaison assignments.
- **Captains and dancers** see content whose audience matches their role and team, contact details for the board and their own teammates, and (captains) their team's dancer invite code.
- **Invitations**: directors invite any role; other board members invite captains and dancers; captains invite dancers to their own team.
- Every time or location change is logged with a reason; rescheduling can alert exactly the people affected.

## Email (sign-in codes and invites)

Locally every email lands in Mailpit (http://127.0.0.1:54324). To deliver to real inboxes on a hosted project:

1. Set up custom SMTP in the Supabase dashboard (Authentication > Emails > SMTP), for example with Resend, Postmark or SendGrid. The built-in sender only reaches your own team's addresses and is heavily rate limited.
2. Raise the email rate limit (Authentication > Rate Limits) to cover a full roster, since every invite and sign-in code is one email.
3. Copy `supabase/templates/otp.html` and `invite.html` into the dashboard templates (Magic link, Confirm signup, Invite user), or push them with `npx supabase config push`.
4. Deploy the invite function: `npx supabase functions deploy send-invites`.

## Push notifications

Alerts are pushed through Expo's push service:

1. The app registers the device after sign-in (`src/features/notifications`). This needs an EAS project:
   run `npx eas-cli@latest init` once, then build a development client (`npx eas-cli@latest build --profile development`). Expo Go and web do not receive push.
2. Inserting an alert fires the `alerts_push` trigger, which calls the `send-push` Edge Function via `pg_net`.
   `alert_recipients()` decides who receives it (the alert's audience, plus liaisons of targeted teams, minus the author).
3. Point the trigger at your project once (hosted or local):

   ```sql
   select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
   select vault.create_secret('<service role key>', 'service_role_key');
   ```

   and deploy the function with `npx supabase functions deploy send-push`. Without these secrets alerts still work, just without push.

## Testing

| Command                                  | What it covers                                                                                   |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `npm run check`                          | ESLint, TypeScript, Prettier and Jest unit tests                                                 |
| `npm run db:test`                        | pgTAP tests for the schema, RLS policies and push recipients                                     |
| `npm run e2e`                            | Playwright end-to-end tests against the web build and local Supabase (`npm run web:build` first) |
| `deno test supabase/functions/send-push` | Edge Function unit tests                                                                         |

`npm run e2e` resets the local database first, because the tests change the seeded data. The first time, install the browser and its system libraries with `npx playwright install --with-deps chromium`.

CI runs all of these on every pull request and uploads screenshots of every tab (light and dark) as an artifact.

## Project layout

```
src/app/            Expo Router routes: sign-in, welcome, (app)/(tabs) and editors
src/features/       Data hooks and components per feature (schedule, alerts, info, teams, ...)
src/components/     Shared UI kit
src/lib/            Pure helpers (audience, time zones, markdown) and the Supabase client
supabase/           Migrations, seed, pgTAP tests and the send-push Edge Function
e2e/                Playwright end-to-end tests
```

## License

MIT
