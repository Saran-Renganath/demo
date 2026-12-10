"""
Showready scoring engine.

Reads raw account data (data/accounts.json), builds each account's
opening-night timeline, scores account health, raises champion and
adoption signals, and recommends the play a CSM should run next.
The React console reads the output (src/data/portfolio.json).

Run:  python3 engine/score_portfolio.py data/accounts.json src/data/portfolio.json
"""
from __future__ import annotations

import json
import sys
from dataclasses import dataclass, asdict, field
from pathlib import Path

# Milestones counted back from opening night (T minus days).
# kind "customer" counts toward show readiness; "csm" is a CS touchpoint.
TEMPLATE = [
    (35, "kickoff", "Kickoff call and production plan", "csm"),
    (30, "created", "Production created", "customer"),
    (24, "seating", "Seating chart built and approved", "customer"),
    (21, "pricing", "Ticket types and prices set", "customer"),
    (21, "readiness", "Readiness check at T-21", "csm"),
    (18, "showpage", "Show page live with cast photos", "customer"),
    (14, "onsale", "Tickets on sale and launch email sent", "customer"),
    (12, "onsale_check", "On-sale health check", "csm"),
    (10, "fundraiser", "Fundraiser page live", "customer"),
    (7, "crew", "Front of house crew trained", "customer"),
    (3, "scanner", "Scanner and walk-up test", "customer"),
    (0, "opening", "Opening night", "event"),
    (-3, "recap", "Post-show recap sent to the board", "csm"),
]
CUSTOMER_TASKS = [m for m in TEMPLATE if m[3] == "customer"]

SIGNAL_PLAY = {
    "readiness_gap": "readiness_check",
    "seating_late": "seating_concierge",
    "no_understudy": "understudy_ask",
    "champion_leaving": "champion_handover",
    "email_bounced": "champion_handover",
    "login_gap": "reengage",
    "back_after_break": "refresher",
    "crew_untrained": "crew_path",
    "renewal_soon": "season_recap",
}


@dataclass
class Signal:
    type: str
    severity: str  # "high" | "medium"
    title: str
    detail: str
    play: str


@dataclass
class Scored:
    id: str
    health: int
    health_label: str
    readiness: int
    expected: int
    crew_pct: int
    milestones: list = field(default_factory=list)
    signals: list = field(default_factory=list)


TITLES = {"dr.", "dr", "mr.", "ms.", "mrs.", "prof."}


def first_name(name: str) -> str | None:
    """First name for copy, skipping titles. None when the seat is empty."""
    if name.lower().startswith("open role"):
        return None
    parts = [w for w in name.split() if w.lower() not in TITLES]
    return parts[0] if parts else name


def timeline(acct: dict) -> list[dict]:
    t_now, late = acct["opening_in"], set(acct.get("late", []))
    rows = []
    for t, mid, name, kind in TEMPLATE:
        if t > t_now:
            status = "late" if mid in late else "done"
        elif t == t_now:
            status = "due"
        else:
            status = "upcoming"
        rows.append({"t": t, "id": mid, "name": name, "kind": kind, "status": status})
    return rows


def readiness(rows: list[dict]) -> tuple[int, int]:
    """Actual vs expected share of customer tasks done at this point in the countdown."""
    cust = [r for r in rows if r["kind"] == "customer"]
    done = sum(r["status"] == "done" for r in cust)
    due = sum(r["status"] in ("done", "late") for r in cust)
    return round(done / len(cust) * 100), round(due / len(cust) * 100)


def crew_pct(acct: dict) -> int:
    total = sum(c["total"] for c in acct["crew"])
    return round(sum(c["done"] for c in acct["crew"]) / total * 100) if total else 0


