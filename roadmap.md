# Roadmap

- [x] Admin provider endpoint changes: create-provider validates and probes the new endpoint before writes, preserves existing models/settings, re-registers with the effective key, and Supply shows acceptance/missing-model results. 611 tests pass/1 skip with the same 4 existing failures and 1 startup error; isolated menu/dialog/error/success checks passed. Only create-provider deployed; no shared backend files changed. Live signed-in save not checked because no matching admin account was available.

- [x] Catalogue no longer keeps unrouted models: migration 0112 (not_routed reason, garage_latest_tests lookup), same-run disable of failed/unrouted rows, supports_tools filled from latest passing test, admin "All models failing tests" badge; importing functions deployed.

- [x] New-user credits/keys/chat path: explanatory persisted refusals, confirmed admin grants, reordered checklist, key examples/tests, shared 402 cards, low-balance warning, credit-gated show-once default keys and Free badges. Four functions deployed; 597 tests pass/1 skip with the same 4 existing failures and 1 startup error; typecheck clean. Isolated desktop browser checks passed without live writes; anonymous deployed-function checks return 401. No shared backend files changed.

- [x] Starter-credit refusal recording: migration 0111 verified service-only, no FK/personal details; responses and deletion preserved; both functions deployed. 44 focused tests pass; full suite 576 pass/1 skip/4 existing failures/1 existing semver startup error. Authenticated live Ops 200 shows claimed/refused counts matching database (0/0); no live claim or account deletion performed; shared files unchanged.

- [x] Four availability controls: migration 0110 verified (zero legacy model pauses/disabled garages), atomic both-tier model Block/Unblock, shared modelAvailability status, private-safe admin garage pause retained; no shared backend files changed; set-garage-paused deployed; 38 focused tests pass; full suite 569 pass/1 skip/4 fail/1 startup error. Desktop/mobile isolated save/readback passes; live signed-in verification unavailable (no requester account).

- [x] Restore garage-block recovery and orphan catalogue cleanup; migration 0109 verified with zero stranded rows; 16 affected functions deployed; 36 focused tests pass; full suite 555 pass/1 skip with the same 4 existing failures and 1 startup error.

- [x] Fix catalogue/Auto offer eligibility and admin/test precedence; migration 0108 verified (seven not_offered, Qwen dedicated admin retained); 16 affected functions deployed; 33 focused tests pass; full suite 552 pass/1 skip/4 existing failures/1 startup error; public catalogue loads without errors. Manual live sync unavailable (no signed-in admin); existing disabled-row health remains until next sync.

- [x] Guarded disposable-account cleanup in claim-starter-credit deployed; 37 focused tests pass, full suite 542 pass/1 skip with 4 existing failures and 1 startup error; shared helpers unchanged, no test users or live account deletions during verification.
- [x] Harden starter-credit claims with confirmed-email, disposable-domain/MX and hashed-IP checks; paused-credit UI already hidden at amount 0; 19 focused tests pass; migrations 0106/0107 and claim-starter-credit deployed.
- [x] Starter credit: zero-credit signup, protected once-only claim and five/hour guard, Turnstile card and signup copy; 9 claim tests pass, claim-starter-credit deployed.
- [ ] Starter credit real signed-in Turnstile claim — blocked: no matching app account and test-account creation failed.

- [x] Whole-pool Auto entries: migration 0102 verified, expansion/dedupe/weights and admin picker/member details; 25 focused tests pass, desktop/mobile isolated add/change/readback passes; 17 importing functions deployed; publication requested. Existing saved single entries unchanged.
- [ ] Whole-pool Auto real-account save/readback — blocked: requester has no matching app account; isolated UI and repository tests passed without altering live entries.

- [x] Keys: get-keys-activity deployed, own-account last-used and 30-day consumption, three-minute cache/no polling; 9 focused tests pass, desktop/mobile isolated details/UTC/one-call checks pass, deployed OPTIONS 200 and anonymous POST 401; full suite 497 pass, 1 skip, 2 existing failures and 1 existing semver error; frontend publication requested.
- [ ] Keys real-account gateway readback — blocked: requester has no matching app account; sign in to the preview to verify actual usage. No account/key records changed.

