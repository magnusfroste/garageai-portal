# Project architecture

- Read subdirectory `AGENTS.md` before edits; backend provider rules live there.
- Public garage cards/headers use shared public service/header, aggregate RPCs and canonical identities, never runtime ids.
- Flow: repositories → services/models → hooks → views.
- Derive admin garage status, attention, filtering and sorting in the shared presentation service, so all admin views agree.
- Keep metadata in site_settings; GarageAIMark/useId avoids clashes. Bridge version services own semver/pins; atomic RPCs preserve pins.
- Manual provider model selection uses the shared model-ID validation with vendor names allowed; discovery remains optional because compatible chat APIs do not always expose a model list. Server admin authorization and acceptance tests remain authoritative.
- Keep signup intent as profile metadata, never an authorization role; roles stay in `user_roles`.
- Store validated signup destinations in account auth metadata; shared signupDestination decides same-site continuation and inferred intent, with profile onboarding completion preventing replay after first sign-in.
- Route initial node registration and changed heartbeats through the shared garage registration service, so cleanup and catalogue sync stay consistent.
- Centralize runtime metadata, allowed ports and onboarding tool; resolve demand IDs by runtime to match install filters.
- Compute garage reliability grades only in the `garage_reliability` database function, fed by the five-minute cron, so every view agrees.
- Define portal navigation groups only in `src/models/services/navigation.ts`; public-readable pages use `PublicOrAppLayout`, so visitors and users share routes.
- Build the buyer catalogue (one entry per base model, garages as providers) only in `catalogService.buildCatalog` from public data (curated_models + public garage RPCs); pool weights/shares come only from `_shared/poolPricing.ts`.
- Catalogue, Auto and market routing share one rule: operator offers AND installed AND model/garage not paused AND no agent_state; no per-model admin block or garage disabled/paused_by_admin; latest acceptance test not failed. Admin blocks always win and are never lifted automatically. Reasons are admin, failed_test, paused, not_offered, not_routed: only syncModels sets automatic reasons, only admins set admin. Garage blocks map to paused; rows for models gone from inventory are deleted unless admin-blocked. Never add another catalogue/Auto/routing on/off flag. Four controls: operator For sale per model + Pause garage; admin Block per model + Block garage; everything else is derived status in modelAvailability.
- Decide tool-calling support only from the acceptance-test probe (`garage_model_tests.supports_tools`, public via `garage_tool_support`); chat backend and UI share one "garage/<g>/<m> vs pool" match.
- The portal is English only: keep `t()` (`src/i18n`) as a pass-through for English source strings, with no locales, switcher or language detection; site_settings and mail templates are read in English only.
- Grant purchased credits through one idempotent shared claim path; total budget = starting credit + purchased credits.
- Signup starts with zero credit; claim-starter-credit verifies Turnstile, uses service-only atomic claim/rate-limit RPCs, and imports the unchanged gateway user helper; the public default-budget setting supplies the claim amount.
- claim-starter-credit injects cleanup guards/deleters; failed guards retain accounts; best-effort gateway deletion precedes auth deletion. Record codes service-only without FK; Ops returns 24h counts only; responses stay unchanged.
- Share the browser-link connection view across current and former wizard URLs; advanced token renewal uses Bridge credentials only, so portal connection stays independent of legacy scripts.
- Gateway health owns live availability. Market routes require offers/tests; owner `mine/` routes use heartbeat inventory independently of market visibility/pause, with shared private planning and gateway access checks.
- Audit garage price changes with an atomic database trigger, then reconcile both token prices; statements always sum recorded request spend to keep historical rates.
- Single-garage views use owner-scoped aggregates; recorded spend is never repriced. Shared modelPrices resolves model overrides before routing.
- Cache-read overrides are explicit portal inputs only; routing derives effective prices from stored model/garage settings on every sync and never persists gateway prices as overrides, preventing price feedback after clearing or input changes.
- Keep garage_models.model as the runtime id (sent upstream, never shown to buyers) and canonical_model as the catalogue/pool name: OpenRouter-style `<creator>/<model>` from the org/family tables in `modelIdentity.ts` (SQL mirror `normalise_model_id`), mesh names normalised by the DB trigger, model pages use a splat route (names contain `/`), only admins may alias endpoint-provider models, deployment ids derive from the runtime id.
- Record connect-script progress only via the `onboarding-report` edge function (register-token auth, service-role insert, rate-limited, newest 200 kept); derive step states only in `onboardingProgress.ts`, so wizard, admin Supply and gateway agree.

