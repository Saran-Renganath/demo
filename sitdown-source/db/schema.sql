-- Sit-Down data model (PostgreSQL)
-- One strategic team, its agents, the daily handoff events the AI produces,
-- and what the CSM promised. Views roll it up the way the console reads it.

CREATE TABLE csm (
  id            serial PRIMARY KEY,
  name          text NOT NULL,
  email         text UNIQUE
);

CREATE TABLE team (
  id               text PRIMARY KEY,
  name             text NOT NULL,
  market           text,
  csm_id           int REFERENCES csm(id),
  leader_name      text NOT NULL,
  leader_role      text DEFAULT 'Team Leader',
  second_contact   text,
  arr              numeric(12,2) NOT NULL,
  renews_on        date NOT NULL,
  plan             text NOT NULL DEFAULT 'Growing Team' CHECK (plan IN ('Solo', 'Growing Team', 'Complete')),
  monthly_ad_spend numeric(10,2),
  avg_commission   numeric(10,2) DEFAULT 9000
);

CREATE TABLE agent (
  id          text PRIMARY KEY,
  team_id     text NOT NULL REFERENCES team(id) ON DELETE CASCADE,
  name        text NOT NULL,
  joined_on   date,
  active      boolean DEFAULT true
);

-- One row per step of the handoff chain, as it happens
CREATE TYPE handoff_step AS ENUM ('conversation', 'transfer', 'answered', 'appointment', 'sitdown', 'closing');

CREATE TABLE handoff_event (
  id          bigserial PRIMARY KEY,
  team_id     text NOT NULL REFERENCES team(id) ON DELETE CASCADE,
  agent_id    text REFERENCES agent(id),
  lead_id     text NOT NULL,
  step        handoff_step NOT NULL,
  at          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON handoff_event (team_id, step, at);
CREATE INDEX ON handoff_event (agent_id, step, at);

CREATE TABLE leader_touch (
  id          bigserial PRIMARY KEY,
  team_id     text NOT NULL REFERENCES team(id) ON DELETE CASCADE,
  csm_id      int REFERENCES csm(id),
  with_leader boolean NOT NULL DEFAULT true,
  summary     text NOT NULL,
  at          timestamptz NOT NULL DEFAULT now()
);

-- Every touch ends with a next step and a date
CREATE TABLE commitment (
  id          bigserial PRIMARY KEY,
  team_id     text NOT NULL REFERENCES team(id) ON DELETE CASCADE,
  touch_id    bigint REFERENCES leader_touch(id),
  text        text NOT NULL,
  due_on      date NOT NULL,
  kept_at     timestamptz
);

CREATE TABLE play_run (
  id          bigserial PRIMARY KEY,
  team_id     text NOT NULL REFERENCES team(id) ON DELETE CASCADE,
  play_id     text NOT NULL,
  signal      text,
  csm_id      int REFERENCES csm(id),
  at          timestamptz NOT NULL DEFAULT now()
);

-- Last 30 days of the handoff chain per team
CREATE VIEW team_funnel_30d AS
SELECT t.id AS team_id,
       count(*) FILTER (WHERE e.step = 'conversation') AS conversations,
       count(*) FILTER (WHERE e.step = 'transfer')     AS transfers,
       count(*) FILTER (WHERE e.step = 'answered')     AS answered,
       count(*) FILTER (WHERE e.step = 'appointment')  AS appts,
       count(*) FILTER (WHERE e.step = 'sitdown')      AS sitdowns,
       count(*) FILTER (WHERE e.step = 'closing')      AS closings
FROM team t
LEFT JOIN handoff_event e ON e.team_id = t.id AND e.at >= now() - interval '30 days'
GROUP BY t.id;

-- Sit-downs per agent by month, the console's north star
CREATE VIEW team_sitdowns_monthly AS
SELECT t.id AS team_id,
       date_trunc('month', e.at) AS month,
       count(*)::numeric / NULLIF((SELECT count(*) FROM agent a WHERE a.team_id = t.id AND a.active), 0) AS sitdowns_per_agent
FROM team t
JOIN handoff_event e ON e.team_id = t.id AND e.step = 'sitdown'
GROUP BY t.id, date_trunc('month', e.at);

-- Agent rows for the Agents tab and the pickup sprint
CREATE VIEW agent_30d AS
SELECT a.id AS agent_id, a.team_id, a.name,
       count(*) FILTER (WHERE e.step = 'transfer') AS transfers,
       count(*) FILTER (WHERE e.step = 'answered') AS answered,
       count(*) FILTER (WHERE e.step = 'sitdown')  AS sitdowns,
       count(*) FILTER (WHERE e.step = 'closing')  AS closings
FROM agent a
LEFT JOIN handoff_event e ON e.agent_id = a.id AND e.at >= now() - interval '30 days'
WHERE a.active
GROUP BY a.id, a.team_id, a.name;

-- Expansion: Thriving teams on a plan below Complete, with cost per sit-down this month.
-- Health and pickup come from the scoring engine; this view supplies the money side.
CREATE VIEW team_growth AS
SELECT t.id AS team_id, t.name, t.plan, t.monthly_ad_spend, f.sitdowns,
       round(t.monthly_ad_spend / NULLIF(f.sitdowns, 0), 2) AS cost_per_sitdown,
       round(1500 / NULLIF(t.monthly_ad_spend / NULLIF(f.sitdowns, 0), 0)) AS extra_sitdowns_for_1500
FROM team t
JOIN team_funnel_30d f ON f.team_id = t.id
WHERE t.plan <> 'Complete' AND t.monthly_ad_spend IS NOT NULL;

-- Promises that are late, for the This Week view
CREATE VIEW promise_overdue AS
SELECT c.*, t.name AS team_name
FROM commitment c JOIN team t ON t.id = c.team_id
WHERE c.kept_at IS NULL AND c.due_on < current_date;
