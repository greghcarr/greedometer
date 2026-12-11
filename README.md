# G.R.E.E.D.O.M.E.T.E.R. 3000

**G**old **R**ecording, **E**stimating, **E**valuating & **D**efinitely-**O**bjective **M**arket **E**xamination **T**ool, **E**xtra-**R**eliable.

Prices, trends and deals from the auction houses of **WoW Forever**, drawn from regular full scans made in game.

Live site: <https://greghcarr.github.io/greedometer/>

## What's on the page

Every section has its own auction house pill, which steps through Horde, Alliance and Neutral, and the page takes on that faction's colors. A ruleset label (Normal (PvE)) sits beside it; it becomes a switch if other rulesets ever get scans.

| Section | What it shows |
|---|---|
| **Price indexes** | 18 baskets (cloth, ore, herbs, flasks, reagents and so on), each tracked as a median-based index over time. Pick one to see the items in it. |
| **Item lookup** | Search any item. You get its tooltip, the lowest price, median, number for sale, listings, its 30-day change and what a vendor pays, plus a Wowhead link. Three charts follow: lowest buyout and median over time, how many were for sale at each scan, and an estimate of how many sold per hour between scans. |
| **Item rankings** | Every item on the auction house, ranked by most expensive, cheapest, most for sale, biggest rise or drop over 30 days, most gold on the market or rarest, with pages. |
| **Disenchant deals** | Items that cost less than the enchanting materials they disenchant into, with the skill needed and the profit. |
| **Items for sale over time** | How many items were for sale at each full scan, per auction house. |

Hover (or tap on a phone) over any item name for its in-game tooltip and icon.

## Where the data comes from

1. **DailyScan**, an addon written for this project, runs a full auction house scan in game every time the auction house is opened, if the last scan is two hours old or more.
2. Every scan is kept in a private, append-only archive. Nothing is ever deleted.
3. A few minutes after the game saves (on logout or /reload), a scheduled task archives any new scans and an export script turns the archive into a few JSON files.
4. The same task publishes those files to the separate [greedometer-data](https://github.com/greghcarr/greedometer-data) repo, which this site reads. The footer of the page shows when that last happened and when the newest scan was taken.

Item icons come from the game's own icon files (via [wago.tools](https://wago.tools)), stored in `icons.json` in the data repo.

## How it's built

The site has no build step and no framework, just static files served by GitHub Pages.

```
greedometer/            this repo: the page
  index.html            the whole page: styles, markup and drawing code
  dash.js               a small runtime: loads the datasets, caches calculations, redraws charts on resize
  base.css              colors, sizes and fonts (dark theme)
  assets/               emblems, coin icons, index icons, faction icons
greedometer-data/       the other repo: the data, served by GitHub Pages too
  scans.json  items.json  history.json  tooltips.json  sales.json  icons.json
```

The page loads its data from `../greedometer-data/`, a relative path. That one address works both on github.io (`/greedometer/` next to `/greedometer-data/`) and on a local server holding both folders side by side.

Charts are drawn with [d3](https://d3js.org) 7.9, loaded from jsDelivr.

### Two repos, so data updates stay small

The site and the data are kept apart on purpose:

- **A design change** is a normal commit to this repo.
- **A data update** never touches this repo. The data repo is rebuilt as a single fresh commit each time and force-pushed, so it always holds just the latest data and never grows.

## Running it locally

You need Python 3 and both repos checked out side by side, in one folder, under their usual names:

```
some-folder/
  greedometer/
  greedometer-data/
```

Then, from `some-folder`:

```
python -m http.server 8765 --bind 127.0.0.1
```

Open <http://localhost:8765/greedometer/>.

The project's own setup also uses a dev server with live reload, which reloads the page whenever a file changes. It lives with the private tools; see [CLAUDE.md](CLAUDE.md).

## Credits

- Auction house data collected in game with DailyScan.
- World of Warcraft names, item data and icons belong to Blizzard Entertainment. This project is not affiliated with Blizzard Entertainment.
- Built with [Claude Code](https://claude.com/claude-code).
