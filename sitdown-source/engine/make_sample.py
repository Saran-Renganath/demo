"""Builds the sample book of strategic teams for Sit-Down.

Every team's funnel is the sum of its agents, so the team view and the
agent view always agree. Deterministic: same seed, same book.
"""
import json
import random
import sys

FIRST = ["Alicia", "Ben", "Carla", "Devin", "Elena", "Frank", "Grace", "Hector", "Isla", "Jamal", "Kira", "Luis",
         "Maya", "Nate", "Olivia", "Pete", "Quinn", "Rosa", "Sam", "Tara", "Umar", "Vera", "Wes", "Xena", "Yusuf", "Zoe",
         "Aaron", "Bianca", "Cole", "Dina", "Eli", "Fiona", "Gus", "Hana", "Ivan", "Jade"]
LAST = ["Moreno", "Clarke", "Nguyen", "Patel", "Sullivan", "Okafor", "Kim", "Brennan", "Lopez", "Fischer", "Reed",
        "Haddad", "Turner", "Silva", "Ward", "Cho", "Barnes", "Ito", "Grant", "Novak", "Price", "Mendez", "Hale", "Ross"]

# id, name, leader, leader role, market, agents, arr, renewal_in, leader_touch, avg_commission,
# history (sit-downs per agent, 6 months, oldest first), pickup, second contact, special
TEAMS = [
    ("harbor-pine", "Harbor & Pine Realty Group", "Marcus Bell", "Team Leader", "Charlotte, NC", 18, 54000, 47, 16, 9200,
     [3.3, 3.5, 3.4, 3.0, 2.6, 2.1], 0.52, "Tasha Greene, Operations Manager", "hero"),
    ("coastal-key", "Coastal Key Partners", "Renee Duarte", "Team Leader", "Tampa, FL", 11, 36000, 33, 26, 8600,
     [2.8, 2.9, 2.7, 2.8, 2.6, 2.5], 0.71, None, "promise"),
    ("ridgeline", "Ridgeline Home Team", "Priya Natarajan", "Team Leader", "Denver, CO", 24, 72000, 140, 6, 11800,
     [2.9, 3.1, 3.2, 3.4, 3.6, 4.3], 0.86, "Derek Shaw, ISA Lead", "record"),
    ("lakeshore", "Lakeshore Collective", "Tom Kowalski", "Broker Owner", "Chicago, IL", 15, 45000, 58, 11, 9800,
     [3.0, 3.0, 3.1, 3.0, 3.1, 3.0], 0.78, "Ana Ruiz, Team Admin", "bench"),
    ("desert-sun", "Desert Sun Realty", "Gabe Ortiz", "Team Leader", "Scottsdale, AZ", 9, 27000, 210, 12, 10400,
     [2.4, 2.6, 2.8, 2.9, 3.0, 3.1], 0.81, "Lena Ortiz, Operations", None),
    ("bluebonnet", "Bluebonnet Group", "Kayla Brooks", "Team Leader", "Austin, TX", 20, 60000, 95, 31, 9900,
     [3.2, 3.1, 3.0, 2.9, 2.9, 2.8], 0.67, None, None),
    ("peachtree", "Peachtree Partners", "Darnell Hayes", "Team Leader", "Atlanta, GA", 13, 39000, 175, 8, 8800,
     [3.0, 3.1, 2.9, 3.0, 3.1, 3.2], 0.83, "Monique Hayes, ISA Lead", None),
    ("evergreen", "Evergreen Realty Co.", "Hannah Lindqvist", "Broker Owner", "Seattle, WA", 7, 21000, 120, 13, 12600,
     [2.2, 2.4, 2.3, 2.5, 2.4, 2.6], 0.74, None, None),
    ("magnolia", "Magnolia & Main", "Chris Whitaker", "Team Leader", "Nashville, TN", 16, 48000, 22, 4, 9100,
     [3.4, 3.5, 3.6, 3.5, 3.7, 3.8], 0.88, "Jess Whitaker, Operations", None),
    ("canyon-edge", "Canyon Edge Team", "Sofia Reyes", "Team Leader", "Las Vegas, NV", 12, 36000, 260, 19, 8400,
     [3.1, 2.9, 2.6, 2.4, 2.2, 2.0], 0.58, None, None),
    ("tidewater", "Tidewater Home Group", "Owen Fitzgerald", "Team Leader", "Virginia Beach, VA", 10, 30000, 80, 7, 8900,
     [2.8, 2.9, 3.0, 2.9, 3.0, 3.0], 0.79, "Claire Dunn, ISA", None),
    ("summit-peak", "Summit Peak Realty", "Julia Park", "Broker Owner", "Salt Lake City, UT", 22, 66000, 150, 10, 10100,
     [2.7, 2.9, 3.0, 3.2, 3.3, 3.5], 0.82, "Mark Ellis, Team Admin", None),
]

COLORS = ["#92140C", "#2F5D8A", "#3F7A57", "#8A5A2B", "#5B4B8A", "#1E1E24", "#A14B2F", "#2D6E6E", "#7A3E5C", "#4A5A2B",
          "#6A4E3A", "#34506B"]

COMMITMENTS = {
    "harbor-pine": [("Send Marcus the agent-by-agent pickup breakdown", 2, False),
                    ("Recap the October seller campaign results", -12, True)],
    "coastal-key": [("Share Q4 seller campaign results with Renee", -4, False)],
    "ridgeline": [("Draft Priya's record-month note for her team meeting", 3, False)],
    "lakeshore": [("Book a working session with Tom's newest agents", 6, False)],
    "bluebonnet": [("Confirm Kayla's January budget plan", 9, False)],
    "magnolia": [("Send Chris the renewal summary", 1, False)],
    "canyon-edge": [("Walk Sofia through transfer alert settings", -2, False)],
}

