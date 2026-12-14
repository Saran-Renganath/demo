# Sit-Down

A client success console concept for Ylopo's Strategic Client Success team, built by Saran Renganath.

## The product brief

**User.** A Strategic Client Success Manager with a book of high-value real estate teams.

**The job.** Every Monday: *which of my teams need me this week, why, what do I do, and what do I tell the team leader?*

**The insight.** Ylopo's AI produces the conversations and the live transfers. Whether a team renews is decided one step later, by how many of those handoffs its agents turn into face-to-face meetings. So Sit-Down measures every account in one unit: **sit-downs per agent**.

**The handoff chain** (per team, last 30 days)

AI conversations → live transfers → transfers answered → appointments set → sit-downs held → closings

**What is in scope (and what is not)**

| In | Why |
|---|---|
| This Week | The three teams that need the CSM, the promises due, the wins to share |
| Book | Every strategic team on one table, sorted by who needs you |
| Team | The handoff chain, the agents, the value review, the activity log |
| Plays | Seven plays: five keep teams, two grow them, each tied to one signal, one message and one metric |

Out of scope on purpose: website builds, support tickets, billing. Ad budget only appears where it drives expansion: a Thriving team's cost per sit-down, and what more budget or the next plan should add. This tool does two things: turn AI handoffs into sit-downs, and turn teams that convert into teams that grow.

Appointments booked come from the platform; whether a sit-down was held comes from the team's CRM. Agent rows match the lead activity teams see in Ylopo Stars, rolled up across the CSM's book. Plays point to Ylopo's own programs (Agent Quick Start, Master Lead Follow-Up with AI², Coaches Office Hours).

## The scoring engine

Health (0 to 100) is five parts, all things a CSM can move:

| Part | Points | Measure |
|---|---|---|
| Momentum | 35 | Sit-downs per agent this month vs the team's own 5-month baseline (60% of baseline scores 0, 120% scores full) |
| Pickup | 25 | Share of live transfers an agent answered (50% scores 0, 90% scores full) |
| Coverage | 20 | Share of agents with at least one sit-down this month (40% scores 0, everyone scores full) |
| Leader contact | 10 | Days since the CSM last spoke with the team leader (14 or fewer: 10, up to 28: 5) |
| Promises | 10 | Overdue commitments the CSM made to the team (none: 10, one: 5) |

Teams with no live transfers (Solo plan) are scored on the other four parts, scaled to 100. 75+ is **Thriving**, 55 to 74 is **Steady**, under 55 is **Needs you**.

Signals: promise overdue, pickup under 65%, leader quiet 21+ days, renewal inside 60 days, coverage under 60%, record month, ready to grow (Thriving, above the usual month, on a plan below Complete, and answering 75%+ of live transfers where the plan has them). Each signal maps to one play.

## Psychology in the interface

| Principle | Where it shows up |
|---|---|
| Hick's law | This Week shows three focus teams, never thirty |
| Gain framing | "Sit-downs within reach", never "meetings lost" |
| Social proof from the same team | Coaching uses the team's own best agent as the benchmark, not a company average |
| Goal gradient and endowed progress | Renewal readiness ring starts with the items already done |
| Zeigarnik effect | Every logged touch must end with a next step and a date; open promises stay on screen until closed |
| Peak-end rule | The value review ends on the team's best moment of the quarter |
| Fresh start effect | The home view is framed as a new week |
| Labels with agency | "Needs you" instead of "At risk"; agents are "Ready to scale", "One habit away", "Getting started" |

## Stack

- TypeScript and React (Vite), built to one self-contained `index.html`: `src/`
- Python scoring engine with the same rules as the browser: `engine/score_book.py`
- Sample data generator: `engine/make_sample.py` writes `data/teams.json`
- PostgreSQL data model: `db/schema.sql`
- Parity check (browser and Python give the same scores): `scripts/parity.ts`

```
npm install
npm run dev
npm run build     # one self-contained dist/index.html
npm run parity    # browser scorer vs Python engine on every sample team
```

All teams, agents and figures are sample data. Not made by or affiliated with Ylopo.
