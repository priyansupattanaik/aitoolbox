# AI ToolBox

AI ToolBox is a curated directory of AI tools, agent projects, and developer resources. It is published at [https://aitoolsbox.netlify.app](https://aitoolsbox.netlify.app).

A catalog entry describes a tool and links to that tool’s own site. An entry is not a review, a price, or a promise that the product is free or open source.

Priyansu Pattanaik

## Features

- Search across the full catalog as you type, with plurals and typo tolerance.
- Task shortcuts for common goals (images, video, writing, software, research, automation).
- Category browsing with live counts and a searchable category panel.
- Sorting, with the choice kept in the URL.
- A dark, responsive directory.
- Pagination of 24 tools, direct page selection, and a show-all mode.
- A recently added list.
- Ask AI recommendations grounded in the current catalog.
- A catalog loaded from a public spreadsheet through a same-origin API.

## Stack

- React 19 and Vite 8
- Tailwind CSS 4
- Netlify Functions for `/api/catalog` and `/api/recommend`
- NVIDIA NIM for Ask AI, called only from the recommendation function
- Space Grotesk, Geist and Space Mono, self-hosted via Fontsource

## Architecture

The spreadsheet is read by the catalog function. The React app requests `/api/catalog` and searches, filters, sorts, and pages that result in the browser.

Ask AI sends the visitor’s text to `/api/recommend`. The function selects eligible catalog rows, asks NVIDIA NIM for picks, and returns only picks that match that candidate set.

## Local setup

```bash
npm install
npm run dev
```

The dev server uses port 5173. `npm run preview` serves the production build.

## Environment

Copy `.env.example`. Public `VITE_` values are optional. The site already has defaults for the title, author, and GitHub link.

`SHEET_ID`, `TOOLS_GID`, and `CATEGORIES_GID` are optional server overrides. Leave them blank to use the built-in public sheet.

`NVIDIA_API_KEY` is required for live Ask AI. Set it in the server environment, never in a `VITE_` variable. `NIM_MODEL` is an optional model override. The code default is `nvidia/nemotron-3.5-super-vl-120b-a12b`.

Without the key, the directory still loads. Ask AI stays visible and returns its unavailable message.

## Production build

```bash
npm run build
```

Netlify uses that command, publishes `dist`, and bundles `netlify/functions` with esbuild. Static security headers and asset caching are in `netlify.toml`.

`VITE_SITE_TITLE`, `VITE_SITE_AUTHOR`, and `VITE_GITHUB_REPO_URL` are public branding. `SHEET_ID`, `TOOLS_GID`, and `CATEGORIES_GID` identify the public catalog sheet. `NIM_MODEL` is a model id. Those keys are listed in `SECRETS_SCAN_OMIT_KEYS` because their values are intentionally present in the repository. `NVIDIA_API_KEY` is the private credential and must never be added to that list. Secret scanning stays enabled.

## Tests

```bash
npm test
npm run sheet:check
```

`npm test` includes deterministic checks, SSR render tests for the UI (including the AI result path), and one live read of the public sheet. `npm run sheet:check` checks that the sheet still parses. `node scripts/live-eval.mjs` is an optional live recommendation evaluation that spends NVIDIA quota.

## Known limitations

Rows that share a catalog id stay in the directory and are excluded from Ask AI until the sheet is corrected. The local in-memory recommendation limiter is not shared across function instances. A cold catalog request still depends on the spreadsheet. Live recommendations require a configured NVIDIA credential and available quota.