def signals(acct: dict, actual: int, expected: int, crew: int) -> list[Signal]:
    out: list[Signal] = []
    first = first_name(acct["lead"]["name"])
    gap = actual - expected

    def add(kind, sev, title, detail):
        out.append(Signal(kind, sev, title, detail, SIGNAL_PLAY[kind]))

    if gap <= -10:
        add("readiness_gap", "high" if acct["opening_in"] <= 21 else "medium",
            f"{abs(gap)} points behind plan",
            f"{actual}% show ready at T-{acct['opening_in']}, plan says {expected}%")
    if "seating" in acct.get("late", []):
        add("seating_late", "high", "Seating chart is late",
            "Blocks on-sale. Offer the concierge build")
    if acct["understudy"] is None:
        add("no_understudy", "high" if acct["renewal_in"] <= 90 else "medium",
            "Single-threaded account",
            f"Only {first} knows how this account runs" if first else "No lead or backup in place")
    leaving = acct.get("school_year_end_in")
    if leaving is not None and leaving <= 60:
        add("champion_leaving", "high", "Champion may leave soon",
            f"School year ends in {leaving} days")
    if acct["email_bounced"]:
        add("email_bounced", "high", "Lead email is bouncing",
            "The main contact may have left the organization")
    if acct["last_login"] >= 30:
        add("login_gap", "high" if acct["opening_in"] <= 30 else "medium",
            f"No login in {acct['last_login']} days", "Nobody has opened the account this season")
    if acct["break_days"] >= 60 and acct["opening_in"] <= 35:
        add("back_after_break", "medium", f"Back after {acct['break_days']} days",
            "Product changed since their last show. Refresher due")
    if acct["crew"] and crew < 50 and acct["opening_in"] <= 21:
        add("crew_untrained", "medium", f"Crew {crew}% trained",
            f"Opening in {acct['opening_in']} days")
    if acct["renewal_in"] <= 60:
        add("renewal_soon", "medium", f"Renewal in {acct['renewal_in']} days",
            "Send the season recap before the board meets")
    return out


def health(acct: dict, sigs: list[Signal], gap: int) -> int:
    score = 100
    weights = {"no_understudy": 14, "champion_leaving": 16, "email_bounced": 18,
               "login_gap": 18, "crew_untrained": 8, "seating_late": 6, "back_after_break": 4}
    for s in sigs:
        score -= weights.get(s.type, 0)
    if gap < 0:
        score -= min(28, round(abs(gap) * 0.9))
    # Softer drags: untrained crew and quiet weeks
    trained = crew_pct(acct) if acct["crew"] else 0
    score -= round((100 - trained) / 12)
    score -= min(6, acct["last_login"] // 3)
    if acct["renewal_in"] <= 60 and score < 80:
        score -= 6  # risk compounds close to renewal
    return max(5, min(100, score))


def label(score: int) -> str:
    return "Healthy" if score >= 75 else "Watch" if score >= 50 else "At risk"


def score(acct: dict) -> Scored:
    rows = timeline(acct)
    actual, expected = readiness(rows)
    crew = crew_pct(acct)
    sigs = signals(acct, actual, expected, crew)
    h = health(acct, sigs, actual - expected)
    sev = {"high": 0, "medium": 1}
    sigs.sort(key=lambda s: sev[s.severity])
    return Scored(acct["id"], h, label(h), actual, expected, crew, rows, [asdict(s) for s in sigs])


def main(src: str, dst: str) -> None:
    raw = json.loads(Path(src).read_text())
    scored = {a["id"]: asdict(score(a)) for a in raw["accounts"]}
    accounts = [{**a, **scored[a["id"]]} for a in raw["accounts"]]
    accounts.sort(key=lambda a: a["health"])

    kpis = {
        "accounts": len(accounts),
        "opening_30": sum(a["opening_in"] <= 30 for a in accounts),
        "behind_plan": sum(any(s["type"] == "readiness_gap" for s in a["signals"]) for a in accounts),
        "single_threaded": sum(a["understudy"] is None for a in accounts),
        "renewing_60": sum(a["renewal_in"] <= 60 for a in accounts),
        "at_risk": sum(a["health_label"] == "At risk" for a in accounts),
    }
    out = {"csm": raw["csm"], "kpis": kpis, "accounts": accounts}
    Path(dst).parent.mkdir(parents=True, exist_ok=True)
    Path(dst).write_text(json.dumps(out, indent=1))
    print(f"Scored {len(accounts)} accounts -> {dst}")
    for a in accounts:
        print(f"  {a['health']:>3}  {a['health_label']:<8} {a['name']:<32} "
              f"{a['readiness']:>3}%/{a['expected']:>3}%  signals={len(a['signals'])}")


if __name__ == "__main__":
    main(*(sys.argv[1:3] if len(sys.argv) >= 3 else ("data/accounts.json", "src/data/portfolio.json")))
