"""Sit-Down scoring engine.

Reads a book of strategic teams and scores each one on the things a CSM can
move: momentum in sit-downs per agent, live-transfer pickup, agent coverage,
contact with the team leader, and promises kept. Raises signals and picks the
one play to run first. src/lib/score.ts implements the same rules for the
browser; scripts/parity.ts checks that both give identical results.

Usage: python3 engine/score_book.py data/teams.json [out.json]
"""
import json
import math
import sys

PICKUP_TARGET = 0.8
GROW_STEP = 1500  # extra monthly ad budget proposed in the Grow the budget play


def rnd(x):
    """Round half up, the way JavaScript's Math.round does."""
    return math.floor(x + 0.5)


def clamp(x, lo, hi):
    return max(lo, min(hi, x))


def score(t):
    f = t["funnel"]
    n = max(1, t["agent_count"])
    spa = f["sitdowns"] / n
    base_hist = t["history"][:5]
    baseline = sum(base_hist) / len(base_hist) if base_hist else 0
    momentum = clamp((spa / baseline - 0.6) / 0.6, 0, 1) * 35 if baseline > 0 else 0
    pickup = f["answered"] / f["transfers"] if f["transfers"] else 0
    pickup_pts = clamp((pickup - 0.5) / 0.4, 0, 1) * 25
    if t.get("agents"):
        active = sum(1 for a in t["agents"] if a["sitdowns"] > 0)
    else:
        active = t.get("active_agents", 0)
    coverage = active / n
    coverage_pts = clamp((coverage - 0.4) / 0.6, 0, 1) * 20
    touch = t["leader_touch"]
    leader_pts = 10 if touch <= 14 else 5 if touch <= 28 else 0
    overdue = sum(1 for c in t["commitments"] if not c["done"] and c["due"] < 0)
    promise_pts = 10 if overdue == 0 else 5 if overdue == 1 else 0
    # Live transfers only exist from the Growing Team plan up. With none, score the other four parts out of 100.
    if f["transfers"]:
        health = rnd(momentum + pickup_pts + coverage_pts + leader_pts + promise_pts)
    else:
        health = rnd((momentum + coverage_pts + leader_pts + promise_pts) * 100 / 75)
    label = "Thriving" if health >= 75 else "Steady" if health >= 55 else "Needs you"

    signals = []
    if overdue:
        signals.append(("promise_overdue", "high", "close_loop"))
    if f["transfers"] and pickup < 0.65:
        signals.append(("pickup_low", "high", "pickup_sprint"))
    if touch > 21:
        signals.append(("leader_quiet", "high" if t["renewal_in"] <= 90 else "medium", "leader_sitdown"))
    if t["renewal_in"] <= 60:
        signals.append(("renewal_window", "high" if health < 55 else "medium", "value_review"))
    if coverage < 0.6:
        signals.append(("coverage_low", "medium", "bench_activation"))
    if base_hist and spa > 0 and spa >= max(base_hist) * 1.1:
        signals.append(("record_month", "positive", "celebrate_ask"))
    if health >= 75 and (not f["transfers"] or pickup >= 0.75) and baseline > 0 and spa >= baseline * 1.03 and t.get("plan") != "Complete":
        signals.append(("ready_to_grow", "positive", "grow_budget"))

    extra_sit = 0
    gci = 0
    if pickup < PICKUP_TARGET and f["answered"] > 0:
        extra_answered = f["transfers"] * PICKUP_TARGET - f["answered"]
        extra_sit = rnd(extra_answered * f["sitdowns"] / f["answered"])
        close_rate = f["closings"] / f["sitdowns"] if f["sitdowns"] else 0.15
        gci = rnd(extra_sit * close_rate * t["avg_commission"] / 100) * 100

    grow_sit = rnd(GROW_STEP / (t.get("ad_spend", 0) / f["sitdowns"])) if f["sitdowns"] and t.get("ad_spend") else 0

    return {
        "id": t["id"], "health": health, "grow_sitdowns": grow_sit, "label": label,
        "spa": round(spa, 2), "pickup": round(pickup, 3), "coverage": round(coverage, 3),
        "signals": [s[0] for s in signals], "play": signals[0][2] if signals else None,
        "within_reach": {"sitdowns": extra_sit, "gci": gci},
    }


if __name__ == "__main__":
    book = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "data/teams.json"))
    scored = [score(t) for t in book["teams"]]
    if len(sys.argv) > 2:
        json.dump(scored, open(sys.argv[2], "w"), indent=1)
    for s in sorted(scored, key=lambda s: s["health"]):
        print(f'{s["id"]:<14}{s["health"]:>4}  {s["label"]:<10} pickup {s["pickup"]:.0%}  '
              f'play {s["play"] or "-":<16} within reach +{s["within_reach"]["sitdowns"]} sit-downs')
