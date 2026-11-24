# StudioFlow Demo

German-language interactive photography studio showcase. React, TypeScript, Vite and CSS Modules; static frontend with fictional customers and orders.

This is a portfolio demonstration, not a live studio service. Do not enter real passwords, personal customer data or confidential information. Demo access is simulated. Business data stays in memory in the current tab, with no backend, database, email delivery, analytics or persistent business storage. Reload or exit ends the session; reset restores six fictional customers and twelve orders.

## Local development

Node.js 22.20+ (see package.json engines) and npm 11.2.0:

```sh
npm ci
npm run dev
```

Open the printed `/studioflow-demo/` URL. Public fictional login: `studio@studioflow.invalid` / `studioflow-demo`. Instant access is also available.

```sh
npm run check
npm run test:release
npm run build
npm run preview:pages
```

The last command serves `dist` at `http://127.0.0.1:5175/studioflow-demo/` without SPA rewrites. HashRouter handles application routes; physical Impressum/Datenschutz directories support direct legal URLs.

## Publication review

The GitHub Pages workflow deploys only from `main` in `maxr1977/studioflow-demo`, after checks and explicit release configuration approval. A draft snapshot deliberately fails `npm run release:check` until the owner approves application-specific legal text, public source, assets and publication, and current browser QA is complete. Do not interpret the expected URL as confirmation of deployment.

`npm run legal:review` prepares the German legal review text and SHA-256 locally. Review approvals must match the exact legal content. `npm run public:audit -- --history` checks an independent public checkout, including author/committer noreply emails. Never merge private development history into it.

All initial records and local screenshots are fictional demo content. No project-wide open-source license is granted here. Dependency notices are in THIRD_PARTY_NOTICES.txt.
