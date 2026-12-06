# Nasha

The official source of truth for Indian dance competitions: schedules, live alerts and
day-of information for everyone involved, from directors and liaisons to captains and dancers.

Chat stays on Discord. This app is where the board **publishes**: each team's schedule, every
change to it, urgent alerts ("Tech rehearsal running 20 min late"), and the "email blast" style
pages dancers actually need on the day - how to get to the venue, the competition-day
workflow, mixer rules, after-party rules and what to expect.

## Features

- **Multi-competition**: any host can run a competition; people join with an invite code.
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
npm run db:start        # starts local Supabase (Postgres, Auth, Realtime, mail catcher)
npm run db:reset        # applies migrations and seeds the demo "Nasha 2027" competition
cp .env.example .env    # local Supabase URL + anon key (printed by `npm run db:start`)
npm run web             # or: npm run android / npm run ios
```

Sign-in emails from the local stack land in the Mailpit inbox at http://127.0.0.1:54324.

## Scripts

| Script            | What it does                                 |
| ----------------- | -------------------------------------------- |
| `npm run check`   | lint, typecheck, format check and unit tests |
| `npm run db:test` | pgTAP tests for the schema and RLS policies  |

## License

MIT
