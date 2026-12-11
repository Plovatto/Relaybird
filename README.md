# Relaybird

English | [Português](README.pt-BR.md)

Web app for Relaybird, a multi-tenant AI customer-support SaaS: Next.js dashboard, public site and embeddable chat widget.

> **Status:** under construction (Phase 0: Foundation).

- Stack: Next.js (App Router), React 19, TypeScript, Tailwind CSS 4, npm workspaces.
- Companion repository: [API-Relaybird](https://github.com/Plovatto/API-Relaybird), the API (REST and Socket.IO).
- Requirements are tracked by stable IDs (`RF-`, `RN-`, `SEG-`, `RNF-`, `PRIV-`) cited in issues, commits, tests and pull requests.

## Deploy (Cloudflare Workers)

The web app runs on Cloudflare Workers through the OpenNext adapter (`@opennextjs/cloudflare`). On every push to `main`, and on a manual run, the `Deploy` workflow (`.github/workflows/deploy.yml`) builds the Worker with `npm run build:worker -w @relaybird/web` (the Next.js build, including the `prebuild` step that writes `public/widget.js`, `public/embed.js` and `public/embed.css`, followed by the OpenNext bundle) and deploys it with `npm run deploy:worker -w @relaybird/web`.

| File | Purpose |
| --- | --- |
| `apps/web/wrangler.json` | Worker `relaybird-web`, served only on the custom domain `relaybird.plovatto.dev` (`workers_dev` is off), with the `nodejs_compat` and `fetch_redirect_error` compatibility flags |
| `apps/web/open-next.config.ts` | Serves prerendered pages from the Worker static assets, so no R2 bucket is needed |

Build-time environment, set in the workflow:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://relaybird-api.plovatto.dev` |
| `NEXT_PUBLIC_SITE_URL` | `https://relaybird.plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | The repository variable of the same name; when it is empty the login page renders no demo widget |

`API_INTERNAL_URL` is not set on Workers, so the `/embed` proxy reaches the API through `NEXT_PUBLIC_API_URL`.

Repository settings (Settings, Secrets and variables, Actions):

| Name | Kind | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_DEPLOY_ENABLED` | Variable | `true` turns the deploy job on; while it is unset the job is skipped, so `main` stays green |
| `CLOUDFLARE_API_TOKEN` | Secret | API token from the "Edit Cloudflare Workers" template, limited to the account and the `plovatto.dev` zone, plus Zone DNS Edit on that zone |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | ID of the Cloudflare account that owns the `plovatto.dev` zone |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | Variable | Public widget key of the demo organization (optional) |

The first deploy attaches `relaybird.plovatto.dev` to the Worker, and Cloudflare creates its DNS record and certificate. A custom domain cannot be created on a hostname that already has a CNAME record, so remove any old record for that hostname first.

Local preview in the Workers runtime: `npm run build:worker -w @relaybird/web`, then `npm run preview:worker -w @relaybird/web`. OpenNext does not fully support Windows, and its build fails there when the project path has non-ASCII characters, so build on Linux or in WSL.

The security headers are defined in the app itself (`next.config.ts` and `proxy.ts`), so the Worker sends the same headers as `next start`.

## Widget

`packages/loader` builds the chat widget into one minified script, at most 5 KB gzipped, that the web app serves as `/widget.js`. The `prebuild` and `predev` steps of `apps/web` generate `apps/web/public/widget.js` (git-ignored) and bake the API origin from `NEXT_PUBLIC_API_URL` into it (default `http://localhost:3001`).

`packages/embed` holds the chat panel that runs inside the iframe, written with [Preact](https://preactjs.com) so the first load of `/embed/<key>` stays under 100 KB of gzipped JavaScript. The same steps build it into `apps/web/public/embed.js` and `apps/web/public/embed.css` (git-ignored), and the `/embed/<key>` route handler answers a small HTML document that loads them.

To install the widget, paste this snippet before `</body>` on the site:

```html
<script src="https://relaybird.plovatto.dev/widget.js" data-key="pk_live_xxxxxxxxxxxxxxxxxxxxxxxx" async></script>
```

- `data-key` is the organization's public widget key. The script draws nothing when the key is disabled or rotated, or when the page host is not in the allowed domains (the CSP of the chat page is the real control).
- `data-api` is optional and overrides the API origin that the config is read from.
- `window.Relaybird.open()`, `.close()` and `.toggle()` drive the panel from the page.
- The chat iframe is created only at the first open, and its address is derived from the `src` of the script tag.

## End-to-end tests

`npm run e2e` builds the web app and serves it on `http://localhost:3100`. To run against a local API, start [API-Relaybird](https://github.com/Plovatto/API-Relaybird) with `WEB_ORIGIN=http://localhost:3100` (its `.env.example` already sets `LLM_PROVIDER=fake`), then run:

```sh
NEXT_PUBLIC_API_URL=http://localhost:3001 API_INTERNAL_URL=http://localhost:3001 npm run e2e
```

The widget specs open a fake customer page at `http://customer.example`. Chromium blocks a public page from framing a local address, so in the Chromium project the setup serves that page on `127.0.0.1:3200` and maps the host there with `--host-resolver-rules`; Firefox and WebKit get the same page through request interception.

In CI, `e2e.yml` checks out the API, starts it on a pgvector Postgres service with throwaway keys and runs the same command.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Pandora Becker Lovatto
