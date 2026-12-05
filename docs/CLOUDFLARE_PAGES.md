# Cloudflare Pages deployment

StudioFlow Demo targets Cloudflare Pages Free through Git integration. The expected origin is `https://studioflow-demo.pages.dev/`. Use the address assigned by Cloudflare for the release configuration.

## Build settings

| Setting                          | Value                                                  |
| -------------------------------- | ------------------------------------------------------ |
| GitHub repository                | `maxr1977/studioflow-demo`                             |
| Pages project                    | `studioflow-demo`                                      |
| Production branch                | `main`                                                 |
| Automatic production deployments | Off until the production release is authorized         |
| Preview branches                 | None                                                   |
| Framework preset                 | React (Vite)                                           |
| Repository root                  | Repository root (leave the field empty)                |
| Build command                    | `npm ci && npm run build:pages`                        |
| Build output directory           | `dist`                                                 |
| Production build environment     | `NODE_VERSION=22.23.5` and `SKIP_DEPENDENCY_INSTALL=1` |
| Vite base                        | `/`                                                    |

The `NODE_VERSION` setting agrees with `.node-version` and the Node engine range in `package.json`. The build command locks dependency resolution with `npm ci`. Keep Web Analytics, Zaraz and optional integrations disabled. The application uses static files without Pages Functions.

[Pages docs](https://developers.cloudflare.com/pages/) · [React guide](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/) · [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Build image](https://developers.cloudflare.com/pages/configuration/build-image/) · [Free limits](https://developers.cloudflare.com/pages/platform/limits/)

## Stage A — Before the first production deployment

1. Open the existing Pages project under **Workers & Pages**. On **Deployments**, record the exact production hostname in `assignedPagesHostname` and use the matching root HTTPS URL as `siteUrl`. The assignment is sufficient for this check before the first deployment. If the origin changes, regenerate the legal SHA-256 and obtain approval for the revised copy.
2. In **Settings → Build → Branch control**, turn off automatic production deployments while the candidate is under review and keep Preview on **None**. Check the build settings above, the applicable Self-Serve terms, and the static hosting configuration. Resolve material discrepancies before recording the final factual review.
3. Verify the SHA-256 manifest and review the public export against the independent checkout on `main`. Preserve the existing Git history. Check the source and history audit, author and committer, the effective legal-text digest, and the approval for this source revision. Run Playwright against the candidate build served locally before recording browser QA.
4. In the independent public checkout, verify the pinned Node version and run `npm run public:audit -- --history` and `npm ci && npm run build:pages`. The gate requires reviewed facts, the approved legal digest, asset rights, source approval, publication permission and pre-deployment browser QA. It runs without contacting the live Pages origin. A nonzero status fails the configured build even when `dist` exists and the GitHub workflow is independent. A manual asset upload would skip the repository build gate.
5. After release authorization, commit the reviewed files to the independent history and verify that the commit is a fast-forward of remote `main`. Check Preview is still **None**. Enable automatic production deployment immediately before the authorized normal push of that commit, then check the commit shown under **Deployments**. Avoid retrying an older failed commit for a new release.

[Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) · [Branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/)

## Stage B — After the production deployment

1. Record the successful production deployment and verify its commit against the approved `main` revision. With `dist` built from that revision, run `npm run release:verify-live`. It checks actual HTTPS responses, status, content type, cache and robots headers, absence of cookies or a mitigation response, and response bytes against the build. The probe includes both direct legal entries, static assets and the custom 404.
2. In a clean browser context, test the homepage and legal pages at mobile and desktop widths. Verify the separate Article 21 notice, keyboard focus and the contact link without sending an email. Check the simulated login, the local data lifecycle and both hash and direct legal URLs.
3. Inspect the request log, response headers, cookies and browser storage during those workflows. Confirm that resources and demo activity stay on the expected origin and check for injected scripts, analytics or challenges. Record the date, deployment commit and results. Assess any unexpected processing before promoting the URL. If a material issue requires changing the approved German copy or origin, stop and obtain approval for a new legal SHA-256.
4. Publish the live-demo link only after the HTTPS probe and browser QA pass. For a material production defect, pause automatic production deployments, contain the affected deployment and resolve it through the same gate. A rollback is available only if a suitable earlier production deployment exists.

## Routing

Use `/#/login` and `/#/app/…` for application deep links. Hash fragments are handled in the browser. A protected link opens the simulated login when the current tab has no active demo session. A full reload clears the session.

Vite also emits `impressum/index.html` and `datenschutz/index.html`. The app normalizes these direct links to the corresponding hash routes. The Article 21 link opens `/#/datenschutz#widerspruch` and focuses the separately headed notice. Unknown hash routes show the app's German fallback. Cloudflare serves `404.html` with HTTP 404 for unmatched paths or assets. The HTML entries use root-relative bundles, images and favicon. The app needs neither custom redirects nor a catch-all SPA rewrite.

[Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)

## Future updates and troubleshooting

- Build locally with `npm run check` and `npm run test:release`. Run `npm run preview:pages` to test production output at the root and exercise affected workflows. Audit and re-export the reviewed public snapshot before syncing changes to the independent checkout.
- Renew any affected approvals before pushing. If legal text or the origin changes, regenerate the legal SHA-256 and obtain approval for the revised copy. Verify the Git history and ensure `main` is the production branch.
- If Pages reports a failed build, check the Node version, repository root, `npm ci` and the first failing validation or audit command. A nonzero status blocks that deployment. Inspect any previously deployed version separately in the dashboard.
- If assets fail to load, look for a stale prefix or cached deployment. Check that the release uses Vite base `/` and that URLs under `/assets/` and `/images/` resolve.
- If the live site differs from the approved release, inspect the active deployment and its commit in the dashboard. Use an earlier approved deployment only if its legal text and configuration apply to the current origin and service.

[Debugging Pages](https://developers.cloudflare.com/pages/configuration/debugging-pages/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
