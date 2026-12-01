# GrindLog

Session manager for poker tournament regs. Log every buy-in while you play, get a report when you stop, and see weekly, monthly and custom reports. Spec: [`../ideas/poker-session-manager.md`](../ideas/poker-session-manager.md).

## Online version

A private online copy runs at https://claude.ai/artifact/1HWCmJAUp6Necn3JuWU1Nm (only people it's shared with can open it).
To update it after a change: `npm run build:artifact`, then republish `dist-artifact/index.html` with its `assets/` files.
That build has no CSV/backup downloads or printing (the page's sandbox blocks them) and doesn't keep the current screen on reload.

## Run it

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

Other commands:

```bash
npm test         # unit tests for the stats math
npm run build    # production build in dist/
npm run lint
```

## What's in v1

- **Sessions:** start/stop with a live timer, breaks, tags, mental state before/after, tilt flag, notes. Past sessions can be edited.
- **Tournaments:** site, name, format (MTT/SNG/Spin/Satellite), speed, bounty type, buy-in split into prize + rake, field size. Results: re-entries ("+1 bullet" button), add-ons, finish, cash, bounties, satellite tickets, notes.
- **End-of-session report:** result, full stats, comparison with your last 30 days (e.g. "you played above your usual ABI"), week/month running totals.
- **Weekly and monthly reports:** stats with change vs previous period, rakeback and net result, biggest downswing, bankroll at end and in ABIs, profit chart, breakdowns by site / format / speed / buy-in level / day or week, top and worst 5 results, CSV export, print to PDF.
- **Custom reports:** any date range or preset, filters (site, format, speed, bounty, buy-in range, tags), group by day/week/month/site/format/speed/buy-in level/tournament, compare with another period, save reports, CSV export.
- **Bankroll:** starting bankroll, currency, rakeback log, JSON backup and restore.

## How the numbers work

- **Cost** of a tournament = (prize + rake) × bullets + add-ons. Bullets = 1 + re-entries.
- **ABI (average buy-in)** = total buy-ins ÷ bullets. Each re-entry counts as another buy-in: a $10 and a $5 tournament give $7.50; re-entering the $10 once gives ($10 + $10 + $5) ÷ 3 = $8.33. Add-on costs are included in total buy-ins.
- **Profit** = cash + bounties + ticket value − cost. **ROI** = profit ÷ cost.
- **ITM** = cashed or won a ticket (bounties alone don't count).
- **Final table** = finished top 9 in a field bigger than 9.
- **Hourly** = profit ÷ playing hours (session length minus breaks). Hidden under 15 minutes.
- Tournaments are dated by the day their session started.

## Limits of v1

- Data is stored in the browser (localStorage) only. Use Bankroll → Download backup.
- One currency for everything.
- Tournaments only (no cash games yet). Manual entry only, no site imports.
