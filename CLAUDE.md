# CLAUDE.md: G.R.E.E.D.O.M.E.T.E.R. site

Notes for Claude Code sessions working on this repo. Start with [README.md](README.md) for what the project is.

## Folder layout on Greg's machine

Four folders sit side by side in one parent folder:

| Folder | What it is | On GitHub |
|---|---|---|
| `greedometer/` | **This repo.** The page. Edit it here. | public, GitHub Pages |
| `greedometer-data/` | The data the page reads. Never edit it by hand: `publish_data.py` writes it. | public, GitHub Pages |
| `wow-forever-data/` | Private tools and archive: DailyScan's append-only AH scan history (`ah-history/`), addon saves, the export and publish scripts. | **local only, never push it** |
| `pages-test/` | Junctions to `greedometer` and `greedometer-data`, so a local server sees them like github.io does. | no |

The WoW Forever addons (DailyScan, which collects the data) live in the game's own `_forever_` folder, outside these repos.

## The dev loop: Greg sees every change at once

Greg keeps <http://localhost:8765/greedometer/> open in his own browser. When you save any file here, that page reloads itself within half a second.

- **The server:** `python -I ../wow-forever-data/tools/dev_server.py`. It serves `pages-test` on 127.0.0.1:8765 and watches both repo folders, skipping `.git`.
  - It adds a small reload script to each HTML page as it serves it. Nothing goes into the site's files.
  - Every response has `Cache-Control: no-store`.
- **Start it before editing.** Check with `curl -s -o /dev/null -w "%{http_code}" http://localhost:8765/greedometer/`.
  - From the WoW folder, it's the `greedometer-local` entry in `.claude/launch.json`; start it with `preview_start`.
  - Otherwise run it in the background.
- **Edit `index.html`, `dash.js`, `base.css` and `assets/` directly.** There is no build step.
- **After a JS change**, pull the `<script>` blocks out to a scratch file and run `node --check` on it, then look at the page in the browser pane.

## Publishing

- **Design changes:** commit here and push to `origin main` **only when Greg says so**. He looks at them on localhost first.
  - End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - GitHub Pages updates about a minute after a push.
- **Data:** published by itself (since 2026-12-10). The Windows scheduled task "Greedometer auto-publish" runs `wow-forever-data/tools/auto_publish.py` every 5 minutes, hidden. When the game has saved DailyScan's file (logout or /reload) and it has been quiet for a minute, it runs, from `wow-forever-data`:
  1. `lua5.1 tools/sync.lua --no-push` archives the new scans, re-exports the JSONs and commits locally.
  2. `python -I tools/icons.py --fetch` adds icons for new items (Greg's standing OK to download them; the wago.tools table is kept in `cache/`). When new items' icon file IDs aren't in that table and the game has patched since it was downloaded, it fetches the table for the installed build first (since 2026-12-18; `cache/manifest_build.json` records which build it is).
  3. `python -I tools/publish_data.py --push`, only when there's a scan the site doesn't have (or new icons): writes the rows-only JSONs, icons.json and updated.json into `greedometer-data`, makes that repo's single commit afresh and force-pushes it.

  Its log is `wow-forever-data/logs/auto_publish.log`; check it when the footer's times look stale. The same three commands still work by hand.
  `updated.json` (`published`, `latest_scan`, Unix seconds) feeds the page's footer.

  This repo is never touched by a data update.
- **Retired:** `tools/build_site.py` built this page from the old Claude artifact copy (`wow-forever-data/dashboard/index.html`, now frozen). It refuses to run, because it would overwrite this page. The Claude artifact version is retired too: Claude's formatting is no longer a concern.

## How the page works

- **`index.html` holds everything:** styles, markup and the drawing code. The code is one big script in the `A` namespace (`A.money`, `A.color`, `A.seen`, `A.placeTip` and so on). Comments record why each choice was made and when Greg asked for it.
- **`dash.js` is our small runtime**, kept from the Claude era:
  - `dash.data(id)` returns `{status: 'loading'|'ok'|'error', data}` and fetches `window.DASH_CONFIG.datasets[id]` on first use.
  - `dash.calc(id, {inputs, fn})` is a cached calculation that reruns when its inputs change. The page's calcs are `latest`, `deDeals`, `indexes`, `indexNow`, `indexItems` and `scanCount`.
  - `dash.draw(name, fn | {mount, update, unmount})` registers a drawing for every `[data-draw=name]` element; `dash.draw(name)` redraws it. Drawings redraw after each dataset load and when their element's width changes.
  - `dash.colors` holds the series colors.
- **Datasets** (`DASH_CONFIG` in the `<head>`) point at `../greedometer-data/*.json`. History arrays may arrive as JSON text, and the page handles both forms. Field reference: the data repo's README.
- **Icons:** `A.ICONS_URL` points at `../greedometer-data/icons.json`, which holds base64 JPEGs keyed by item ID.
- **Pictures** are in `assets/`. The originals and their sources are recorded in `wow-forever-data/dashboard/icons/`.

## Rules

- **Privacy: both repos are public.** No email, no local paths and no account details go in any file here or in the data.
  - `publish_data.py` strips the exports' `meta` block, because it holds names and paths.
  - Treat Greg's details as private.
- **Never delete or rewrite anything in `wow-forever-data`** (scans above all). The data repo's force-push is by design: the full history lives in the archive.
- **No em dashes in page text.**
- **Downloads** (new icons, pictures) need Greg's explicit OK first, stating the filename, source and size.
- Greg is short on in-game gold: the page informs, it doesn't push purchases.
- Don't base anything on Auctionator's or Syndicator's source code.

## Tried and removed: don't bring these back

pies; centered Items header and chart legend; the indexes help line; the "Best use" line; the old Items list; the "Click a row" hint; per-ruleset pill colors; whole-row folding; the markup sort; the "Auction houses, last scan" tooltip lines; cogs and the sticker on the title; the "Tool for exploring..." line; the info "i" by the title; the top search bar; the Ruleset dropdown; the top auction house cards; the "For WoW Forever's auction houses." line; an emblem that follows the scroll.

## Current design, in brief

- **Title:** a gold G.R.E.E.D.O.M.E.T.E.R. with a "3000" plate. Hovering or tapping the title shows what the letters stand for.
- **Faction colors** follow each section's auction house pill: a glow from the top, emblems and a 12% tint on the section panels.
- **One faint faction emblem per section**, behind its tallest chart or list (Horde or Alliance crest, a goblin head for Neutral).
- **Section width:** sections are at most half the screen wide on screens 1100px or wider, and fill the window on smaller ones.
- **Tooltips** stay inside the visible window (`A.seen`).
- **Items not seen in the latest scan** show "Last lowest" / "Last median", For sale 0, Listings 0 and a "last seen" line.