- [x] Replace Admin Auto model selection with searchable alphabetical pickers; 8 focused tests pass, desktop/mobile isolated keyboard/search/add/change checks pass; full suite 488 pass, 1 skip, 2 known failures and 1 existing semver startup error. Real-account save unavailable because requester has no matching auth account; frontend publication requested.

- [x] Apply owner-approved portal typography and neutral catalogue/supply filters; desktop/mobile font loading, collapsible groups and filter selection verified with no page errors or horizontal overflow; build OK; 483 tests pass, 1 skip, 2 existing failures and 1 existing semver startup error; frontend publication requested.

- [x] Event mail: migrations 0096/0097, protected storage and durable cap/dedupe worker, bilingual admin/account/unsubscribe UI, counts-only Ops, authenticated event-mail cron every 15 minutes verified Off, 463 pass/1 existing skip; publication requested with mode Off.
- [ ] Event mail real delivery — blocked: BREVO_API_KEY still absent (MAIL_LINK_SECRET now exists); one-click POST target is the function's own URL because app-path POST forwarding was skipped by the owner; mode Off so nothing is evaluated or sent.

- [x] Chat-first onboarding and one-time first answer; three starting paths with access chosen before Bridge approval; intent-aware, counts-only Ops buyer funnel; 426 pass/1 existing skip/0 fail; both changed functions deployed and frontend publication requested.
- [ ] Chat-first real-account signup/first answer/approval readback — blocked: requester has no matching app auth account; isolated signed-in desktop/mobile flow verified once-only send, key setup/manage=1 and private approval; production aggregate counts read back.

- [x] Backend-only Bridge auto-promotion recovery: migration 0092 applied live; v1.5.0 errors 1→0 with first-seen/history preserved; four isolated PostgreSQL regression tests and full suite pass (411 pass, 1 existing skip, 0 fail); pickStable/frontend/other functions/dependencies unchanged.

- [x] Remove NetBird code/UI; transport defaults and guarded legacy history applied (0090 + corrective 0091), providers endpoint, v100 retained because owned; 407 tests pass/1 pre-existing skip, 14 direct function checks pass, 36 functions deployed, security scan completed; frontend publication requested.
- [ ] Tunnel removal signed-in connection approval/admin readback — blocked: requester has no matching app account; public desktop/mobile and deployed invalid-transport/auth refusal verified.

- [x] Reset exactly three approved cache overrides and audit admin approval/reason; live Qwen pool/dedicated 0.060 and deliberate autoversio 0.006 verified after sync.
- [ ] dgx-city paid cache 0.035 gateway readback — blocked: garage offline (runtime_ok false), paid routes absent; free mine route remains 0. Approved stored overrides are null and input is 0.14.
- [x] Buyer first-answer: shared inline terms/default show-once key, Auto sample prefill, key-filled examples, successful account request marker, Swedish/mobile; 40 affected tests pass, build OK, desktop/mobile isolated acceptance/key/prefill/completion checks passed; backend deployed.
- [ ] Buyer real-account acceptance/key/first-answer readback — blocked: requesting user has no matching auth session; verified isolated UI flow, gateway account filtering, anonymous refusal. Frontend publication requested for app.garageai.eu after passing final checks.

- [x] Preserve signup destinations in account auth metadata through confirmation and first sign-in; shared validation rejects external hosts, Bridge records operator intent, model entry goes to keys with buyer intent; 56 related tests passed, one unrelated persistence test skipped; fresh-device browser fixtures verified Bridge code, key step and generic path question; publication requested.
- [ ] Signup real-email confirmation/readback — blocked: requester has no matching app account/session; account metadata submission and fresh-device continuation verified with isolated browser responses, hosted redirect allow-list verified read-only.

- [x] Remove gateway-to-model cache-read adoption; 33 pricing/routing tests pass (including clearing, input changes and non-creation); all 15 importing functions deployed. Read-only audit: six active tier overrides and one retained override; no overrides reset. Per-model original write time/actor are not recorded; latest row updates are not price-change timestamps.
- [x] Approved cache resets saved with history and autoversio-south gateway readback verified; dgx-city readback blocked by offline garage as above.