PLANS = {"ridgeline": "Growing Team", "summit-peak": "Growing Team", "desert-sun": "Growing Team", "evergreen": "Growing Team",
         "canyon-edge": "Growing Team", "coastal-key": "Growing Team"}

BEST = {
    "harbor-pine": "Alicia Moreno answered a Saturday-morning AI transfer, met the sellers that afternoon and listed a $610K home the next week.",
    "ridgeline": "The team's best month on record: 103 sit-downs, with every agent holding at least two.",
}


def build(seed=7):
    rnd = random.Random(seed)
    used = set()
    out = []
    for i, (tid, name, leader, role, market, n, arr, renewal, touch, comm, hist, pickup, second, special) in enumerate(TEAMS):
        spa = hist[-1]
        target_sit = round(spa * n)
        transfers_total = max(n * 8, round(target_sit / 0.75 / 0.72 / pickup) + 4)
        agents = []
        used_f, used_l = {"Alicia"}, {"Moreno"}
        weights = [rnd.uniform(0.6, 1.4) for _ in range(n)]
        wsum = sum(weights)
        for k in range(n):
            while True:
                fn, ln = rnd.choice(FIRST), rnd.choice(LAST)
                nm = fn + " " + ln
                if nm not in used and fn not in used_f and (ln not in used_l or len(used_l) >= len(LAST)):
                    used.add(nm); used_f.add(fn); used_l.add(ln)
                    break
            tenure = rnd.choice([4, 7, 11, 14, 20, 26, 33, 41, 52])
            tr = max(2, round(transfers_total * weights[k] / wsum))
            p = min(0.98, max(0.15, rnd.gauss(pickup, 0.08)))
            if special == "hero":
                if k == 0:
                    nm, tenure, p = "Alicia Moreno", 38, 0.94
                elif k <= 7:
                    p = min(0.98, rnd.uniform(0.72, 0.9))
                elif k <= 10:
                    p = rnd.uniform(0.55, 0.7)
                else:
                    tenure = rnd.choice([2, 3, 4, 5])
                    p = rnd.uniform(0.18, 0.34)
            agents.append({"id": f"{tid}-a{k}", "name": nm, "tenure": tenure, "transfers": tr, "answered": round(tr * p)})
        # sit-downs: spread the team total across agents by answered, with a little noise
        answered_sum = sum(a["answered"] for a in agents) or 1
        raw = [a["answered"] / answered_sum * target_sit * rnd.uniform(0.8, 1.2) for a in agents]
        if special == "hero":
            for idx in range(11, n):
                raw[idx] *= 0.15
        if special == "bench":
            for idx in range(n - 7, n):
                raw[idx] = 0
        scale = target_sit / (sum(raw) or 1)
        sits = [int(round(r * scale)) for r in raw]
        drift = target_sit - sum(sits)
        order = sorted(range(n), key=lambda j: -raw[j])
        j = 0
        while drift != 0:
            idx = order[j % n]
            if drift > 0:
                sits[idx] += 1; drift -= 1
            elif sits[idx] > 0:
                sits[idx] -= 1; drift += 1
            j += 1
        for a, s in zip(agents, sits):
            s = min(s, a["answered"]) if a["answered"] else 0
            a["sitdowns"] = s
            a["appts"] = min(a["answered"], s + round(s * rnd.uniform(0.25, 0.45)) + (1 if a["answered"] > s else 0))
            a["closings"] = 0
        total_sit = sum(a["sitdowns"] for a in agents)
        close_target = max(1, round(total_sit * rnd.uniform(0.13, 0.18)))
        for a in sorted(agents, key=lambda a: -a["sitdowns"])[:close_target]:
            a["closings"] += 1
        left = close_target - sum(a["closings"] for a in agents)
        for a in sorted(agents, key=lambda a: -a["sitdowns"])[:max(0, left)]:
            a["closings"] += 1
        if special == "hero":
            al = agents[0]
            al["transfers"], al["answered"] = 16, 15
            al["sitdowns"] = 8
            al["sitdowns"] = max(al["sitdowns"], 6)
            al["appts"] = max(al["appts"], al["sitdowns"] + 2)
            al["closings"] = max(al["closings"], 2)
        funnel = {k: sum(a[k] for a in agents) for k in ("transfers", "answered", "appts", "sitdowns", "closings")}
        funnel["conversations"] = round(funnel["transfers"] * rnd.uniform(3.8, 4.4))
        hist = hist[:-1] + [round(funnel["sitdowns"] / n, 1)]
        out.append({
            "id": tid, "name": name, "color": COLORS[i % len(COLORS)], "market": market,
            "leader": {"name": leader, "role": role},
            "second_contact": second,
            "agent_count": n, "arr": arr, "renewal_in": renewal, "leader_touch": touch,
            "avg_commission": comm, "history": hist,
            "plan": PLANS.get(tid, "Complete"), "ad_spend": max(3000, round(n * 380 / 500) * 500),
            "funnel": {k: funnel[k] for k in ("conversations", "transfers", "answered", "appts", "sitdowns", "closings")},
            "agents": agents,
            "commitments": [{"id": f"{tid}-c{j}", "text": t, "due": d, "done": dn}
                            for j, (t, d, dn) in enumerate(COMMITMENTS.get(tid, []))],
            "best_moment": BEST.get(tid),
        })
    return out


if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "data/teams.json"
    with open(path, "w") as f:
        json.dump({"csm": {"name": "Saran Renganath", "title": "Strategic Client Success Manager"}, "teams": build()}, f, indent=1)
    print("wrote", path)
