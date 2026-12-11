# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Webhooks settings page for owners and admins at `/app/settings/webhooks`: the endpoints are listed with their subscribed events and last delivery, a form registers a new endpoint with grouped events and select all, a blocked address shows the translated reason on the url field, the signing secret is revealed once with a copy button and a signature verification snippet, and at the plan limit the add button is replaced by the upgrade link (#130).

- Public site shell: a header with demo, pricing, sign in and start free links and a mobile menu, a footer with product, legal and developer links, and the new bird brand mark used by the headers, the panel brand link and the favicon (#136).
- The host page can open the widget with a `relaybird:open` event on `window`: it behaves like a launcher click, is remembered until the configuration is ready and is ignored for a disabled key or a host outside the allowed domains, and the panel height is clamped to the dynamic viewport on short screens (#137).
- Realtime client for the inbox: Zod mirrors of every staff event and ack of the human handoff catalog, an `emit` with a typed ack and a timeout, `openConversation` and `closeConversation` whose registry is sent again after every reconnect and organization join, a `member:removed` handler that drops the organization's queries, refetches the session and leaves the inbox, and a server-side disconnect that reconnects only while the session is alive (#111).
- Demo login: the login page offers "Try the demo as an agent" when the demo key is configured, signs in through `POST /api/auth/demo` and opens the inbox; the account page of the demo user hides password, recovery codes, account deletion, session revoke, organization creation and leaving and shows the name read-only; the demo organization shows a public demo banner in the panel (#119).

### Changed

- The web app deploys to Cloudflare Workers through the OpenNext adapter instead of Vercel: a `Deploy` workflow builds the Worker with `npm run build:worker` and deploys it with `npm run deploy:worker` on every push to `main`, served on the custom domain `relaybird.plovatto.dev`, with `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL` and the `NEXT_PUBLIC_DEMO_PUBLIC_KEY` repository variable at build time; the job is skipped until the `CLOUDFLARE_DEPLOY_ENABLED` repository variable is `true`, so `main` stays green before the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets exist (#109).

- Quality gates in the required Verify job: `npm run check:dead` (knip) fails on unused files, exports, types and dependencies, `npm run check:dupes` (jscpd) fails on any copied block of 6 or more lines and 50 or more tokens outside tests, and `npm run check:arch` (dependency-cruiser) fails on circular imports, orphan files, runtime imports of dev dependencies, packages importing the web app, components importing route files and lib importing components; the code they flagged was fixed without behavior changes by making unused exports private, sharing a stored value hook, a query fallback, a form dialog, a locale select field and a document list helper, and moving the membership type out of a component (#102).

- Knowledge base and playground screens refined: the document list turns into cards on narrow containers instead of stretching the page sideways, usage meters no longer overlap at tablet widths, the document detail keeps its actions beside the title on phones, FAQ entries and the playground composer stack with the primary action first, and status badges share one pill component (#100).

- Settings and account screens: the organization, assistant, widget, team and account pages share one page header, card frame, save footer and danger styling, the section tabs scroll inside their own row on phones, the members table renders as cards below the sm breakpoint, the widget preview sits beside the forms from the xl breakpoint and stacks below it, and no screen scrolls horizontally at 375 px any more (#101).
- Shared layout refinement: one set of primary, secondary and destructive button styles, a page header pattern used by the auth screens and the panel home, form fields whose errors carry an icon, tinted form error and warning surfaces, dialogs that keep a margin and scroll inside on phones, focus rings without a white gap in dark mode, a navigation whose active item differs from hover, a phone menu that is a modal dialog with a focus trap and a scroll lock, a one-row site header on phones with compact language and theme switchers, auth links with 24 px targets, a heading on the panel home and a not-found page with the site header and a button back to the panel (#99).

- The locale root (`/en`, `/pt`, and `/` through the locale redirect) no longer renders the placeholder landing and redirects to the panel instead, so a signed-in user lands on `/{locale}/app` and anyone without a session ends on the login page through the existing unauthenticated handling; the demo widget moves from the landing to the login page, and the widget end-to-end specs now run there, until the public pages of Phase 7 exist (#95).

### Fixed

- The widget follows the language of the page it is installed on: the loader picks the locale from `<html lang>` first, then the browser languages, then the organization default, passes it to the embed page as `?locale=pt|en` (which wins over `Accept-Language` when valid), and updates the launcher texts and reloads the panel when the page language changes (#122).

- Panel polish: the navigation no longer links to the Inbox and Dashboard pages that do not exist yet, unknown paths under a locale render a translated not-found page inside the app layout, and signing in, signing up or recovering access keeps the language of the page where it started and saves it as the profile language (#96).

- Widget panel layout: the message field and the Send button share one aligned row of the same height (the Send button used to sit 18.5 px lower because of the counter), the character counter shows only from 800 characters in a polite live region while the limit stays described to screen readers, the disabled Send button and the field borders reach 3:1 contrast, the AI notice no longer leaves a single word alone, long assistant names truncate with an ellipsis, the footer scrolls on short screens, controls reach 44 px on phones, and the settings preview panel leaves less blank space above the composer (#98).

## [0.4.0] - 2026-12-10

### Added

- Demo widget on the landing page: when `NEXT_PUBLIC_DEMO_PUBLIC_KEY` is set the landing loads `/widget.js` with that key through a script carrying the request nonce, and renders nothing when it is unset; the end-to-end job seeds the demo organization with a fixed public key and checks that the widget answers with sources on an empty HTML page and on the landing, with axe on the open panel in both languages and themes and a full-screen panel on mobile (#84).

- Widget loader script served as `/widget.js`: a minified bundle of at most 5 KB gzipped, built by `packages/loader` and generated into `apps/web/public/widget.js` by the web `prebuild`, that reads `data-key`, fetches the public widget config from the API (`data-api` or the build-time `NEXT_PUBLIC_API_URL`) and draws nothing for a disabled key or a host outside the allowed domains; otherwise it shows an accessible launcher in a closed shadow root with the configured label, color and side, creates the chat iframe only at the first open, exposes `window.Relaybird.open()`, `.close()` and `.toggle()`, shows an unread badge, returns focus to the launcher on close or Escape, and exchanges origin-checked `postMessage` messages with the iframe through guards shared as `@relaybird/loader/protocol` (#78).

- Knowledge base pages show how often each document was cited by the assistant: a right-aligned citations column in the document list and a citations entry in the document detail, with plural-aware pt-BR and English labels and "Not cited yet" for zero (#83).

- Embed page at `/embed/[publicKey]`: the proxy fetches the public widget config with a 2 s timeout and answers with a nonce CSP whose `frame-ancestors` lists only the organization's allowed domains (plus localhost in test mode), so any other site is refused; unknown keys, bad answers or an unreachable API render a neutral "chat unavailable" page, and every embed response is `no-store`, noindex and cookie-free. A route handler answers a small HTML document that loads `embed.js` and `embed.css` from the new Preact package `packages/embed`, so the first load stays far under 100 KB of gzipped JavaScript; it picks Portuguese or English from `Accept-Language` with the organization default as fallback, shows the assistant header, welcome bubble, read-only composer, the "do not share sensitive data" AI notice and the optional Powered by badge, and speaks the loader protocol only with a verified, allowed parent origin (#79).

- Embed chat for visitors: the first message creates a visitor session whose token is kept in `localStorage`, the answer streams over the `/visitor` socket (loaded on demand as a separate `embed-<name>.js` chunk so the first load stays small) and `message:done` replaces the plain-text deltas with the validated Markdown answer, whose `[n]` markers are chips that open a source card with the title, snippet and https link; the composer sends on Enter, breaks the line on Shift+Enter and stops at 1,000 characters, errors show by code (with the retry time when rate limited), the conversation is restored from the API on reload, and unread counts reach the loader while the panel is closed (#80).

- Widget settings page at `/app/settings/widget` for owners and admins: accent color with a hex field, a color picker and the WCAG contrast ratio against white (with a warning under 4.5:1), side of the screen, launcher label, an allowed domains editor of up to 10 entries validated like the API (no scheme, path or port, `localhost` only in test mode), a badge switch that is disabled with the reason on the Free plan, the welcome texts edited through the assistant settings, the install snippet with a copy button that announces success, key rotation behind a confirmation, the detected installations with relative times, and a live preview of the launcher and the open chat panel rendered in the page from the shared Preact components, with no iframe and no request (#82).
- Embed widget actions for visitors: answers that can be rated show helpful and not helpful buttons (`aria-pressed`, a second click clears the rating, and a reloaded widget shows the earlier rating), a Talk to a person button and the offer made after two fallbacks hand the conversation to the team, a contact form with a consent checkbox (the email is sent only with consent and `CONSENT_REQUIRED` maps onto the checkbox) appears when no agent is online, the visitor can end the conversation after a confirmation and start a new one, and system messages are translated from their stored keys in Portuguese and English (#81).

### Fixed

- Buttons and badges no longer crash the page when the browser translates it: the submit button, the document status badge, the session label and the copy buttons of recovery codes and invite links keep their text in its own element, so the spinner or icon that appears next to it can be inserted after a page translator replaced the text (#87).

## [0.3.0] - 2026-12-09

### Added

- Playground follow-ups and citation popovers: the playground keeps a thread of turns and sends the last six messages as history, shows the question as rewritten for the search when it changed, offers "Clear conversation", announces each answer in a polite live region, and renders every `[n]` marker as a button that opens an accessible popover with the document title, the snippet and a source link for `https` addresses only (Escape closes it and returns focus to the marker) (#72).
- Assistant playground at `/app/playground` for every member: a question box (Enter sends, Shift+Enter breaks the line, 1,000-character counter), an answer language picker, the answer rendered with the safe Markdown renderer with an outcome badge and its explanation, the retrieved chunks with score bars, the similarity threshold and passed or below labels, timings, model and monthly AI reply usage, and rate limit and AI availability errors by code (#71).
- Assistant settings page at `/app/settings/assistant` for owners and admins: name, tone, welcome and fallback messages in Portuguese and English with character counters, a similarity threshold slider with its value shown, a human handoff switch and extra instructions, saved through the assistant settings API (#70).
- Safe Markdown renderer for assistant answers: a linear-time parser and a `SafeMarkdown` component that render paragraphs, line breaks, bold, italic, ordered and unordered lists, `https` links (new tab, `noopener noreferrer nofollow`) and `[n]` citation markers through a callback, while raw HTML, `javascript:` and `http:` links and any other syntax stay plain text (#69).

## [0.2.0] - 2026-12-09

### Added

- Realtime connection for the dashboard: one authenticated Socket.IO connection to the API `/staff` namespace that joins the current organization (and again on switch or reconnect), disconnects when the session ends, validates every incoming event against a Zod mirror of the catalog, and exposes `useRealtimeEvent` and `useRealtimeStatus`; the CSP `connect-src` now includes the API `ws`/`wss` origin (#46).
- Knowledge base page at `/app/knowledge` with a document list (type, size, status with progress and translated failure code, chunk count, date and uploader), debounced title search, load more, a plan usage summary for documents, storage and chunks, and Documents and FAQ tabs (#47).
- Document detail page at `/app/knowledge/[documentId]` with metadata, status, the extracted chunks with load more, a note when a failed document still has its previous version in use, and a not found state; owners and admins can rename the document and turn it on or off for the assistant with a switch (#48).
- FAQ tab in the knowledge base where owners and admins add, edit and delete question and answer pairs with live character counters (300 and 3,000), a confirmation before deleting, plan limits shown by resource and a form pre-filled from the `question` query string; agents see the pairs without controls (#50).
- Document upload on the knowledge base page for owners and admins: a drop target and a "Choose files" button, files uploaded one request at a time with a row per file, errors by code (unsupported type, too large, duplicate with a link to the existing document, plan limit with the resource, used and limit, rate limit), live status through `document:status` events that update the list and detail and announce ready and failed documents, and a 5 second refresh of pending documents while the socket is disconnected (#49).
- Document actions for owners and admins in an actions menu on each row and on the detail page: delete with a confirmation naming the document (the detail page returns to the list), reprocess for failed documents and refresh for ready or failed web pages, and replace file for PDF, Word, text and Markdown documents through a single file drop dialog, with errors shown by code and the row moving to queued (#51).
- URL and FAQ CSV import on the knowledge base page for owners and admins: an "Import URL" dialog that checks the address format before sending and shows blocked and duplicate addresses by code, and an "Import FAQ CSV" dialog that lists each rejected row as row, column and reason and offers a downloadable `faq-template.csv` with the `question,answer` header (#52).

## [0.1.0] - 2026-12-09

### Added

- End-to-end CI now runs against a real API: the workflow checks out API-Relaybird, starts it on a pgvector Postgres service with generated throwaway keys and the fake LLM provider, and points the web app at it; README documents running `npm run e2e` against a local API (#23).
- Access page foundation: an `(auth)` layout with the brand header, locale and theme switchers and a centered card, plus accessible form components (`TextField`, `PasswordField` with a show/hide toggle, `FormError`, `SubmitButton`) and a `useApiForm` hook built on `react-hook-form` and `zod` that maps API field errors onto inputs (#22).
- Sign-up page at `/signup` with name, email, password and organization name (hidden for invite links), client validation, and a one-time recovery codes screen with copy, download and an acknowledgement before continuing; the `RecoveryCodes` component is reusable (#24).
- Login page at `/login` with a safe `next` redirect (`safeNext`), generic invalid credentials message, retry time for locked and rate limited requests, and an account menu with the user name, an account link and log out in the app shell (#25).
- Session guard for the dashboard: `/app` loads `GET /api/me` behind a skeleton, error state with retry or the app, any `UNAUTHENTICATED` response sends the user to `/login` with a safe `next`, the organization switcher replaces the placeholder and changes the current organization everywhere, navigation items are hidden without the permission they need (settings for agents) and `/app/settings` redirects to the first settings page the role can see (#26).
- Organization settings at `/app/settings/organization` (name, time zone, assistant default language) with a permission-aware settings sub-navigation and a no-access state, and a Create organization dialog in the organization switcher that shows the organization limit by code and switches to the new organization; adds shared `Dialog`, `SelectField` and `RequirePermission` components (#31).
- Account recovery page at `/recover`: email, recovery code (any case, hyphen optional) and new password sign the user in, then show how many recovery codes remain with a warning and a link to generate new ones when 2 or fewer are left; errors are shown by code (#27).
- Audit log section on `/app/settings/organization` for owners and admins: events with a translated type label, actor, IP and date in the organization time zone, filters by event type and date range, and cursor-based Load more with empty and error states (#36).
- Team page at `/app/settings/team` listing members with role changes and removal where the actor's role allows it, a "My organizations" section with a confirmed Leave action for non-owned organizations, and a shared accessible `ConfirmDialog` (#32)
- Invitations on the team page: an "Invite member" dialog that shows the link once with a copy button, a pending invitations list with confirmed revocation, and plan limit errors that show used and limit (#33)
- Organization danger zone on the settings page, visible to the owner only: transfer ownership to an admin chosen from the members, and delete the organization by typing its exact name, both confirming the password; after the last organization is deleted the shell offers to create a new one (#35).
- Invitation acceptance page at `/invite/[token]`: shows the organization, role and label, sends signed-out visitors to log in or sign up and back, accepts for signed-in users and makes the new organization current, with clear invalid and already-member states (#34)
- Account page at `/app/account` with a profile section (name, language, theme) and a password section; the profile theme is applied after the session loads and the theme switcher saves it, a language change moves to the same path in the new locale, and changing the password reports that other sessions were signed out (#28).
- Sessions and recovery codes on the account page: the sessions list shows browser and system, approximate IP, last use and a "This device" badge, one session or all the others can be ended after confirmation, and recovery codes can be regenerated with the password and shown once (#29).
- Account deletion on the account page: a danger zone that asks for the password in a confirmation dialog, lists the organizations the user still owns with links to their settings when the API answers `OWNER_REQUIRED`, and on success clears the cache and returns to the landing page (#30).

## [0.0.0] - 2026-12-08

### Added

- Repository setup: license, bilingual README, contribution guide, security policy, code of conduct, issue and pull request templates, Dependabot configuration.
- npm workspaces scaffold: Next.js 16 app (`apps/web`) with React 19 and strict TypeScript 6, ESLint, Prettier, Vitest with Testing Library, and placeholder `packages/loader` and `packages/api-types` (#1).
- GitHub Actions: CI (format, lint, typecheck, unit tests, build, `npm audit`), CodeQL, PR title check and weekly OpenSSF Scorecard, all actions pinned by commit SHA with least-privilege permissions (#2).
- Internationalization with `next-intl`: `/pt` and `/en` routes, `proxy.ts` redirecting `/` by `Accept-Language` (default en), and message files for both locales (#3).
- Security headers for the web app: nonce-based `Content-Security-Policy` with `frame-ancestors 'none'` set by `proxy.ts`, plus HSTS, `Permissions-Policy`, `Referrer-Policy` and `X-Content-Type-Options` on every route; pages now render dynamically (#5).
- Theming: Tailwind CSS 4 with light and dark design tokens, Figtree font, `tailwind-merge` and a light, dark and system theme switcher (`next-themes`) stored locally until the profile exists (#4).
- Layouts: public layout with locale and theme switchers and an empty landing, dashboard shell at `/app` with a collapsible sidebar, mobile drawer and placeholders for the organization switcher, presence and account menu, plus shared skeleton, empty and error state components (#6).
- End-to-end tests with Playwright (Chromium, Firefox, WebKit and a mobile project) and axe: serious accessibility violations on the landing and `/app` shell in pt and en, light and dark, per-request CSP nonce on every script, `frame-ancestors 'none'`, shell drawer and sidebar behavior, locale redirect, and an `e2e.yml` workflow (#8).
- Typed API client: `openapi-typescript` types committed in `@relaybird/api-types`, a fetch client with credentials included and `ApiError`, translated messages for every stable error code with a generic fallback, and a TanStack Query provider with a `useHealth` hook (#7).
- Vercel deployment baseline: `engines.node` in `apps/web` and a bilingual README deploy section covering the project settings, environment variables and the custom domain (#9).

### Fixed

- The CSP sends `upgrade-insecure-requests` only for pages served over https; WebKit applied it to `http://localhost` and loaded no stylesheet (#8).
- The mobile drawer becomes visible before focus moves into it, so the close button receives focus in real browsers (#8).

[Unreleased]: https://github.com/Plovatto/Relaybird/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/Plovatto/Relaybird/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/Plovatto/Relaybird/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Plovatto/Relaybird/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Plovatto/Relaybird/compare/v0.0.0...v0.1.0
[0.0.0]: https://github.com/Plovatto/Relaybird/releases/tag/v0.0.0
