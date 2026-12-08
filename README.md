# Personal card

A compact personal page built with React, TypeScript, Vite, Tailwind CSS and Framer Motion.

- Light glass cards with blue accents and subtle animated gradients.
- Profile and work contacts beside grouped career experience.
- Reduced-motion and reduced-transparency fallbacks.
- Single-screen layout on supported desktop sizes; readable scrolling on mobile.

## Development

```sh
npm ci
npm run dev
```

## Verification

```sh
npm run build
```

With the development server running and Playwright CLI installed:

```sh
playwright-cli open http://127.0.0.1:5173
playwright-cli run-code --filename=tests/browser-check.js
playwright-cli close
```

For mobile Safari-engine checks, open the server with an iPhone preset and run
`tests/mobile-check.js`. These checks cover viewport changes and landscape layout,
but do not replace testing browser toolbars and safe areas on a physical iPhone.
On touch devices, the browser tint matches the page edges. Native scrolling and
pull-to-refresh remain enabled. Profile and contact cards fill the first portrait
screen; experience entries reveal on scroll.
Mobile experience cards and stations fade back out off-screen and replay when
re-entering the viewport. Reduced-motion mode keeps content visible instead.
The description is stored as an unchanged raw string. Its renderer formats only
explicit paragraphs and list markers; it does not generate prose or single out
the last sentence. Opening details hides older stations; closing restores them.
The Experience area scrolls for long content without changing the desktop frame;
on phones expanded details flow with the page. Each description line
fades in individually, and no layer scrolls horizontally.
Skills are not shown. Read `AGENTS.md`
before changing data sources: HTTP 200 must also pass the freshness comparison.

Parser checks (Node.js with native TypeScript support):

```sh
node --test tests/description.test.ts
```
The mobile background scrolls with the document instead of using a full-screen
fixed layer, avoiding Safari's solid edge-color extension for fixed backgrounds.
Document-edge gradients blend into the page fallback color; actual Safari toolbar
rendering still needs physical-device verification.

## Publishing

The current version retains a `noindex, nofollow` directive for privacy.
Experience is maintained manually, not synchronized with LinkedIn.
Review any legally required disclosures before public deployment; this version
does not provide an imprint or establish legal compliance.

Only the selected public profile, supplied career details, work email and social
links belong in this repository. Do not commit credentials, private exports,
dependency directories or screenshots containing older personal details.

## LinkedIn data

The Experience card is generated from a raw LinkedIn `POSITIONS` snapshot in
`src/data/linkedin-positions.json` (newest first, roles at one employer grouped).
In production, `netlify/edge-functions/linkedin.ts` calls the API on page requests
(CDN-cached for 60 s) and embeds the response in the HTML; the token is read from the
Netlify environment variable `LINKEDIN_TOKEN` and never reaches the browser. Without
the variable, or when LinkedIn fails, the bundled `src/data/linkedin-positions.json`
is shown. LinkedIn's snapshot can lag behind the live profile. To refresh the fallback:

```sh
LINKEDIN_TOKEN=... node scripts/fetch-linkedin.mjs   # token stays in the environment
git diff src/data/linkedin-positions.json           # compare before publishing
```

Checks: `node --test tests/*.test.ts`, then the playwright-cli scripts in `tests/`.
