# Poker reg tool: the staking & makeup ledger

Brainstormed by the idea crew (captain, cat, storm, critic) in Nov 2026.

## The problem

Regular poker grinders run a small business but track it with spreadsheets, Notes apps and Telegram arguments:

- **End of session:** log into several sites, write down balances, type the difference into a sheet.
- **End of month:** check rakeback/rewards per site against what was expected (mostly guessing).
- **Settling with a backer (the worst one):** makeup carries month to month, is split across several backers with different deals, and both sides keep their own sheet.
- **Tax time (US):** session-by-session records are expected; most people rebuild the year from memory.

## Why now

- GGPoker reportedly banned all third-party tools (PokerTracker 4, HM3, Hand2Note, HUDs) in Oct 2026, with enforcement around Dec 1. Grinders are rethinking their workflows.
- Reportedly, from the 2026 tax year US gambling losses are only deductible up to 90% of winnings, which makes good records more important. **Verify before using this in marketing.**

## What already exists (don't rebuild it)

- **Bankroll/session apps:** Pokerbase (staking, tax export, multi-currency), Nash Bankroll, Poker Analytics 6, Poler, Left Pocket. Mostly live play with manual entry.
- **Online trackers:** PokerTracker 4, Holdem Manager 3, Hand2Note. Still allowed on many sites other than GG.
- **Gap:** no tool clearly handles **makeup** well, or gives player and backer one shared ledger they both trust.

## The wedge: a shared staking & makeup ledger

One ledger per deal that player and backer both see:

- Deal terms: split %, who pays what, makeup on/off
- Running makeup carried forward, settlement dates, partial action buy-outs
- Automatic "who owes whom" at settlement
- Read-only link for each backer

Why this first: it's the most painful chore, it's money tracking not card playing (no site-rule risk), and **one backer brings their whole stable** (often 3 to 15 players), so it spreads on its own.

## Version 1 (1-2 weekends): Google Sheets template

1. **Sessions** tab, filled from a Google Form on your phone
2. **Rakeback** tab: one row per site, expected vs received
3. **Staking ledger** tab: deal terms, running makeup, settlement amount, read-only share link
4. **Tax export** tab: date, place, game, win/loss, downloadable as CSV

No app, no site integrations. If people use the staking tab, build the web app.

## Later (only after demand is proven)

- Combined P&L and rakeback, imported from site cashier/summary CSVs
- Post-session leak review: **only** after written OK from the major sites

## Rules to stay safe

- Process **hero-only** data (your own results). Strip opponent names, never store opponent data on a server; sharing or combining other players' stats is data-mining and gets accounts banned.
- Publish a short compliance statement.
- Email GGPoker and the other big sites asking whether an "offline personal accounting" tool is allowed.
- Any tax feature gets a clear "not tax advice" disclaimer.

## Pricing

- Template: free, or $15 one-time (main goal: build an email list)
- Player: free or about $5/month
- **Backer: about $15 to $49/month per stable.** Backers have the money and feel the settlement pain most. Regs dislike subscriptions, so charge the backer side.

## First 20 users

- Post the free template on r/poker, the 2+2 staking forum and the GGPoker HUD-ban threads.
- DM about 10 staking groups and coaching Discords.
- Put up a $49/year early-access page for backers before writing real code. 20 paying backers is the signal.
- Run "2026 poker tax check" content in January to March.

## This week

1. Build the staking ledger tab with real makeup math (try it on a made-up 3-player stable).
2. Write a one-paragraph post and share the template in 2 places.
3. Ask 5 backers: "How do you track makeup today, and what would you pay to stop arguing about it?"

## Critic's verdict

> *Makeup in the red,*
> *a backer squints at the sheet,*
> *ledger before cards.*

6.5 out of 10 folded pocket squares as a do-everything app. Could reach 8 starting with the ledger and hero-only data.
