# GrindLog

Session manager for poker tournament regs. Log every buy-in while you play, get a report when you stop, and see weekly, monthly and custom reports. Spec: [`../ideas/poker-session-manager.md`](../ideas/poker-session-manager.md).

## Online version

A private online copy runs at https://claude.ai/artifact/1HWCmJAUp6Necn3JuWU1Nm (only people it's shared with can open it).
To update it after a change: `npm run build:artifact`, then republish `dist-artifact/index.html` with its `assets/` files.
That build has no CSV/backup downloads or printing (the page's sandbox blocks them) and doesn't keep the current screen on reload.

## Accounts (register / log in)

This branch adds accounts with [Supabase](https://supabase.com) (free tier). Data is saved to the account, so it's the same on every PC.
Without the Supabase keys the app runs exactly as before, local-only with no log in. The published claude.ai page never uses accounts.

One-time setup:

1. Create a free account at supabase.com and a **New project** (any name, pick a region close to your players, save the database password somewhere safe).
2. In the project: **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, click **Run**. Then do the same with `supabase/profiles.sql` (usernames and date of birth). Supabase warns about "destructive operations" because the files re-create their security rules; they never delete tables or data.
3. Copy the **Project URL** (project home page) and, under **Project Settings → API Keys**, the **Publishable key** (`sb_publishable_...`) with its copy button. Never use a secret key.
4. In the `grindlog` folder, copy `.env.example` to `.env.local` and paste the two values in. `.env.local` is not committed.
5. Restart `npm run dev`. You'll see the log in / register screen.
6. Optional, under **Authentication → URL Configuration**: set **Site URL** to the address the app runs on (e.g. `http://localhost:5173`) so the confirmation and password-reset emails link back to it. Under **Authentication → Providers → Email** you can switch "Confirm email" off while testing.

How it works:

- Registering asks for a username (3–20 letters, numbers or underscores, unique, checked while typing), email, password twice and date of birth (18+). The `profiles` table stores username and date of birth; the database itself enforces the username rules and the age limit. Accounts made before usernames existed are asked to complete their profile once. Log in is with email and password.
- Each account has one row in the `user_data` table holding all its data. Row Level Security makes sure an account can only read and write its own row.
- Changes save automatically about a second after each edit. The top bar shows **Saving… / Saved**, or **Not saved yet** with a Retry button if the connection drops. A copy is also kept in the browser.
- On the first log in, if the browser has data from before accounts, the app offers to import it.
- If the same account is open on two PCs at once, the last save wins. Fine for one player per account; to be improved later.

## Admin panel

Admins get an **Admin** page (overview with a 30-day activity chart, players list with details, block / delete account, default settings for new players, and a message banner for all players). Revenue comes later with payments.

Setup, once:

1. Supabase **SQL Editor → New query**: paste `supabase/admin.sql`, **Run** (after `schema.sql` and `profiles.sql`).
2. Make yourself an admin (use your own email):

   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com' on conflict do nothing;
   ```

3. Log out and back in. The **Admin** link appears in the top menu. The account menu has **Use as player / Use as admin** to see the app as a normal player.

Security: the database decides who's an admin. Admin data comes from functions that refuse anyone not in the `admins` table, and the `admins` table can only be changed in the SQL Editor. Blocked players can't read or save data. Admins can't block or delete their own account from the panel.

Defaults: a player follows the admin's defaults for any setting they haven't changed themselves; brand-new players also start with the default currency.

The admin panel is not part of the claude.ai test page (it has no accounts).

## Put it online with accounts (Netlify)

The claude.ai page can't reach Supabase (its sandbox blocks outside servers), so the accounts version is hosted as a normal website. `netlify.toml` at the repo root holds the build settings.

1. Sign up at netlify.com with GitHub, then **Add new project → Import an existing project → GitHub** and pick this repo.
2. **Branch to deploy:** `claude/grindlog-accounts`. Netlify reads the rest from `netlify.toml`.
3. Before deploying, add two **environment variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, with the same values as `.env.local`.
4. **Deploy.** You get an address like `https://something.netlify.app` (rename it under Site configuration → Change site name).
5. In Supabase **Authentication → URL Configuration**: set **Site URL** to that address, and add it plus `http://localhost:5173` under **Redirect URLs**, so confirmation and reset emails link back correctly.

Every push to the branch redeploys the site automatically.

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
