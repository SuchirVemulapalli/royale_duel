# Royale Duel

A real-time, two-player lane battler that runs entirely in the browser. You and a friend connect **directly to each other (peer-to-peer over WebRTC)** with a 5-letter room code — no game server needed.

It's an unofficial fan project, made for learning, that recreates Clash Royale's gameplay: all **124 cards** at **max level (16)**, plus Evolutions, Hero abilities, Champions, and the four tower troops.

> **Not affiliated with, endorsed by, or connected to Supercell.** Clash Royale and its card names are Supercell's trademarks. Card stats are compiled from public fan sites (see [Stats and accuracy](#stats-and-accuracy)). All artwork in this repo is original and drawn in code; no Supercell art or assets are included.

---

## Contents
- [Quick start](#quick-start)
- [Put it online with GitHub Pages](#put-it-online-with-github-pages)
- [Playing with a friend](#playing-with-a-friend)
- [How to play](#how-to-play)
- [Running it locally (for development)](#running-it-locally-for-development)
- [Project structure](#project-structure)
- [How it works](#how-it-works)
- [Stats and accuracy](#stats-and-accuracy)
- [Known limitations](#known-limitations)
- [License](#license)

---

## Quick start

The whole game is one file: **`index.html`**.

1. Download or clone this repo.
2. Double-click `index.html` to open it in Chrome, Edge, Firefox or Safari.
3. Click **Play vs bot** to practise, or **Create room** to play a friend.

You need an internet connection for online play (to load the connection library and exchange the room code). Practice mode also works offline.

---

## Put it online with GitHub Pages

Hosting the game gives you a link you can send to friends, so they don't need the file.

1. Push this repo to GitHub (see [Creating the repo](#creating-the-repo) below if you haven't yet).
2. On GitHub, open the repo → **Settings** → **Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Push any commit to `main` (or open **Actions → Deploy to GitHub Pages → Run workflow**).
5. When the workflow finishes, your game is live at
   `https://suchirvemulapalli.github.io/royale_duel/`

The workflow in `.github/workflows/pages.yml` runs the tests, builds `index.html` from `src/`, and publishes it. Free GitHub Pages requires the repo to be **public** (private-repo Pages needs a paid plan).

### Creating the repo

```bash
cd royale_duel
git init
git add .
git commit -m "Royale Duel"
git branch -M main
git remote add origin https://github.com/SuchirVemulapalli/royale_duel.git
git push -u origin main
```

(Create an empty repo named `royale_duel` on github.com first, without a README, then run the commands above.)

**Other free hosts:** drag `index.html` onto [Netlify Drop](https://app.netlify.com/drop), or upload it to itch.io as an HTML game.

---

## Playing with a friend

**With a room code (easiest)**
1. One player clicks **Create room**. A 5-letter code appears.
2. Send the code to your friend; they type it in and click **Join**.
3. The match starts as soon as they connect. Each player builds their own deck first.

**Without a server (copy & paste)**
If the room code doesn't connect (some school or work networks block it), open **"Room code not working? Connect manually"** on the menu:
1. Host clicks **I'm hosting: make invite** and sends the invite text to their friend (any chat app works).
2. Friend pastes it, clicks **Make reply**, and sends the reply text back.
3. Host pastes the reply and clicks **Connect**.

Both players must be on the **same version** of the game.

### Troubleshooting connections

| What you see | What it means | Fix |
|---|---|---|
| "No room with that code" | Typo, or the host left / refreshed | Check the code; host clicks **Create room** again |
| Stuck on "Reaching the room server…" | The PeerJS matchmaking server can't be reached | Try again in a minute, or use **Connect manually** |
| "Your friend was found, but the direct connection is being blocked…" | Both browsers met, but a router/firewall blocks the direct link | Add a free relay key (below), or try a phone hotspot |

**Relay key (TURN).** Some networks block direct browser-to-browser connections. A relay server fixes this by passing the traffic along. Create a free account at [Open Relay by Metered](https://www.metered.ca/tools/openrelay/) (20 GB/month free), copy your API key, then in the game open **Connection help → relay key**, paste it and click **Save**, on **both** devices. To bake the key into your hosted copy instead, set `DEFAULT_RELAY_KEY` at the top of `src/app.js` and push.

Both players must be on the latest version: refresh the page (Ctrl+F5 / Cmd+Shift+R) after any update.

---

## How to play

- **Deck:** tap **Edit deck** to pick 8 cards and a tower troop (Tower Princess, Cannoneer, Dagger Duchess or Royal Chef). The first two slots are special: set a card there to **Evo** or **Hero** if it has one. Max one Champion. Your deck is saved in the browser.
- **Placing cards:** tap a card, then tap the arena (or drag it). Red-shaded tiles are where you can't place troops. Keys **1–4** select cards on a keyboard.
- **Elixir:** you start with 5 and it refills at 1 per 2.8 s, up to 10.
- **Match:** 3 minutes; the last minute is **double elixir**. If crowns are tied, **2 minutes of overtime** (first minute 2×, last minute 3×) where the first crown wins. If it's still tied, the player whose weakest tower has more health left wins.
- **Evolutions:** an Evo card evolves after it's been played its required number of times; its card glows purple with an **EVO** badge when the next play will be evolved.
- **Heroes and Champions:** while the unit is alive, an ability button appears above your cards; tap it and pay its elixir cost to use it. Only one Champion can be on the field at a time.
- **Towers:** destroying a princess tower gives 1 crown and lets you place troops deeper on that side. The King Tower wakes up when it's damaged or a princess tower falls. Destroying it wins instantly (3 crowns).

---

## Running it locally (for development)

Requirements: [Node.js](https://nodejs.org) 18 or newer. There are no npm dependencies to install.

```bash
npm run build      # inline src/*.js into src/template.html → index.html
npm start          # build, then serve at http://localhost:8080
npm test           # headless engine tests (bot matches + mechanic checks)
npm test -- 80     # run more bot matches for wider card coverage
```

Edit files in `src/`, then run `npm run build` (or `npm start`) to regenerate `index.html`. To test multiplayer on one computer, open `http://localhost:8080` in two browser windows.

---

## Project structure

```
royale_duel/
├── index.html                 Built, self-contained game (what you open / host)
├── src/
│   ├── template.html          Page layout and CSS (scripts are inlined at build)
│   ├── data.js                Every card, sub-unit and tower troop at level 11
│   ├── sim.js                 Game engine: rules, units, spells, abilities, bot
│   ├── art.js                 Original sprites, animations, particles, arena
│   └── app.js                 Menu, deck builder, networking, rendering, input
├── tools/
│   ├── build.mjs              Builds index.html
│   └── serve.mjs              Tiny local web server
├── tests/run-tests.mjs        Headless engine tests
├── .github/workflows/pages.yml  Test + build + deploy to GitHub Pages
└── package.json
```

---

## How it works

**Host-authoritative networking.** The player who creates the room runs the real simulation (`sim.js`) at 30 ticks per second. 20 times a second it sends the guest a compact snapshot of the battlefield. The guest only sends its actions (play card X at position Y, use ability on unit Z). The host validates every action (elixir, placement, cooldowns), so a guest can't cheat by editing their page. The guest's screen smooths movement between snapshots, and each player sees their own towers at the bottom.

**Connection.** [PeerJS](https://peerjs.com) (loaded from a CDN) uses its free public server only to introduce the two browsers; after that, game data flows directly between players over a WebRTC data channel. The manual mode skips that server entirely by having you copy the connection offer/answer yourself.

**Engine (`sim.js`).** Pure logic with no DOM access, so it also runs in Node for tests. It covers targeting (ground/air/buildings, sight range, retargeting), bridge pathing and river-jumping, collisions by mass, projectiles, splash, chain lightning, damage ramp-up, charge/dash/jump, knockback, stun/freeze/slow/rage, shields, death damage and spawns, spawner buildings, lingering spells, rolling spells, crown-tower damage reductions, Evolutions, Hero and Champion abilities, and tower troops.

**Art (`art.js`).** Every unit is drawn each frame from simple parts (bodies, tunics in team colours, hats, weapons) with walk cycles, attack swings, flapping wings, hit flashes, damage numbers, death effects and spell particles. Card portraits in the hand and deck builder are rendered from the same sprites.

**Level scaling.** `data.js` stores level-11 stats exactly as listed by the source. `sim.js` multiplies hitpoints, damage, shields and healing by 1.1⁵ (≈ ×1.61) at load time to reach level 16, matching the game's ~10% per level.

---

## Stats and accuracy

| Rule | Value used | Matches the game? |
|---|---|---|
| Elixir regeneration | 1 per 2.8 s, max 10, start with 5 | Yes |
| Double elixir | Last 60 s of regulation | Yes |
| Overtime | 2 min: 1st minute 2×, 2nd minute 3× | Yes |
| Deck / hand | 8 cards, 4 in hand + next card | Yes |
| Card elixir costs | From royaletools.com (Dec 2026) | Yes |
| Card stats | royaletools level-11 values × 1.1⁵ | Within rounding (±1–2) |
| Princess Tower | 4915 HP, 7.5 range, 0.8 s hit speed | Within ~1% |
| King Tower | 7754 HP, 174 dmg, 7 range, 1.0 s | Derived from level-14 figures |

**Mechanics that are approximations** because the sources didn't document them: Mirror, Clone, Tornado's pull strength, Ronin's parry, Royal Chef's timing (every 40 s), Hero abilities in general, Mighty Miner's middle damage stage, Skeletrooper damage, the Tombstone Hero ability, and Minion Giant being a flying unit. Cards whose evolution cycle count wasn't listed use 2. Spirit Empress comes out in her 6-elixir air form if you have 6+ elixir when you place her, otherwise her 3-elixir ground form. Arena tower and bridge positions are close to, but not measured from, the real arena.

To change any number, edit `src/data.js` (level-11 values) and rebuild.

---

## Known limitations

- **Strict networks:** some school/work Wi-Fi blocks direct peer-to-peer connections. Fixing that needs a TURN relay server, which isn't included.
- **Host advantage:** the guest's actions arrive a fraction of a second later than the host's.
- **The bot is simple:** it's there for practice and testing, not a real challenge.
- **No spectators, replays, or ranked play.**

---

## License

The code in this repository is released under the [MIT License](LICENSE). That covers only the code and original artwork written for this project; it grants no rights to Supercell's trademarks or game content.
