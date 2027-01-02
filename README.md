# Cosmic Signature Frontend

The web frontend for Cosmic Signature — a procedural on-chain art protocol on Arbitrum. Participants make gestures during Performance Cycles, explore deterministic three-body NFT art, anchor tokens, and review protocol allocations.

The app serves two hosts from one codebase: the marketing site (`cosmicsignature.com`) and the live dApp (`app.cosmicsignature.com`). Host routing lives in `proxy.ts`; the marketing shell deliberately excludes the Web3 stack to keep its bundle small.

## Tech Stack

- **Framework:** Next.js 16 (App Router) with TypeScript 5.9 (strict)
- **UI:** React 19, Tailwind CSS v4, Radix UI primitives (shadcn-style components in `components/ui/`), Framer Motion, lucide-react icons
- **Web3:** wagmi v3, viem v2, RainbowKit v2; typed ABIs generated with `@wagmi/cli`
- **Data:** TanStack React Query v5 for all data fetching, Axios for HTTP, Zod for runtime API validation
- **Charts:** Recharts
- **Backdrops:** static CSS on both hosts (`AmbientBackdrop`, the landing hero's atmosphere and starfield); only the artwork moves
- **Testing:** Jest + React Testing Library (unit), Playwright (E2E), jest-axe / axe-core (a11y)
- **Quality:** ESLint 9 (flat config), Prettier, Husky, lint-staged, commitlint, Sentry

## Prerequisites

- Node.js 24.15.0+ on the 24.x line (see `.nvmrc`) or 22.22.2+ on the 22.x line
- npm 11.19 or later with install-script policy support. The project pins npm 11.21.3.
- A Web3 wallet (e.g. MetaMask) for blockchain features

## Getting Started

1. **Clone and install:**

   ```bash
   git clone <repo-url>
   cd cosmicgame-frontend
   npm ci
   ```

2. **Configure environment:**

   ```bash
   cp .env.example .env.local
   ```

   Edit `.env.local` with your values (see [Environment Variables](#environment-variables)).

3. **Start development server:**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

4. **Production build:**

   ```bash
   npm run build
   npm run start
   ```

## Scripts

| Script                       | Description                                                              |
| ---------------------------- | ------------------------------------------------------------------------ |
| `npm run dev`                | Start development server                                                 |
| `npm run dev:testing`        | Boot the full local game harness + app in testing mode (docs/harness.md) |
| `npm run harness`            | Harness CLI: `up`, `down`, `status`, `scenario`, `phase`, `pace`, …      |
| `npm run build`              | Create production build                                                  |
| `npm run start`              | Run production server                                                    |
| `npm run lint`               | Run ESLint (zero warnings allowed)                                       |
| `npm run type-check`         | Run the TypeScript compiler without emitting                             |
| `npm run test`               | Run unit tests (Jest)                                                    |
| `npm run test:coverage`      | Run unit tests with coverage report                                      |
| `npm run test:seo`           | Run the SEO test subset (unit + raw-HTML e2e)                            |
| `npm run test:e2e`           | Run end-to-end tests (Playwright), including the harness tier            |
| `npm run test:e2e:harness`   | Run only the full-stack harness e2e tier (real chain + indexer)          |
| `npm run test:e2e:locales`   | Run every locale's smoke/QA suites plus routing, a11y, and wallet E2E    |
| `npm run test:e2e:ui`        | Run E2E tests with Playwright UI                                         |
| `npm run test:e2e:headed`    | Run E2E tests in headed browser                                          |
| `npm run analyze`            | Production build with bundle analyzer                                    |
| `npm run bundle:budget`      | Check initial JavaScript budgets for both homepages and reading pages    |
| `npm run analytics:landing`  | Read production Web Analytics and save a private landing-page report     |
| `npm run home:check`         | Check both homepages in every locale after a production build            |
| `npm run contracts:generate` | Regenerate typed ABIs from `contracts/*.json`                            |
| `npm run lexicon:scan`       | Enforce the banned-vocabulary lexicon in every locale's copy             |
| `npm run i18n:parity`        | Per-locale catalog report (translated %, values identical to English)    |
| `npm run i18n:strict`        | CI gate: key parity, ICU syntax, placeholders, plural categories         |
| `npm run terminology:check`  | Glossary drift gate for every translated locale                          |
| `npm run i18n:check`         | `i18n:strict` + `terminology:check` + `lexicon:scan` (pre-push runs it)  |
| `npm run white-paper:pdf`    | Regenerate the per-locale white-paper PDFs (pandoc + tectonic)           |
| `npm run llms:build`         | Regenerate AI-facing docs from current localized site content            |

## Homepage engagement

[Landing analytics](docs/landing-analytics.md) explains how the homepage measures
film playback, intentional artwork exploration and in-depth reading. Run
`npm run analytics:landing` with Vercel access to produce a local report. The
report is outside the web root and never goes into a deployment.

## Homepage release checks

The pre-push hook and CI check both film cuts, their posters and the HTML generated
by `npm run build`. CI uses the same loopback data service as Playwright.
The checks require the Observatory
to render, verify localized links and reconcile each featured profile with its cycle records using
exact base units. The ETH, CST and NFT figures cover direct allocations before
costs. Participation CST and Anchor Distributions are separate. If an indexer
returns incomplete records, the page shows the cycle range of the verified
Arbitrum archive in `lib/landing/arbitrum-credits.json`.

The Vercel Git integration deploys `main`. After a successful production deployment,
GitHub's **Verify production** workflow checks both public hosts in every locale.
It compares each page's deployment ID to the Vercel status for the released commit.
It also requests the first 32 bytes of each film and poster to verify range support,
content type, file length and the media header against that commit.
To repeat this check locally, use the production ID shown by Vercel.

```sh
EXPECTED_DEPLOYMENT_ID=dpl_… npm run home:check -- --live
```

## Environment Variables

| Variable                               | Required      | Default             | Description                                           |
| -------------------------------------- | ------------- | ------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_NETWORK`                  | No            | `sepolia`           | Network: `local`, `sepolia`, or `mainnet`             |
| `NEXT_PUBLIC_INFURA_KEY`               | Yes (mainnet) | —                   | Infura API key for Arbitrum mainnet RPC               |
| `NEXT_PUBLIC_RPC_URL`                  | No            | Per-network default | Override the RPC endpoint                             |
| `NEXT_PUBLIC_API_URL`                  | No            | Per-network default | Backend API URL (must include `/api/cosmicgame`)      |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | Yes           | —                   | WalletConnect project ID from cloud.walletconnect.com |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID`       | No            | —                   | Google Analytics 4 measurement ID                     |
| `NEXT_PUBLIC_SENTRY_DSN`               | No            | —                   | Sentry DSN for error reporting                        |
| `COSMICGAME_API_UPSTREAM`              | No            | —                   | Enables same-origin `/api/cosmicgame/*` proxying      |

The public build defaults to V3. For a local V4 rehearsal, set `NEXT_PUBLIC_CONTRACT_MECHANICS_VERSION=4` before building. This enables the eight-question Chaos Zero funding description in each locale. At cutover, regenerate the static AI-facing documents with the same variable set when running `npm run llms:build`. The checked-in documents describe the current public deployment.

## Project Structure

```
├── app/              Next.js App Router pages, layouts, API routes, OG images
├── components/
│   ├── ui/           Design system (Radix wrappers: button, card, tooltip, skeleton, ...)
│   ├── common/       Shared game UI (ConnectWalletButton, GestureStatus, Allocation)
│   ├── home/         Homepage sections (observatory/ control desk: CycleClock,
│   │                 participant intel, GesturePanel, AllocationLedger, ActionDock)
│   ├── layout/       Header, Footer, ErrorBoundary
│   ├── nft/          NFT display (NFTImage, SignatureCard, PagedWall, SignatureViewer)
│   ├── anchoring/    Anchoring (staking) tables and actions
│   ├── attachments/  Attached NFT / ERC-20 showcases
│   ├── tables/       Data tables (gestures, allocations, recipients, ...)
│   ├── landing-v2/   Marketing-site sections
│   └── statistics/   Protocol statistics views
├── config/           App configuration (wagmi, networks, chains, constants, nav)
├── contexts/         React context providers (contract addresses, API data, system mode)
├── contracts/        Solidity ABI JSON files + generated typed ABIs (generated.ts, abis.ts)
├── content/          Typed page copy (landing, learn articles, statistics copy)
├── e2e/              Playwright end-to-end test specs
├── hooks/            Custom React hooks (contract interactions, React Query API hooks)
├── lib/              Fonts, host routing, SEO routes, utilities
├── public/           Static assets (fonts, images)
├── scripts/          CLI tooling (bundle budget, lexicon scan, IndexNow)
├── services/api/     API client with typed domain modules (rounds, tokens, anchoring, ...)
├── styles/           Global CSS, design tokens, typography
└── utils/            Utility modules (format, urls, errors, seo, jsonLd)
```

## Architecture

- **Data fetching:** All backend reads go through React Query hooks in `hooks/useApiQuery.ts` (caching, polling, focus refetch). The HTTP layer in `services/api/` uses Axios with an envelope-validating interceptor; list endpoints accept an optional `ApiPageWindow` for server-side pagination (`pagedPath` in `services/api/client.ts`).
- **Contracts:** ABIs are generated into `contracts/generated.ts` via `npm run contracts:generate` (wagmi CLI). `contracts/abis.ts` re-exports them widened to viem's `Abi` for existing call sites; import from `contracts/generated` for fully literal types.
- **Live updates:** `hooks/useLiveGameDataRefresh.ts` watches the on-chain `BidPlaced` event, invalidates live queries, and dispatches a `cosmic:gesture-placed` window event that drives UI pulses (gesture chat, latest-gesture ticker).
- **Gesture Message Chat:** The home-page chat panel is current-cycle scoped and reuses `useGestureListByCycle(round, 'desc')`; see `docs/gesture-message-chat.md`.
- **Error handling:** Errors are reported to Sentry via `utils/errors.ts`. Wallet errors use `isUserRejection()` to silently handle user-cancelled transactions.
- **SEO:** Per-page metadata via `createMetadata()` (`utils/seo.ts`), JSON-LD via `utils/jsonLd.tsx`, host-aware sitemap/robots, dynamic OG images.
- **State:** Wallet state via wagmi, server state via React Query, shared app state via React contexts.
- **Color schemes:** Shared palette tokens, accessible previews, and a cross-subdomain preference; see [Theme system](docs/theme-system.md).

## Networks

The app supports three networks configured in `config/networks.ts`:

- **local** — Local Hardhat node (chain ID 31337)
- **sepolia** — Arbitrum Sepolia testnet (chain ID 421614)
- **mainnet** — Arbitrum One (chain ID 42161)

Contract addresses come from the backend dashboard API at runtime (`contexts/ContractAddressesContext.tsx`). Switch networks via the `NEXT_PUBLIC_NETWORK` env var.

## Participant terminology

A **Gesture** is the action a participant takes on-chain. The **Last Signer** made the most recent Gesture in a cycle. The **Last CST Signer** made the most recent one with CST. An ETH Gesture leaves the latter role unchanged. These roles require a successful Gesture, so connecting a wallet or signing a message alone does not qualify.

Only the Last Signer can finalize during the exclusive window. After that, anyone can finalize. The **Signature Allocation recipient** is whoever successfully finalizes. Use the [copy guide](docs/design-system.md#copy) for display labels and keep the contract and indexer field names intact.

## Development

### Linting

```bash
npm run lint
```

ESLint uses the modern flat config format (`eslint.config.mjs`) with `eslint-config-next/core-web-vitals`, strict TypeScript rules, and import ordering. The repo enforces zero warnings.

### Commit Conventions

This project uses [Conventional Commits](https://www.conventionalcommits.org/) enforced by commitlint. All commit messages must follow the format:

```
type(scope): description
```

Common types: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`.

### Dependencies

The project uses npm with its default peer-dependency rules. Keep dependency pins in `overrides`. Resolve genuine peer mismatches with a targeted override and avoid `legacy-peer-deps` and `--force`.

`npm ci` enforces the install-script decisions in `package.json`. The locked platform packages supply the native binaries for esbuild, SWC, the Parcel watcher and macOS file events. The build does not need their optional setup steps or AppKit's version reminder.

For a new dependency script, inspect its code and review [npm's install-script commands](https://docs.npmjs.com/cli/v11/commands/npm-install-scripts/). Deny unnecessary scripts by name. Approve only a reviewed, required version and verify a clean install, the tests and the production build. The package-manager tests also check the lockfile entries for other operating systems.

Vercel installs from the lockfile. The two commands in `vercel.json` remove the builder's unsupported `npm_config_cache_dir` setting before invoking npm. The normal npm cache and warning levels remain in effect.

```bash
npm run deps:audit
```

`deps:audit` runs on pre-push and in CI and fails when any of the following holds:

- an advisory is reachable from a production dependency, at any severity;
- a high or critical advisory is reachable anywhere, including development tooling (moderate and low tooling advisories are printed, not blocking);
- the lockfile violates a declared range (`npm ls --all` reports `invalid` or `missing`);
- a nested override that names a root dependency drifts from the root's spec.

There is no standing list of accepted advisories. Fix them in this order, and stop at the first step that works:

1. `npm update <package>` — when the patched release is inside the range the consumer already declares. This is the whole fix most of the time.
2. Bump the consuming package — when a newer release of the consumer declares a patched range.
3. Pin in `overrides` — only when the consumer pins the vulnerable version itself. Add a row to the table below so the pin can be retired when upstream catches up.
4. `audit-exceptions.json` at the repo root — last resort, when no patched release exists anywhere. The file does not exist while the tree is clean. Each entry needs `id`, `package`, `reason`, and `expires` (a calendar date at most 90 days out for tooling, 30 for production scope); expired, stale, or mistyped entries fail the gate, so the list cannot rot.

```json
[
  {
    "id": "GHSA-xxxx-xxxx-xxxx",
    "package": "some-tool",
    "reason": "Reached only through the e2e runner; upstream fix is in review at <link>.",
    "expires": "2026-10-01"
  }
]
```

Every override is a debt with a reason and a retirement condition:

| Override                                                  | Why it exists                                                                                                                                                       | Retire when                                                          |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `@noble/hashes`                                           | Keeps the wallet stack on one copy. `@base-org/account` and `@walletconnect/relay-auth` pin older 1.x releases.                                                     | Both consumers accept the same version.                              |
| `@rainbow-me/rainbowkit > wagmi`                          | RainbowKit 2.x declares `wagmi@^2.9.0` as a peer. The override repeats the app’s wagmi 3 spec.                                                                      | RainbowKit’s peer range includes wagmi 3.                            |
| `@reown/appkit > semver`                                  | AppKit 1.8.19 pins 7.7.2. [The range parser fix](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) requires 7.8.6 on this line.                                    | AppKit permits semver 7.8.6 or newer.                                |
| `@reown/appkit-wallet > zod`                              | The wallet pins 3.22.4. Its frame schemas use the app’s Zod 4 range for the [collection validation fix](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).         | The wallet accepts a patched release (4.6.6+).                       |
| `@vanilla-extract/css > css-what`                         | Vanilla Extract restricts its selector parser to 6.x. [The selector fixes](https://github.com/advisories/GHSA-4x64-245j-54h4) require 8.1.0.                        | Vanilla Extract accepts css-what 8.1.0 or newer.                     |
| `viem > ws`                                               | viem pins ws 8.23.1. The [WebSocket fix](https://github.com/advisories/GHSA-8862-65x6-997w) requires 8.23.4 on this line.                                           | viem permits ws 8.23.4 or newer.                                     |
| `@walletconnect/{core,universal-provider} > es-toolkit`   | WalletConnect pins 1.44.0 or 1.45.1. The [template fix](https://github.com/advisories/GHSA-mc5p-3gj7-h877) requires 1.53.1 or newer.                                | Each consumer permits es-toolkit 1.53.1 or newer.                    |
| `@sentry/bundler-plugins > glob`                          | Sentry restricts glob to 14.x. The [path filtering fix](https://github.com/advisories/GHSA-w4g8-mp59-hhc3) requires 15.0.14 or newer.                               | Sentry permits glob 15.0.14 or newer.                                |
| `@jest/reporters`, `jest-config`, `jest-runtime` → `glob` | Jest 30.5.2 restricts glob to 13.x, below the fixed 15.0.14.                                                                                                        | Remove each override when its consumer allows glob 15.0.14 or newer. |
| `test-exclude > glob`, `test-exclude > minimatch`         | Istanbul’s test-exclude 7 uses glob 10 and minimatch 10. The patches use glob 15.0.14+ and [minimatch 11.0.25+](https://github.com/advisories/GHSA-p9q2-3w37-w9wr). | Remove each override when test-exclude accepts the patched line.     |

### Testing

Unit tests use Jest with React Testing Library. Playwright covers desktop and mobile Chrome and mobile WebKit. The full-stack [harness tier](docs/harness.md) runs the contracts on a local chain with the real indexer and API.

The browser matrix runs in Microsoft's Playwright image. When updating Playwright,
match the image tag to the locked `@playwright/test` version and update the image
digest in `.github/workflows/ci.yml`. The package-manager tests check this pairing.
CI rejects focused tests and fails if a test passes only on retry. The retry
captures a trace and video for the workflow's diagnostic artifacts.

```bash
npm run test              # unit tests
npm run test:coverage     # unit tests with coverage
npm run test:e2e          # end-to-end tests (mocked-API projects + harness tier)
npm run test:e2e:harness  # harness tier only
```

### Local game-state harness (testing mode)

`npm run dev:testing` boots a complete local Cosmic Signature universe — Hardhat chain, deployed contracts, the Go indexer + API, a scenario "director" with a controlled virtual clock, and this app in testing mode with a burner wallet and an in-app control panel. Named scenarios put the real chain and UI in any cycle phase on demand. Full guide: [docs/harness.md](docs/harness.md).
