# LinkedIn content workflow

- Before changing profile content, check LinkedIn `POSITIONS` and `SKILLS` when an explicitly authorized access token is available. Never store tokens in this repository or fetch authenticated LinkedIn data from the browser.
- The site uses the API snapshot as its only career source (user decision, Dec 2026), even while LinkedIn's snapshot lags behind the live profile. Production fetches it per request in `netlify/edge-functions/linkedin.ts` (token only in the Netlify env var `LINKEDIN_TOKEN`); `scripts/fetch-linkedin.mjs` refreshes the bundled fallback. HTTP 200 alone does not prove the snapshot is current.
- The site mirrors the API snapshot exactly via `scripts/fetch-linkedin.mjs`, including LinkedIn's own errors (e.g. Cyrillic place names, German titles, missing fields). Do not correct or supplement API data by hand.
- Preserve the API Description string verbatim as the data source. Format only explicit paragraphs and list markers; never generate a summary, reinterpret the last sentence, or silently rewrite API text.
- Skills are not shown (user decision, Dec 2026). API `SKILLS` are profile-wide and carry no role association.
- Keep readable type, semantic lists, a source-text excerpt, and a scrollable Experience content area for arbitrary description or career length. Opening details hides older stations; closing must restore their visible text, not merely their DOM nodes.
