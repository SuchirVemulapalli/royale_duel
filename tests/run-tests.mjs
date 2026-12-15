// Headless tests of the game engine: bot-vs-bot matches with every card, plus mechanic checks.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({ console, Math, Map, Set, JSON, Number, Object, Array, Error });
ctx.globalThis = ctx;
for (const f of ['data.js', 'sim.js']) vm.runInContext(readFileSync(join(root, 'src', f), 'utf8'), ctx, { filename: f });
const Sim = ctx.Sim;
let failed = 0;
const ok = (cond, msg) => { console.log((cond ? '  PASS ' : '  FAIL ') + msg); if (!cond) failed++; };

console.log('Bot-vs-bot matches covering every card:');
const keys = Object.keys(Sim.C);
const played = new Set();
const N = Number(process.argv[2]) || 40;
for (let n = 0; n < N; n++) {
  const deck = off => { const cards = []; let champ = 0, i = off;
    while (cards.length < 8) { const k = keys[i++ % keys.length]; if (cards.some(c => c.k === k)) continue; if (Sim.CHAMP(k)) { if (champ) continue; champ = 1; } cards.push({ k, m: null }); }
    let m = 0; for (const c of cards) { if (m >= 2) break; if (Sim.C[c.k].evo && n % 2) { c.m = 'evo'; m++; } else if (Sim.C[c.k].hero) { c.m = 'hero'; m++; } }
    return { cards, tower: Object.keys(Sim.TOWERS)[n % 4] }; };
  const g = Sim.newGame([deck(n * 8), deck(n * 8 + 4)]);
  for (const s of [0, 1]) for (const k in g.evoCount[s]) g.evoCount[s][k] = 5;
  const b0 = {}, b1 = {};
  try {
    while (!g.over && g.time < 330) {
      const q = [g.queue[0].at(-1), g.queue[1].at(-1)];
      Sim.step(g, 1 / 30); Sim.botThink(g, 0, 1 / 30, b0); Sim.botThink(g, 1, 1 / 30, b1);
      for (const s of [0, 1]) if (g.queue[s].at(-1) !== q[s]) played.add(g.queue[s].at(-1));
      for (const e of g.ents) if (!Number.isFinite(e.x + e.y + e.hp)) throw new Error('NaN on ' + (e.def.n || e.card));
    }
    JSON.stringify(Sim.snapshot(g, 1));
  } catch (err) { failed++; console.log('  FAIL match', n, err.message); }
}
ok(true, `${N} matches finished`);
const champs = keys.filter(Sim.CHAMP);
const missing = keys.filter(k => !played.has(k) && !champs.includes(k));
console.log(missing.length ? '  NOTE the bots never played: ' + missing.join(', ') + ' (try more matches: npm test -- 80)' : '  PASS every non-champion card was played');

console.log('Mechanics:');
function G(extra) { const base = ['knight', 'archers', 'zap', 'arrows', 'cannon', 'goblins', 'bats', 'skeletons', 'fireball'];
  const cards = [...extra.map(k => Array.isArray(k) ? { k: k[0], m: k[1] } : { k, m: null })];
  for (const k of base) if (cards.length < 8 && !cards.some(c => c.k === k)) cards.push({ k, m: null });
  const g = Sim.newGame([{ cards, tower: 'tower-princess' }, { cards: cards.map(c => ({ k: c.k, m: null })), tower: 'tower-princess' }]); g.elixir = [10, 10]; return g; }
const put = (g, s, k, x, y) => { g.hand[s][0] = k; g.elixir[s] = 10; return Sim.play(g, s, 0, x, y); };
const run = (g, t) => { for (let i = 0; i < t * 30; i++) Sim.step(g, 1 / 30); };
let g = G(['hog-rider']); put(g, 0, 'hog-rider', 3, 20); run(g, 8);
let pt = g.ents.find(e => e.tower && e.side === 1 && e.x < 9); ok(pt.hp < pt.maxhp, 'Hog Rider jumps the river and hits a tower');
g = G(['golem']); put(g, 0, 'golem', 9, 24); g.ents.find(e => e.card === 'golem').hp = 0; run(g, 4);
ok(g.ents.filter(e => e.def.n === 'Golemite').length === 2, 'Golem splits into 2 Golemites');
g = G(['inferno-tower']); put(g, 0, 'inferno-tower', 4.5, 21); put(g, 1, 'giant', 3.5, 13); run(g, 12);
ok(!g.ents.some(e => e.card === 'giant'), 'Inferno Tower melts a Giant');
g = G(['the-log']); put(g, 1, 'goblin-gang', 9, 24); run(g, 1.2); put(g, 0, 'the-log', 9, 26); run(g, 2);
ok(g.ents.filter(e => e.side === 1 && !e.tower).length === 0, 'The Log clears Goblin Gang');
g = G(['freeze']); put(g, 0, 'freeze', 3.5, 6.5); run(g, .2);
ok(g.ents.find(e => e.tower && e.side === 1 && e.x < 9).st.stun > 2, 'Freeze freezes towers');
g = G(['elixir-collector']); put(g, 0, 'elixir-collector', 9, 24); g.elixir[0] = 0; run(g, 16.5);
ok(g.elixir[0] > 6.5, 'Elixir Collector pumps elixir');
g = G([['knight', 'evo']]); g.evoCount[0].knight = 2; put(g, 0, 'knight', 9, 20); ok(g.ents.some(e => e.evo), 'Knight evolves after its cycles');
g = G(['mega-knight']); put(g, 1, 'skeleton-army', 9, 22); run(g, 1.5); put(g, 0, 'mega-knight', 9, 22.5); run(g, 2.5);
ok(g.ents.filter(e => e.side === 1 && !e.tower).length === 0, 'Mega Knight spawn damage clears Skeleton Army');
g = G(['mirror', 'fireball']); put(g, 0, 'fireball', 3.5, 6.5); g.hand[0][0] = 'mirror'; g.elixir[0] = 10;
ok(Sim.play(g, 0, 0, 3.5, 6.5) && Math.abs(10 - g.elixir[0] - 5) < .01, 'Mirror replays Fireball for 5 elixir');
g = G(['barbarian-king']); put(g, 0, 'barbarian-king', 9, 24); ok(!put(g, 0, 'barbarian-king', 9, 24), 'Only one Champion at a time');
g = G([]); g.elixir = [0, 0]; run(g, 2.8); ok(Math.abs(g.elixir[0] - 1) < .02, 'Elixir: +1 every 2.8s');
g = G([]); g.time = 125; g.elixir = [0, 0]; run(g, 1.4); ok(Math.abs(g.elixir[0] - 1) < .02, 'Double elixir in the last minute');
g = G([]); g.time = 179.9; run(g, .2); g.time = 240.5; g.ot = true; g.elixir = [0, 0]; run(g, .933); ok(Math.abs(g.elixir[0] - 1) < .03, 'Triple elixir in the last minute of overtime');

console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