- Energy windows are service-written and atomically rolled into daily runtime-model totals by an insert trigger; protected summaries and a canonical-only public RPC compute efficiency from summed busy Wh, never average reported ratios.

## Where logic lives

- Keys snapshots use get-keys-activity with server-owned key/account scope and a three-minute account-scoped query without polling; shared keyActivity aggregates hash/alias matches and strips gateway identifiers before returning data.

- Admin Auto pickers share alphabetical/search options in autoRouteService; selections persist either curated IDs or canonical pool names through the repository, while shared autoRoute expands healthy desired pool members with inherited weights and deduplicates at the lowest position.

- Buyer first-answer eligibility uses the account-scoped, service-written first-request marker checked against successful gateway logs; the signed-in layout alone owns the ephemeral default-key value and shares it with setup views, never browser storage.
- Chat-first onboarding arms and consumes prompt metadata through the shared first-chat service before sending; API setup receives the layout's ephemeral key, and Bridge approval saves explicit visibility before releasing credentials, preventing replay and accidental market registration.

- Chat initial selection and unavailable-machine fallback derive only in chatModelChoice; wait for owner inventory and account-scoped device preferences before selecting, so asynchronous loading cannot force Auto.

- Support uses protected database RPCs for sending, reading receipts, availability and daily prompt claims; repository → service → hook → signed-in shell/inbox. Derive effective availability from the settings date at read time (no expiry cron); database insert triggers enforce Off. Diagnostic context is allowlisted and secret-redacted before storage; ops reads only aggregate support statistics, never messages or identities.

- Account legal version/links and transition eligibility share `_shared/accountTerms.ts` with a SQL mirror; own-user acceptance and per-version notice dismissal use protected RPCs, and the signup trigger records the current version, so a notice dismissal never grants action access or changes legal acceptance.

- Smart plans in shared garageSmart; locked RPCs limit daily changes. Signup paths share BridgeInstallLine and StartingPaths to keep connection commands consistent.

- Announcements use repository → service → hook → views; RLS enforces audience/window/admin access and the signed-in shell owns the bar, preventing public exposure.

- The portal decides what should hold: people's decisions and business terms (models for sale, prices, the garageai/auto list, garages, owners, terms, earnings, accounts, onboarding). The gateway (LiteLLM) carries it out within seconds: routing, failover, cooldown, context checks, health. Never build a fast reaction (failover, retries, timeouts, blocking) as a portal function on a schedule. Never make a routing or health decision from gateway data gathered while the gateway itself is unreachable: treat it as inconclusive. Routing, pricing and health code needs tests. Full rationale: https://github.com/magnusfroste/garageai/blob/main/docs/architecture.md (syncModels moves into a separate control plane when there is more than one gateway or region).
- The Logs page reads one paged account-wide request list (get-request-logs, 100 rows/page by gateway user), never one usage call per key, so it stays fast as keys grow.

- Garages use only Bridge tunnel transport; providers use endpoint transport, with endpoint health evaluated before tunnel rules so provider behavior stays unchanged.
- Shared gateway settings/user helpers accept structural query interfaces across SDK versions; payment callers share the current npm SDK to avoid nominal class mismatches without downgrading payments.
- Bridge release error recovery belongs in the atomic `record_bridge_run` upsert; retain first-seen timestamps and error history so transient failures do not reset promotion age.
- Resolve caller addresses only through `_shared/callerAddress`; trust the client-address header only for allowlisted gateway proxies and omit proxy-derived country when used, so rate limits remain caller-scoped without trusting direct callers.
- Event mail uses protected PostgreSQL eligibility/claims and durable account cap/dedupe state with one leased worker; repository → service → hook → views keeps mail controls separate, and log retention cannot reset delivery limits.
- Customer keys API (`customer-keys`) authenticates only hashed `gai-mgmt-` management keys via the atomic `management_key_auth` RPC (use + 60/min limit), resolves key hashes only through `_shared/customerKeys.ownKey` within that account, and creates gateway keys only via `createPortalKey` kind `managed`; management keys never reach the gateway.
