# Session manager for poker regs (v1 spec)

Starting point for the poker reg tool: a reg logs each session and every buy-in in it, gets a report when the session ends, and gets weekly and monthly reports by default. They can also build custom reports.

## 1. What gets recorded

### Session (one grinding block)

| Field | Example | Notes |
|---|---|---|
| Date | 2026-11-30 | |
| Start / end time | 18:02 – 23:47 | Start/stop button; duration calculated |
| Breaks | 15 min | Subtracted from playing time |
| Type | Online / Live | |
| Site(s) / venue | GGPoker, PokerStars | A session can span several sites |
| Currency | USD | Converted to one main currency in reports |
| Mental state (1–5) | 4 | Before and after |
| Tilt flag | Yes/No | |
| Notes | "Played too many tables after 22:00" | |
| Tags | #sunday #study-day | Free tags, usable as report filters |

### Tournament entry (one row per tournament in the session)

| Field | Example | Notes |
|---|---|---|
| Site | GGPoker | |
| Tournament name | Bounty Hunters $54 | |
| Format | MTT / SNG / Spin / Satellite | |
| Speed | Regular / Turbo / Hyper | |
| Bounty type | None / Progressive (PKO) / Mystery | |
| Buy-in | $50 + $4 | Prize part + rake stored separately |
| Re-entries | 1 | Each re-entry = another buy-in |
| Add-ons / rebuys | 0 | |
| Field size | 1,240 | Optional |
| Finish position | 37 | |
| Cash won | $210 | Excluding bounties |
| Bounties won | $85 | |
| Satellite ticket won | $215 ticket | Counted at ticket value |
| Notes / key hands | "Lost AK vs QQ at bubble" | |

### Cash game entry (if they play cash too)

| Field | Example |
|---|---|
| Site, game, stakes | GGPoker, NLH 6-max, $0.50/$1 |
| Buy-in + top-ups | $100 + $100 |
| Cash-out | $260 |
| Hands played | 1,450 (optional) |
| Tables | 4 |

### Monthly extras (not per session)

- Rakeback / rewards received, per site
- Deposits, withdrawals, transfers between sites
- Coaching / software costs (optional, for a true net profit)

## 2. Stats calculated

**Tournaments**

- **Total buy-ins** = sum of (buy-in × entries, incl. re-entries and add-ons)
- **Number of entries**, unique tournaments, re-entry rate
- **ABI (average buy-in)** = sum of tournament buy-ins ÷ number of tournaments (re-entries and add-ons don't change it; a $10 and a $5 tournament = $7.50 ABI)
- **Profit** = cash won + bounties + tickets − total buy-ins
- **ROI** = profit ÷ total buy-ins
- **ITM %** (in the money), final tables, wins
- **Biggest score** and **profit without the biggest score** (shows how much is luck in one result)
- **Bounty share** = bounties ÷ total winnings
- **Hourly** = profit ÷ playing hours; **tournaments per hour**
- **Rake paid** and **rake as % of buy-ins**

**Cash games**

- Profit, $/hour, **bb/100** (if hands entered), hours, hands

**Overall**

- Total profit incl. rakeback, hours played, sessions played
- **Bankroll in ABIs** = current bankroll ÷ ABI (key bankroll-management number for MTT regs)
- Biggest downswing (in $ and in buy-ins), current streak
- Mental state vs results (do they win more when rested?)

## 3. Reports

### End-of-session report (automatic when the session is stopped)

- Duration, sites, number of entries, total buy-ins, ABI
- Profit, ROI, ITM count, best result
- Rake paid this session
- Session compared with their 30-day average (e.g. "ABI $38 vs usual $27: you played above your normal level")
- Their notes and mental-state rating
- Running totals for the week and month so far

### Weekly and monthly reports (default)

- Profit, ROI, ABI, ITM%, hours, hourly, number of entries
- Breakdown by **site**, **format** (MTT/PKO/Spin/SNG/cash), **speed** and **buy-in tier** (e.g. under $11, $11–$55, $55–$215, $215+)
- Profit chart over the period (cumulative line)
- Compared with the previous week/month
- Rakeback received and net result after rakeback
- Bankroll at the end of the period, in $ and in ABIs
- Top 5 best and worst results

### Custom reports

The user chooses:

- **Date range:** any start/end, or presets (today, last 7 days, this year, all time)
- **Filters:** site, format, speed, bounty type, buy-in range, stakes, tags, online/live, mental state
- **Group by:** day, week, month, site, format, buy-in tier, tournament name
- **Metrics to show:** pick from the stats list above
- **Compare:** two periods side by side (e.g. Oct vs Nov)
- **Save** a custom report to rerun it later, and **export** to CSV/PDF (useful for backers and taxes)

## 4. Open questions

1. MTTs only at first, or MTTs and cash from day one?
2. First version as a Google Sheet, or straight to a web/phone app?
3. Manual entry only, or also import from site summaries (e.g. GGPoker PokerCraft exports) later?
4. Does the staking ledger come right after this (sessions feed the backer's makeup automatically)?
