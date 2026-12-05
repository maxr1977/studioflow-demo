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

## First production release

1. Verify the reviewed public export and SHA-256 manifest. Check that the independent public checkout is clean on `main` and run the public-source and history audit there. Use a file-level dry run to identify the reviewed changes before transferring them. Preserve the independent history and check both author and committer. Keep this release's source authorization and production authorization distinct.
2. After authorization to publish the reviewed source, verify the `maxr1977/studioflow-demo` repository and create it as an empty public GitHub repository if it does not exist. Preserve existing history if it already exists and inspect any branch before proceeding. Disable GitHub Pages publishing in the repository settings if enabled. Commit the reviewed Cloudflare draft to the independent history and push `main` without force. Leave production origin verification and the release gate pending for the bootstrap revision.
3. In Cloudflare, select **Workers & Pages**, **Create application**, then the **Cloudflare Pages** path and **Import an existing Git repository**. Use **GitHub** and authorize access only to the intended repository. Select the repository and enter the values above. Cloudflare’s setup action may start a build immediately. Proceed at that action only with the separately authorized bootstrap revision, an unverified origin and the exact gated build command. The draft gate must exit nonzero and prevent publication. Verify the dashboard shows the failed build and no active deployment. Under **Settings → Build → Branch control**, disable automatic production deployments and set **Preview branch** to **None**. Keep draft builds off other branches.
4. Verify the assigned Pages HTTPS origin and reconcile the actual account and project settings with the legal and QA reviews. If the origin differs, update `siteUrl`, regenerate the legal digest and obtain approval of the new SHA-256. Set `siteUrlVerified` only after verifying the dashboard assignment. Record the required legal, source, browser QA and publication decisions in the existing release process.
5. Regenerate and review the public export with approved settings. Run `npm ci`, `npm run public:audit -- --history` and `npm run build:pages` in the independent public checkout with the pinned Node version. Verify staged source, commit identity and final release authorization. Push the approved revision to `main` while automatic production deployments are off. After final authorization, enable production deployment and request a build of that verified `main` revision. Keep preview builds off.
6. Confirm the deployment status and commit, then check the assigned origin, homepage, Article 21 notice, direct legal paths, hash links, 404, headers, cookies and network requests. Update the README live-demo link after verifying the deployed site.

The configured Git build command is the release boundary. A nonzero release check fails that build even if `dist` was produced locally. A manual asset upload would skip the repository build gate.

[Git integration guide](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/) · [GitHub initial push](https://docs.github.com/en/get-started/git-basics/adding-a-repository-from-your-local-computer-to-github)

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