- [x] Update account terms to 2026-10-25; preserve legacy acceptance until 2026-11-09; persist dismissible English/Swedish notice; existing Admin Users accepted-version column retained; migration 0085 and six affected functions deployed; 21 tests passed, desktop/mobile notice fixtures verified; frontend publication requested
- [ ] Terms transition real signed-in acceptance/dismissal readback — blocked: no requesting-user auth account; privileged rollback persistence test skipped on read-only sandbox connection

- [x] Validate Bridge energy/update reports; migration 0084 stores windows and atomic daily totals; 90-day daily cleanup; owner/admin/public/ops displays; 38 heartbeat tests and live rollback storage/weighted-efficiency/RLS checks passed; garage-m1 live energy window verified; backend deployed and publication requested
- [ ] Energy real signed-in owner/admin readback and gateway-authenticated ops response — blocked: requester has no matching auth account and no gateway session is available; public page and desktop/mobile summary fixtures verified

- [x] Preserve integer GPU watts (0–5000) and temperature (0–200); 22 tests passed, 142 W / 61 °C admin desktop/mobile fixtures verified, live dgx-city heartbeat stored 13 W / 45 °C; node-heartbeat deployed, frontend publication requested. gateway-targets already forwards agent.machine; ops-summary does not forward machine telemetry.
- [ ] GPU telemetry real signed-in admin verification — blocked: requester has no matching auth account; live heartbeat storage and admin desktop/mobile fixtures verified

- [x] Chat model choice: remembered healthy choice before Auto, newest awake owner machine on first visit, quiet asleep fallback with Switch back; 103 related tests passed, desktop/mobile fixture picker/reload/override verified, publication requested
- [ ] Chat choice real-account verification — blocked: no auth user matches requester; safe browser fixtures verified without account changes

- [x] Support availability: admin On/Away/Off setting, automatic UTC date expiry, Account read-only access, server Off guard and ops mode; English/Swedish, 95 tests and live rollback security checks passed, browser fixtures verified; publication requested

- [x] Ask Magnus: protected threads/messages, safe context and daily limits; signed-in dock/mobile/chat entry, stuck signals, admin inbox, anonymous ops statistics, Swedish; 92 related tests and live rollback security tests; ops deployed and verified
- [ ] Ask Magnus real signed-in end-to-end verification — blocked: no matching requester account and explicit Magnus session approval unavailable; desktop/mobile/chat/inbox fixture send/readback verified
- [ ] Ask Magnus privacy policy row — blocked: website source is in separate GitHub repository www/src/legal/privacy.md; exact additive patch prepared in docs/privacy-support.patch, cannot publish that external website here
- [x] Ask Magnus frontend publication requested alongside deployed compatible backend

- [x] My machine: heartbeat-owned free private deployments, owner visibility control, public exclusions, owner chat picker and API copy; migration 0079 applied, functions deployed, 93 tests passed; live 12 free private routes, paused retention and owner/other request checks verified; publish requested
- [ ] My machine signed-in visibility save/readback — blocked: requester has no matching auth account and explicit-account session approval is unavailable; desktop/mobile owner fixtures verified
- [ ] Gateway /v1/models listing — existing gateway returns 422 for both temporary owner and other keys; private owner requests return 200, other requests 404; portal picker uses protected owner reads independently

- [x] Credit hardening: shared key limits, 27-key verified backfill (4 internal excluded), atomic refund/dispute ledger and Stripe subscriptions, rename-only permissions, no implicit gateway keys, initial-balance fallback/retry; 34 tests and rollback SQL passed; no plaintext wipe
- [ ] Verify initial balance in a real signed-in signup flow — blocked: requester has no matching account/session

- [x] Allow original vendor models in admin endpoint providers and aliases; retain garage restrictions; native Anthropic adapter shared by probes/routes; 42 tests pass, compatible functions deployed and authenticated live validation checked without writes
- [ ] Verify a real Anthropic provider save and paid response — requires provider credential and an explicitly selected available model; no provider/account records changed during validation

- [x] Pass saved Auto priority into gateway routing params, add English/Swedish note; 18 tests passed and live /model/info verified integer orders 1/2/3 after normal reconciliation, without changing saved entries/prices

