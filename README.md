<div align="center">

<img src="docs/screenshots/hero.jpg" alt="LBPL Cricket app: Season 4 home, player statistics and the live ball-by-ball tab" width="100%" />

# LBPL Cricket

**A live-scoring Progressive Web App for a local cricket league. Two seasons, one codebase.**

Fixtures, ball-by-ball live scores, scorecards, an automatic points table, player stats and web push alerts,
built phone-first for fans of every age and for the scorers at the ground.

[![Live app](https://img.shields.io/badge/Live_app-lbplofficial.com-8A3FE0?style=for-the-badge&logo=googlechrome&logoColor=white)](https://lbplofficial.com/)
&nbsp;
[![PWA](https://img.shields.io/badge/Installable-PWA-2D55FF?style=for-the-badge&logo=pwa&logoColor=white)](#-progressive-web-app)

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0EA5E9?style=flat-square&logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square&logo=supabase&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-111_tests_passing-6E9F18?style=flat-square&logo=vitest&logoColor=white)

[Overview](#-overview) · [Season 4](#-season-4--2027) · [Season 3](#-season-3--2026) · [Engineering](#-engineering-highlights) · [Architecture](#-architecture) · [Tech stack](#-tech-stack) · [Run locally](#-run-locally)

</div>

---

## ✨ Overview

LBPL Cricket is the fan app for LBPL, a local cricket tournament in Maharashtra, India:
**18 teams, 33 matches, two match days**. Fans follow every ball from their phones, while
scorers at the ground enter each delivery from an admin screen and the whole app updates in seconds.

The app has run for two seasons:

| | Season 3 · 2026 | Season 4 · 2027 |
|---|---|---|
| **Look** | Royal navy and gold | "Aurora Mix": deep indigo with blue, violet and ruby light |
| **Scores** | Entered by the admin per match | **Live ball-by-ball scoring** at the ground |
| **Points table** | Updated by the admin | **Calculated automatically** from results |
| **Fans** | Browse fixtures, results and stats | Plus live commentary, push alerts, "your team", sharing |
| **Status** | Finished, kept exactly as it was | Current season (2–3 January 2027) |

Both seasons live in the same app. Fans pick a season on the welcome screen or from the
home-screen **Season** card, and each season keeps its own pages, styles and data.

<div align="center">
<img src="docs/screenshots/seasons.jpg" alt="Season 3 (navy and gold) next to Season 4 (Aurora Mix)" width="100%" />
</div>

---

## 🌌 Season 4 · 2027

A full redesign plus the features the league asked for after Season 3: live scoring, automatic
standings and alerts. It was designed for an audience that is mostly **30 to 65 years old**:
big text, big buttons with plain labels, and no gesture-only controls.

### Match day

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/season4/welcome.jpg" alt="Welcome screen" /><br /><sub><b>Welcome</b><br />Pick Season 4 or relive Season 3</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/home.jpg" alt="Home" /><br /><sub><b>Home</b><br />Live ticker, watch-live link, season card</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/matches.jpg" alt="Matches" /><br /><sub><b>Matches</b><br />Day-by-day timeline with live status</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/match-live.jpg" alt="Live tab" /><br /><sub><b>Live tab</b><br />Latest over and auto ball-by-ball commentary</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/season4/match-summary.jpg" alt="Match summary" /><br /><sub><b>Match summary</b><br />Result, toss and top performers</sub></td>
    <td align="center"><img src="docs/screenshots/season4/match-scorecard.jpg" alt="Scorecard" /><br /><sub><b>Scorecard</b><br />Batting, bowling, extras split, yet to bat</sub></td>
    <td align="center"><img src="docs/screenshots/season4/points-table.jpg" alt="Points table" /><br /><sub><b>Points table</b><br />Built automatically from results</sub></td>
    <td align="center"><img src="docs/screenshots/season4/alerts.jpg" alt="Match alerts" /><br /><sub><b>Match alerts</b><br />Web push for wickets, overs and results</sub></td>
  </tr>
</table>

### Players and the season

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/season4/stats.jpg" alt="Player statistics" /><br /><sub><b>Player statistics</b><br />Top-3 podium, batting, bowling, fielding, MVP</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/player.jpg" alt="Player page" /><br /><sub><b>Player page</b><br />Season 4, Season 3 or both, match by match</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/players.jpg" alt="Players directory" /><br /><sub><b>Players</b><br />Every player A to Z, with search and team filter</sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/season4/awards.jpg" alt="Season awards" /><br /><sub><b>Season awards</b><br />MVP, Orange Cap and more, updated live</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/season4/teams.jpg" alt="Teams" /><br /><sub><b>Teams</b><br />"Your team" card and all 18 squads</sub></td>
    <td align="center"><img src="docs/screenshots/season4/more.jpg" alt="More menu with season picker" /><br /><sub><b>More menu</b><br />Season switch at the top, big tiles</sub></td>
    <td align="center"><img src="docs/screenshots/season4/match-live-now.jpg" alt="A match in progress" /><br /><sub><b>Match in progress</b><br />Score and overs update every ball</sub></td>
  </tr>
</table>

**Season 4 features**

- ⚡ **Live ball-by-ball scoring** for scorers, with the league's own rule book built in
  (10 or 8 overs, wides, no-balls and free hits, 5-run penalties, bowler over limits)
- 🎙️ **Live tab** with the latest over and automatic commentary for every ball
- 🎯 **Chase strip**: "X need N runs from B balls" with current and required run rate
- 📊 **Automatic points table**, net run rate and form, with admin corrections
- 🔔 **Web push alerts** for wickets, overs and results, for your favourite team first
- 🏅 **Season awards** page that updates after every match
- 🖼️ **Share to WhatsApp** and **save the full scorecard as a picture**
- 🙋 **Pick your team**: a gentle prompt, then your team is highlighted across the app
- 🧑‍💼 **Admin**: squads, fixtures, live scoring, scorecards, points corrections,
  player profiles with photo upload and **bulk photo import from Google Drive**

> Season 4 screenshots come from the preview build with practice-match data and sample player numbers, ahead of the real matches on 2–3 January 2027.

---

## 🏆 Season 3 · 2026

The original app: a royal navy and gold design that carried the whole of Season 3. It is now
frozen, and its pages, styles and data stay exactly as they were for the season's record.

<table>
  <tr>
    <td align="center" width="16%"><img src="docs/screenshots/season3/home.jpg" alt="Season 3 home" /><br /><sub><b>Home</b></sub></td>
    <td align="center" width="16%"><img src="docs/screenshots/season3/matches.jpg" alt="Season 3 fixtures" /><br /><sub><b>Fixtures</b></sub></td>
    <td align="center" width="16%"><img src="docs/screenshots/season3/points-table.jpg" alt="Season 3 points table" /><br /><sub><b>Points table</b></sub></td>
    <td align="center" width="16%"><img src="docs/screenshots/season3/results.jpg" alt="Season 3 results" /><br /><sub><b>Results</b></sub></td>
    <td align="center" width="16%"><img src="docs/screenshots/season3/stats.jpg" alt="Season 3 statistics" /><br /><sub><b>Statistics</b></sub></td>
    <td align="center" width="16%"><img src="docs/screenshots/season3/teams.jpg" alt="Season 3 teams" /><br /><sub><b>Teams</b></sub></td>
  </tr>
</table>

**Season 3 features:** group-stage and Round 2 points tables with net run rate · match results by
stage · full scorecards · batting, bowling, fielding and MVP leaderboards · team squads and player
profiles · player-of-the-match voting and match predictions · AI win-probability bar · community
wall with content moderation · photo gallery and sponsors · YouTube live stream · home-screen
live-score widget · OTP sign-in.

---

## 🛠️ Engineering highlights

**Two seasons in one app, with zero risk to the old one.**
`src/main.tsx` loads exactly one season per page load. Season 4 lives in `src/season4/` with its
own Tailwind config and styles, and its own `s4_*` tables and views. Season 4 pages still ask for
the Season 3 table names, and a small client layer (`src/season4/data/previewClient.ts`) answers
them from the `s4_*` tables. The redesigned pages could reuse the original components, and they can
never read or write a Season 3 row. No foreign key or trigger touches a Season 3 table.

**A live-scoring engine written as pure, tested functions.**
`src/season4/lib/liveScoring.ts` turns each delivery into the innings state: runs, extras, legal
balls, strike rotation, free hits, the bowler's over limit, all-out and target rules. Every tap
saves one row in `s4_balls`, then rewrites the match totals and the per-player match figures.
Player figures are saved with an upsert keyed on `match_id, person_id`, so a correction always
replaces a number and can never count it twice. Season totals are never stored. Views compute them,
so the scorecard, stats, awards and points table always agree.

**Built for match-day load.**
About 100 fans refresh at the same moment when a wicket falls. Each phone opens a single realtime
channel, reloads are debounced and jittered so the fans don't all hit the database together, and a
20-second polling fallback keeps scores moving if realtime drops.

**Fast first paint.**
Only the welcome screen loads up front. The app shell, footer, bottom bar and every page except
Home are lazy-loaded behind it.

**Real web push.**
Fans' push subscriptions are stored in Supabase, and the `s4-push` Edge Function sends
VAPID-signed notifications for wickets, overs and results through the app's service worker.

**Shareable pictures, made on the phone.**
Scorecards and award cards are drawn to an image in the browser, ready for WhatsApp or the
gallery. No server is involved.

**Tested where it matters.**
19 Vitest suites and 111 tests cover the scoring engine, overs maths, chase targets, commentary,
match schedules in Asia/Kolkata time, awards, alerts, player-photo matching and the Season 4 data
layer.

---

## 🧭 Architecture

```mermaid
flowchart LR
    subgraph Phone["📱 Fan's phone (installable PWA)"]
        W[Welcome screen] --> S3[Season 3 app<br/>src/]
        W --> S4[Season 4 app<br/>src/season4/]
        SW[Service worker<br/>offline + push]
    end

    subgraph Ground["🏏 At the ground"]
        A[Admin: live scoring,<br/>squads, fixtures, profiles]
    end

    subgraph Supabase["☁️ Supabase"]
        DB3[(Season 3 tables)]
        DB4[(s4_* tables and views)]
        RT[Realtime]
        EF[Edge Functions<br/>s4-push · win probability · OTP]
        ST[Storage<br/>player photos]
    end

    S3 --> DB3
    S4 --> DB4
    A -->|every ball| DB4
    DB4 --> RT -->|score changed| S4
    DB4 --> EF -->|web push| SW
    A --> ST
```

---

## 🧰 Tech stack

| Layer | Tools |
|---|---|
| **Front end** | React 18, TypeScript, Vite, React Router 7, TanStack Query |
| **UI** | Tailwind CSS, shadcn/ui on Radix primitives, lucide icons, Recharts |
| **Back end** | Supabase: PostgreSQL, Row Level Security, Realtime, Storage, Edge Functions (Deno) |
| **PWA** | vite-plugin-pwa (Workbox service worker), Web App Manifest, Web Push with VAPID |
| **Integrations** | Google Picker API (bulk player-photo import), YouTube live embed |
| **Quality** | Vitest, ESLint, zod |
| **Hosting** | Lovable Cloud, custom domain [lbplofficial.com](https://lbplofficial.com/) |

---

## 📁 Project structure

```text
LBPLCricket/
├── src/
│   ├── main.tsx              # Picks the season for this page load
│   ├── App.tsx, pages/, components/   # Season 3 (frozen)
│   ├── season4/              # Season 4: its own app, styles and data layer
│   │   ├── App.tsx           # Welcome screen, loaded first
│   │   ├── AppShell.tsx      # Lazy-loaded pages, bottom bar, footer
│   │   ├── pages/            # Home, Matches, Points, Stats, Players, Awards, Admin...
│   │   ├── components/       # s4/ (design system pieces), admin/ (scoring, squads...)
│   │   ├── data/             # Supabase client layer, realtime score feed
│   │   ├── lib/              # Scoring engine, overs, chase, commentary (+ tests)
│   │   └── config/           # Season settings and feature switches
│   ├── integrations/supabase # Generated client and database types
│   └── lib/                  # Shared helpers, service-worker registration
├── supabase/
│   ├── functions/            # s4-push, estimate-win-probability, send-otp, verify-otp...
│   └── migrations/           # Database schema history
├── docs/                     # SQL for Season 4 features, README screenshots
└── public/                   # Icons, manifest, team logos, push handler
```

---

## 🚀 Run locally

**Prerequisites:** [Bun](https://bun.sh/) (or Node 18+) and a Supabase project.

```bash
git clone https://github.com/aryanpol73/LBPLCricket.git
cd LBPLCricket
bun install
```

Create a `.env` file with your Supabase project's public values:

```bash
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-key>
VITE_SUPABASE_PROJECT_ID=<your-project-id>
```

```bash
bun run dev                    # start the dev server
bun run build                  # production build
bunx vitest run src/season4    # run the Season 4 tests
```

The app opens on Season 4. Use the **Season** card on the home screen, or the More menu, to switch to Season 3.

---

## 📱 Progressive Web App

LBPL Cricket installs to the home screen on Android and iOS and opens full-screen like a native app.
Installed users also get the bottom tab bar, the Settings area (favourite team, alerts, appearance,
rules, help) and push notifications. The service worker is generated at build time, so every
release reaches phones without stale caches.

---

## 👤 Author

**Aryan Pol**, designer and developer of the LBPL Cricket app (the league itself is run by its organisers).

[![GitHub](https://img.shields.io/badge/GitHub-aryanpol73-181717?style=flat-square&logo=github)](https://github.com/aryanpol73)
&nbsp;
[![Live app](https://img.shields.io/badge/Visit-lbplofficial.com-8A3FE0?style=flat-square)](https://lbplofficial.com/)

<div align="center">
<sub>Made with 🏏 for every fan at the boundary rope.</sub>
</div>
