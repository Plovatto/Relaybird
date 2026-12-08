# Relaybird

English | [Português](README.pt-BR.md)

Web app for Relaybird, a multi-tenant AI customer-support SaaS: Next.js dashboard, public site and embeddable chat widget.

> **Status:** under construction (Phase 0: Foundation).

- Stack: Next.js (App Router), React 19, TypeScript, Tailwind CSS 4, npm workspaces.
- Companion repository: [API-Relaybird](https://github.com/Plovatto/API-Relaybird), the API (REST and Socket.IO).
- Requirements are tracked by stable IDs (`RF-`, `RN-`, `SEG-`, `RNF-`, `PRIV-`) cited in issues, commits, tests and pull requests.

## Deploy (Vercel)

The web app is deployed on Vercel (Hobby plan) from `main`. The repository ships no `vercel.json`: Vercel detects Next.js and npm workspaces on its own, so everything below is project configuration.

| Setting | Value |
| --- | --- |
| Root Directory | `apps/web` |
| Framework Preset | Next.js |
| Node.js version | Taken from `engines.node` in `apps/web/package.json` (`^22.22.2 \|\| ^24.15.0`, the same range as the root `package.json`; `.nvmrc` pins 22.22.2 for local development) |
| Install Command | Default (`npm install`, run from the monorepo root because the workspace lockfile lives there) |
| Build Command | Default (`next build`) |
| Output Directory | Default |

Environment variables (Production and Preview):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Public URL of the API, `https://relaybird-api.plovatto.dev` |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the site, `https://relaybird.plovatto.dev` |
| `NEXT_PUBLIC_DEMO_PUBLIC_KEY` | Public widget key of the demo organization, used by the landing page |
| `API_INTERNAL_URL` | API URL used by the Next.js server on the `/embed` page |

Manual steps, done once and outside this repository: import the repository in Vercel, apply the settings above, and add the custom domain `relaybird.plovatto.dev`.

The security headers are defined in the app itself (`next.config.ts` and `proxy.ts`), so preview deployments send exactly the same headers as production.

## End-to-end tests

`npm run e2e` builds the web app and serves it on `http://localhost:3100`. To run against a local API, start [API-Relaybird](https://github.com/Plovatto/API-Relaybird) with `WEB_ORIGIN=http://localhost:3100` (its `.env.example` already sets `LLM_PROVIDER=fake`), then run:

```sh
NEXT_PUBLIC_API_URL=http://localhost:3001 API_INTERNAL_URL=http://localhost:3001 npm run e2e
```

In CI, `e2e.yml` checks out the API, starts it on a pgvector Postgres service with throwaway keys and runs the same command.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Pandora Becker Lovatto
