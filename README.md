# StudioFlow Demo

StudioFlow Demo is a German-language frontend portfolio project for a fictional photography studio. It demonstrates application design and frontend engineering with React, TypeScript and Vite. The interface covers a studio dashboard, customer management and an order workflow.

## Key features

- Dashboard with order counts, deadlines and recent activity
- Create, view, edit and delete fictional customers and orders
- Link orders to customers and navigate between related records
- Search, sort and filter lists
- Start, reset or exit an isolated demo session
- Responsive layouts, keyboard navigation and German legal pages

## Technology stack

React, TypeScript, Vite, React Router and CSS Modules. Vitest and Testing Library cover the domain, data source, components and workflows. ESLint and Prettier enforce code quality and formatting.

## Screenshots

![StudioFlow Demo dashboard with fictional orders and status counts](public/images/studio-dashboard.webp)

[Orders view](public/images/studio-orders.webp) · [Customers view](public/images/studio-customers.webp) · [Mobile dashboard](public/images/studio-dashboard-mobile.webp)

## Demo access

Choose **Live-Demo starten** for immediate access or try the simulated sign-in with these public demo credentials.

| Field         | Value                       |
| ------------- | --------------------------- |
| Demo email    | `studio@studioflow.invalid` |
| Demo password | `studioflow-demo`           |

The credential check runs in the browser. Account creation, password recovery and server-side authorization are outside the scope of the demo.

## Data handling

A fresh session starts with six fictional customers and twelve fictional orders. Edits live in memory in the current tab. **Demo zurücksetzen** restores the fixtures. Exiting, reloading or closing the tab clears the session. Use fictional information in forms and search.

## Local development

Use Node.js `22.23.5` from `.node-version` and npm `10+`. The package manager metadata records npm `11.2.0` for local development.

```sh
npm ci
npm run dev
```

Open the root URL printed by Vite.

## Available scripts

| Command                             | Purpose                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev`                       | Start the local Vite development server                                      |
| `npm run check`                     | Run TypeScript, ESLint, Prettier, application tests and the production build |
| `npm run test:release`              | Run the release policy tests                                                 |
| `npm run build`                     | Type-check and create production assets in `dist`                            |
| `npm run preview:pages`             | Serve `dist` at `http://127.0.0.1:5175/` with static entry and 404 handling  |
| `npm run build:pages`               | Validate the public source and produce a release build for Cloudflare Pages  |
| `npm run public:audit -- --history` | Audit the independent public checkout and its Git history                    |

## Project architecture

The React application uses a tab-scoped demo session and an in-memory data source. The UI reads a shared snapshot, applies domain validation before writes, and derives dashboard metrics from the same records used in the customer and order views. HashRouter keeps application routes compatible with static hosting.

| Path                                             | Contents                                                     |
| ------------------------------------------------ | ------------------------------------------------------------ |
| `src/app/`                                       | Routes, session state and application shell                  |
| `src/pages/`, `src/features/`, `src/components/` | Screens, forms, lists and shared UI                          |
| `src/domain/`, `src/data/`                       | Business rules, fictional fixtures and in-memory data source |
| `src/content/`                                   | German interface and legal copy                              |
| `public/`                                        | Local preview images, favicon and static 404 page            |
| `scripts/`                                       | Public-source and release tooling                            |

## Testing and quality assurance

Run `npm run check` and `npm run test:release`. After a production build, use `npm run preview:pages` to verify direct legal URLs, hash navigation, refresh handling and missing-file responses.

## Deployment

Deployment is pending. Cloudflare Pages Free is the target, with Git integration from `main`, the React (Vite) preset, output directory `dist` and base path `/`. See [Cloudflare Pages deployment](docs/CLOUDFLARE_PAGES.md).

## Privacy and security notes

The application code uses local assets and system fonts. It does not integrate analytics, advertising, tracking scripts or persistent business storage. The German Datenschutz page describes hosting and voluntary email contact. Third-party runtime license notices are in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt).

## Limitations of the demo

StudioFlow Demo is a portfolio showcase. Real authentication, a production customer database and backend services are outside the project scope.

## Author

Maksym Rechyn ([GitHub profile](https://github.com/maxr1977)).

This repository does not grant a project-wide open-source license.
