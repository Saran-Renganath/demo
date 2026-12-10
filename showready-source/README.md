# Showready

A customer success console concept for the On The Stage (OTS) CS team, built by Saran Renganath.

**Live demo:** https://saran-renganath.github.io/demo/ots.html?to=James

OTS customers (school, community and professional theatres) don't churn because something breaks. They churn because:

1. **Onboarding runs on a show date, not a signup date.** A school that falls behind three weeks before opening night has a rough first show and never fully adopts.
2. **Champions leave.** Most school accounts live in one teacher's head. When that teacher moves on in June, the account goes quiet.
3. **Crews are volunteers.** They use the product a few nights a year and relearn it every time.

Showready gives a CSM one place to see and fix all three.

## What's inside

| Area | What the CSM gets |
|---|---|
| **Today** | Five portfolio numbers and a queue of plays picked by the scoring engine, most urgent first |
| **Portfolio** | Every account on one opening-night clock: readiness vs plan, champion coverage, crew training, renewal |
| **Account** | Countdown (customer milestones plus CSM touchpoints), Prompt Book (people, how the account runs, notes), Training (crew progress), Activity |
| **Champion Radar** | Single-threaded accounts, champions leaving, bounced emails, quiet logins, adoption gaps, renewal windows |
| **Playbooks** | Eight plays, each with a trigger, steps, an email template and a success metric |

A guided tour walks through it in about two minutes.

## Stack

- **TypeScript + React** (Vite) for the console UI: `src/`
- **Python** health-scoring engine: `engine/score_portfolio.py`. It builds each account's timeline counted back from opening night, measures readiness against plan, raises signals, scores health and recommends a play.
- **SQL** data model (PostgreSQL), including readiness and single-threaded views: `db/schema.sql`
- Sample account data: `data/accounts.json`

```
npm install
npm run dev      # scores the portfolio with Python, then starts Vite
npm run build    # outputs one self-contained dist/index.html
```

All accounts, people and figures are sample data. Not made by or affiliated with On The Stage.
