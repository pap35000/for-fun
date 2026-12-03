# GrindLog website

The public front page: `index.html` plus screenshots in `img/`. Plain HTML and CSS, no build step.

- **Buttons:** set `APP_URL` (where "Open GrindLog" / "Start tracking free" go) and `WINDOWS_DOWNLOAD_URL` (the Windows installer) at the bottom of `index.html`. While `WINDOWS_DOWNLOAD_URL` is empty the Windows button says "coming soon".
- **Screenshots:** taken from the app with example data (the footer says so).
- **Hosting:** any static host. On Netlify, a second site with base directory `website` and no build command; later e.g. `grindlog.com` for this page and `app.grindlog.com` for the app.
