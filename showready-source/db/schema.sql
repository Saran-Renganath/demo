-- Showready data model (PostgreSQL)
-- What a CS console for performing arts accounts would sit on.
-- The prototype ships with JSON seed data; this is the production shape.

CREATE TYPE segment AS ENUM ('K-12', 'Community', 'College', 'Professional');
CREATE TYPE milestone_kind AS ENUM ('customer', 'csm', 'event');
CREATE TYPE milestone_status AS ENUM ('done', 'late', 'due', 'upcoming');
CREATE TYPE contact_role AS ENUM ('lead', 'understudy', 'finance', 'crew');

CREATE TABLE accounts (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  segment          segment NOT NULL,
  city             TEXT,
  csm_id           TEXT NOT NULL,
  renewal_date     DATE NOT NULL,
  seasons_on_ots   INT  NOT NULL DEFAULT 1,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE contacts (
  id               BIGSERIAL PRIMARY KEY,
  account_id       TEXT NOT NULL REFERENCES accounts(id),
  name             TEXT NOT NULL,
  title            TEXT,
  email            TEXT,
  role             contact_role NOT NULL,
  email_bounced_at TIMESTAMPTZ,
  last_login_at    TIMESTAMPTZ,
  expected_exit    DATE            -- end of school year, contract end, announced move
);
-- An account can only have one lead and one understudy at a time
CREATE UNIQUE INDEX one_lead ON contacts(account_id) WHERE role = 'lead';
CREATE UNIQUE INDEX one_understudy ON contacts(account_id) WHERE role = 'understudy';

CREATE TABLE productions (
  id               BIGSERIAL PRIMARY KEY,
  account_id       TEXT NOT NULL REFERENCES accounts(id),
  title            TEXT NOT NULL,
  opening_night    DATE NOT NULL,
  performances     INT  NOT NULL,
  seats            INT,
  tickets_sold     INT  DEFAULT 0,
  donations_usd    NUMERIC(12,2) DEFAULT 0,
  closed_at        DATE
);

-- The Opening Night Countdown: every milestone is stored relative to opening
CREATE TABLE milestone_templates (
  id               TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  t_minus_days     INT  NOT NULL,       -- 21 means three weeks before opening
  kind             milestone_kind NOT NULL,
  segment_filter   segment[]            -- NULL means all segments
);

CREATE TABLE milestones (
  production_id    BIGINT NOT NULL REFERENCES productions(id),
  template_id      TEXT   NOT NULL REFERENCES milestone_templates(id),
  owner_contact_id BIGINT REFERENCES contacts(id),
  completed_at     TIMESTAMPTZ,
  PRIMARY KEY (production_id, template_id)
);

-- Rehearsal Room: role-based training paths
CREATE TABLE lessons (
  id               TEXT PRIMARY KEY,
  path             TEXT NOT NULL,       -- 'Director', 'Box office volunteer', ...
  title            TEXT NOT NULL,
  minutes          INT  NOT NULL
);

CREATE TABLE lesson_completions (
  contact_id       BIGINT NOT NULL REFERENCES contacts(id),
  lesson_id        TEXT   NOT NULL REFERENCES lessons(id),
  completed_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (contact_id, lesson_id)
);

-- Prompt Book: account memory that survives staff turnover
CREATE TABLE prompt_book_entries (
  id               BIGSERIAL PRIMARY KEY,
  account_id       TEXT NOT NULL REFERENCES accounts(id),
  topic            TEXT NOT NULL,       -- seating, pricing, fees, payouts, crew, note
  body             TEXT NOT NULL,
  author           TEXT NOT NULL,
  source           TEXT NOT NULL DEFAULT 'manual',  -- 'manual' or 'auto' from product events
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Plays the CSM runs, and what happened after
CREATE TABLE play_runs (
  id               BIGSERIAL PRIMARY KEY,
  account_id       TEXT NOT NULL REFERENCES accounts(id),
  play_id          TEXT NOT NULL,       -- readiness_check, understudy_ask, season_recap, ...
  trigger_signal   TEXT,
  run_by           TEXT NOT NULL,
  run_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  outcome          TEXT                 -- e.g. 'understudy_named', 'chart_approved', 'renewed'
);

-- Show readiness at any point: share of customer milestones done vs due
CREATE VIEW production_readiness AS
SELECT p.id AS production_id,
       p.account_id,
       (p.opening_night - CURRENT_DATE)                                   AS days_to_open,
       ROUND(100.0 * COUNT(*) FILTER (WHERE m.completed_at IS NOT NULL)
             / NULLIF(COUNT(*), 0))                                       AS readiness_pct,
       ROUND(100.0 * COUNT(*) FILTER (WHERE t.t_minus_days > (p.opening_night - CURRENT_DATE))
             / NULLIF(COUNT(*), 0))                                       AS expected_pct
FROM productions p
JOIN milestones m          ON m.production_id = p.id
JOIN milestone_templates t ON t.id = m.template_id AND t.kind = 'customer'
WHERE p.closed_at IS NULL
GROUP BY p.id;

-- Single-threaded accounts: no understudy, ordered by renewal date
CREATE VIEW single_threaded_accounts AS
SELECT a.id, a.name, a.renewal_date
FROM accounts a
WHERE NOT EXISTS (SELECT 1 FROM contacts c WHERE c.account_id = a.id AND c.role = 'understudy')
ORDER BY a.renewal_date;