- [x] Add account terms storage, own-user acceptance and signup recording; protect key/payment/garage actions
- [x] Add signup checkbox, persistent app banner, legal links and admin terms column in English/Swedish
- [x] Add daily twelve-month onboarding retention; focused tests and fixture browser signup/banner checks; deployed changed functions
- [ ] Verify account terms with real signup/OAuth and signed-in acceptance — blocked: no requesting-user account/session; fixture flows checked
- [ ] Legal Terms/Privacy URLs must become reachable — supplied URLs return 404

- [x] Classify internal keys, separate customer demand/counters and show test totals only in Admin
- [x] Add first-sign-in AI/GPU paths and Overview fallback in English/Swedish
- [ ] Send once-only ten-minute welcome — blocked: sender domain not configured; eligibility/state prepared, sender and scheduling deferred
- [ ] Verify real-account first-sign-in — blocked: requesting user has no matching app account
- [x] Verify filtering/eligibility rules, migrations and deployment; desktop/mobile starting paths checked
- [ ] Verify live customer history replay — waiting for scheduled ingestion; unknown historical keys excluded conservatively

- [ ] Fetch Bridge releases every six hours, preserve admin pin and expose version setting safely
- [ ] Add operator update commands, admin version column/outdated filter and Operations Center version summary
- [ ] Test version rules, verify signed-in views, deploy functions and publish

- [x] Replace portal marks and favicon; add Apple touch icon; verified signed-in /connect and /bridge/link plus auth; theme/layout unchanged

- [x] Remove portal legacy scripts, retain Bridge linking and advanced token renewal; Swedish updated, 90 tests pass, build clean
- [ ] Verify signed-in Bridge-only controls — blocked: requesting user's email has no app account/session
- [x] Request publication of the Bridge-only portal

- [x] Add announcements schema, audience security, Admin management and signed-in bar (no seed rows)
- [x] Remove garage-card callout entirely; keep announcements only; tests pass and build clean
- [x] Verify announcement rule tests, public/auth exclusion and desktop/mobile previews
- [ ] Verify signed-in Admin save/read/dismiss flow — blocked: no session for the requesting account; no announcement rows permitted

- [x] Align public garage cards/profile headers with catalogue, verify anonymous data and desktop/mobile interactions

- [x] Clarify operator earnings and add audited admin pricing
- [x] Finish catalogue home, overview checklist, logs, reliability, credits and navigation
- [x] Review all pages at desktop/mobile sizes and report screenshots (previous clarity round)
- [x] Publish the current frontend — explicit deployment requested in the Bridge-first revision
- [x] Make Bridge the default, retain collapsed legacy commands, and display the latest connection tool
- [x] Verify shared Bridge-first controls at desktop/mobile sizes and connection rules (10 tests)
- [x] Request publication of this revision to app.garageai.eu (deployment scheduled)

- [x] Complete v1.0 onboarding review fixes 1–9 and verify mobile, commands, and starter credit
- [x] Request publication of the v1.0 onboarding review fixes to app.garageai.eu (deployment scheduled)

- [x] Audit the six remaining security/routing workstreams against current code and backend state
- [x] Complete routing reconciliation, hourly probes, and runtime-secret persistence
- [x] Complete connect-script command hardening and remove the legacy public script
- [x] Complete budgets, payments, LiteLLM user repair, and Stripe webhook handling
- [x] Complete render proxy and platform-traffic exclusions
- [x] Run typechecks and focused/live tests
- [x] Deploy backend functions and publish the frontend (previous review)
- [x] Report migration, test results, webhook URL/event, and external secret blocker (previous review)

- [x] Managed models step 1 (Add/Remove on My garages) and step 2 (offer page)
- [x] Rebuild My garage: status, earnings, offers and collapsed full-control Details; English/Swedish
- [x] Implement Smart settings, nightly 04:30 UTC selection, atomic daily limit and owner-only app notices
- [ ] Smart email notices — blocked: no project sender domain; email infrastructure/templates require domain setup
- [x] Test Smart/default/price/report rules; verify desktop/mobile fixture layout; deploy nightly function and verify safe no-op live
- [ ] Real-account Smart toggle, price save and fetch flow — blocked: requester has no app account; explicit-account session approval unavailable
- [x] Request publication of My garage and Smart to app.garageai.eu
