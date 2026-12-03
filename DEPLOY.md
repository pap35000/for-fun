# GrindLog: how it goes live

Everything is plain files plus Supabase, so it can move between hosts (Netlify, Cloudflare, AWS) without code changes.

## The three addresses (once the domain is bought)

| Address | What | Built from | Host now | Can move to |
|---|---|---|---|---|
| `yourdomain.com` | Front page | `website/` (plain HTML) | Netlify | AWS S3 + CloudFront, Cloudflare Pages |
| `app.yourdomain.com` | Web app (log in in the browser) | `grindlog/` → `npm run build` → `dist/` | Netlify (`netlify.toml`) | AWS S3 + CloudFront, Cloudflare Pages |
| `download.yourdomain.com` | Windows installer + update info | `grindlog/` → Windows build (GitHub Actions) | Cloudflare R2 | AWS S3 + CloudFront |

Accounts and data stay on **Supabase** (or move to AWS later; the app only talks to it through `src/lib/supabase.ts`).

## How a player installs GrindLog

1. Opens `yourdomain.com` and clicks **Download for Windows**.
2. The button links to `https://download.yourdomain.com/GrindLog-Setup.exe` (set `WINDOWS_DOWNLOAD_URL` at the bottom of `website/index.html`).
3. Runs the installer: no admin rights needed, GrindLog appears in the Start menu and opens in its own window.
4. Logs in with their GrindLog account (same as the web app).
5. Later versions update automatically (to add: Tauri updater reading `download.yourdomain.com/latest.json`).

## Windows app

- Project: `grindlog/src-tauri` (Tauri 2). It wraps the same app as the website; nothing is duplicated.
- Build: `.github/workflows/windows-app.yml` builds the installer on a Windows machine for every push to `claude/grindlog-accounts` (or by hand: Actions → Windows app → Run workflow). Download it from the run's **Artifacts**.
- Repository secrets for accounts: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Settings → Secrets and variables → Actions).
- Build on your own PC instead: install Rust (rustup.rs) and the Visual Studio C++ Build Tools, then `cd grindlog`, `npm install`, `npm run build:desktop`.
- Try it without installing: `npm run desktop` opens the app in its own window (needs Rust as above).

## Before the public launch

1. **Domain:** buy it, add it to Netlify (front page and app) and point `download.` at the storage.
2. **Code signing:** Microsoft Trusted Signing (about $10/month) so Windows doesn't show "Windows protected your PC".
3. **Email sender:** connect Resend (or similar) in Supabase → Authentication → SMTP, so confirmation and reset emails are reliable and come from your domain.
4. **Supabase URLs:** Authentication → URL Configuration: Site URL `https://app.yourdomain.com`, and add it to Redirect URLs.
5. **Automatic updates:** create an update signing key (`npx tauri signer generate`, kept secret as a GitHub secret), enable the updater, and have the workflow upload the installer and `latest.json` to `download.yourdomain.com`.

## Moving to AWS later

- Front page and web app: an S3 bucket each, served by CloudFront with your domain's certificate (AWS Certificate Manager). The files are the same ones Netlify serves.
- Downloads: an S3 bucket behind CloudFront at `download.yourdomain.com`; only the upload step in the workflow changes.
- Then point the domain's DNS at CloudFront. Players notice nothing.
