// Checks that the browser scorer (src/lib/score.ts) and the Python engine agree on every sample team.
import { readFileSync } from 'node:fs'
import { score } from '../src/lib/score'
const book = JSON.parse(readFileSync(process.argv[3] || new URL('../data/teams.json', import.meta.url), 'utf8'))
const py: any[] = JSON.parse(readFileSync(process.argv[2], 'utf8'))
let bad = 0
for (const t of book.teams) {
  const a = score(t), b = py.find(x => x.id === t.id)
  const same = a.health === b.health && a.label === b.label && a.play === b.play &&
    JSON.stringify(a.signals.map(s => s.type)) === JSON.stringify(b.signals) &&
    a.reach.sitdowns === b.within_reach.sitdowns && a.reach.gci === b.within_reach.gci && a.grow.sitdowns === b.grow_sitdowns
  if (!same) { bad++; console.log('MISMATCH', t.id, { ts: [a.health, a.label, a.play, a.reach], py: [b.health, b.label, b.play, b.within_reach] }) }
}
console.log(bad ? `${bad} mismatches` : `All ${book.teams.length} teams match: health, label, signals, play and within-reach`)
process.exit(bad ? 1 : 0)
