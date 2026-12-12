import { expect, test } from "bun:test";
import { handleClaim, NOT_ELIGIBLE_BODY, IP_CLAIMED_BODY, EMAIL_UNCONFIRMED_BODY, type ClaimDependencies, type ClaimedProfile, type RefusalReason } from "../../supabase/functions/claim-starter-credit/handler";
import { starterCreditService } from "../../src/models/services/starterCreditService";

const profile: ClaimedProfile = { id: "account-a", starting_credit_usd: 5, purchased_credits_usd: 12 };
const request = (token: unknown = "turnstile-token", jwt = "verified-jwt", headers: Record<string, string> = {}) => new Request("https://example.test", {
  method: "POST", headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json", ...headers }, body: JSON.stringify({ token }),
});
function fixture() {
  const calls = { claims: [] as string[], sync: [] as ClaimedProfile[], attempts: 0, verifies: 0, ipChecks: 0, ipRecords: [] as string[], deletions: [] as string[], refusals: [] as Array<{ userId: string; reason: RefusalReason }> };
  let claimed = false;
  const deps: ClaimDependencies = {
    secret: "test-only-secret",
    authenticate: async jwt => jwt === "verified-jwt" ? "account-a" : null,
    amount: async () => 5,
    account: async () => ({ email: "person@example.com", emailConfirmedAt: "2026-12-01T00:00:00Z" }),
    now: () => Date.parse("2026-12-02T02:51:00Z"),
    deletionGuard: async () => ({ purchasedCredits: 0, createdAt: "2026-12-01T00:00:00Z", gatewayUserId: "gateway-a", isAdmin: false, ownsGarage: false, hasUsage: false }),
    deleteGatewayUser: async id => { calls.deletions.push(`gateway:${id}`); return 200; },
    deleteAuthUser: async id => { calls.deletions.push(`auth:${id}`); },
    disposableDomains: async () => new Set<string>(),
    resolveMx: async () => [],
    ipAlreadyClaimed: async () => { calls.ipChecks++; return false; },
    recordIpClaim: async (_ipHash, userId) => { calls.ipRecords.push(userId); },
    recordRefusal: async (userId, reason) => { calls.refusals.push({ userId, reason }); },
    hashIp: async ip => {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
      return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    },
    attempt: async () => ++calls.attempts <= 5,
    verify: async () => { calls.verifies++; return true; },
    claim: async userId => {
      calls.claims.push(userId);
      if (claimed) return null;
      claimed = true;
      return profile;
    },
    sync: async p => { calls.sync.push(p); },
  };
  return { deps, calls };
}

async function expectRefusal(deps: ClaimDependencies, req = request("token", "verified-jwt", { "cf-connecting-ip": "203.0.113.10" }), body = NOT_ELIGIBLE_BODY) {
  expect(await handleClaim(req, deps)).toEqual({ status: 403, body });
}

test("missing Turnstile secret fails closed and grants nothing", async () => {
  const { deps, calls } = fixture();
  deps.secret = undefined;
  expect((await handleClaim(request(), deps)).status).toBe(503);
  expect(calls.claims).toEqual([]);
  expect(calls.verifies).toBe(0);
  expect(calls.refusals).toEqual([]);
});

test("failed verification never grants starter credit", async () => {
  const { deps, calls } = fixture();
  deps.verify = async () => false;
  expect((await handleClaim(request(), deps)).status).toBe(400);
  expect(calls.claims).toEqual([]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "turnstile_failed" }]);
});

test("JWT identity alone determines the account being credited", async () => {
  const { deps, calls } = fixture();
  expect((await handleClaim(request("valid", "invalid"), deps)).status).toBe(401);
  expect(calls.attempts).toBe(0);
  await handleClaim(new Request("https://example.test", { method: "POST", headers: { Authorization: "Bearer verified-jwt" }, body: JSON.stringify({ token: "valid", user_id: "account-b", credit: 1000 }) }), deps);
  expect(calls.claims).toEqual(["account-a"]);
});

test("five attempts are allowed and the sixth is blocked before verification", async () => {
  const { deps, calls } = fixture();
  deps.verify = async () => { calls.verifies++; return false; };
  for (let i = 0; i < 5; i++) expect((await handleClaim(request(), deps)).status).toBe(400);
  expect((await handleClaim(request(), deps)).status).toBe(429);
  expect(calls.verifies).toBe(5);
  expect(calls.claims).toEqual([]);
  expect(calls.refusals).toEqual([
    ...Array.from({ length: 5 }, () => ({ userId: "account-a", reason: "turnstile_failed" })),
    { userId: "account-a", reason: "rate_limited" },
  ]);
});

test("successful claim returns the configured amount and syncs starting plus purchased profile", async () => {
  const { deps, calls } = fixture();
  expect(await handleClaim(request(), deps)).toEqual({ status: 200, body: { credit: 5 } });
  expect(calls.sync).toEqual([profile]);
  expect(calls.sync[0].starting_credit_usd + calls.sync[0].purchased_credits_usd).toBe(17);
  expect(calls.refusals).toEqual([]);
});

test("concurrent verified requests grant once and duplicate claims return 409", async () => {
  const { deps, calls } = fixture();
  const results = await Promise.all([handleClaim(request(), deps), handleClaim(request(), deps)]);
  expect(results.map(r => r.status).sort()).toEqual([200, 409]);
  expect(calls.sync.length).toBe(1);
});

test("gateway failure does not permit a second grant", async () => {
  const { deps } = fixture();
  deps.sync = async () => { throw new Error("Gateway unavailable"); };
  expect((await handleClaim(request(), deps)).status).toBe(502);
  expect((await handleClaim(request(), deps)).status).toBe(409);
});

test("empty and oversized tokens are rejected without a grant", async () => {
  for (const token of [null, "", " ", 123, "a".repeat(2049)]) {
    const { deps, calls } = fixture();
    expect((await handleClaim(request(token), deps)).status).toBe(400);
    expect(calls.claims).toEqual([]);
    expect(calls.refusals).toEqual([{ userId: "account-a", reason: "turnstile_failed" }]);
  }
});

test("unconfirmed email is refused before attempts and Turnstile", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@example.com", emailConfirmedAt: null });
  await expectRefusal(deps, request("token", "verified-jwt", { "cf-connecting-ip": "203.0.113.10" }), EMAIL_UNCONFIRMED_BODY);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.claims).toEqual([]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "email_unconfirmed" }]);
});

test("a listed disposable domain is refused without recording an attempt", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "disposable_domain" }]);
});

test("a parent-domain blocklist match is refused", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@a.b.example.com", emailConfirmedAt: "2026-12-01T00:00:00Z" });
  deps.disposableDomains = async () => new Set(["b.example.com"]);
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "disposable_domain" }]);
});

test("an explicitly blocked domain is refused", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@rurasa.my.id", emailConfirmedAt: "2026-12-01T00:00:00Z" });
  await expectRefusal(deps);
  expect(calls.verifies).toBe(0);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "blocked_domain" }]);
});

test("a blocked MX suffix is refused", async () => {
  const { deps, calls } = fixture();
  deps.resolveMx = async () => ["mail.erinn.biz."];
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "blocked_mx" }]);
});

test("DNS failure does not block an otherwise eligible claim", async () => {
  const { deps, calls } = fixture();
  deps.resolveMx = async () => { throw new Error("DNS unavailable"); };
  expect((await handleClaim(request(), deps)).status).toBe(200);
  expect(calls.claims).toEqual(["account-a"]);
});

test("an IP already claimed within 24 hours is refused before attempts and Turnstile", async () => {
  const { deps, calls } = fixture();
  deps.ipAlreadyClaimed = async ipHash => { calls.ipChecks++; return /^[a-f0-9]{64}$/.test(ipHash); };
  await expectRefusal(deps, request("token", "verified-jwt", { "cf-connecting-ip": "203.0.113.10" }), IP_CLAIMED_BODY);
  expect(calls.ipChecks).toBe(1);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "ip_claimed_24h" }]);
});

test("a successful claim stores only the injected IP hash with the account", async () => {
  const { deps, calls } = fixture();
  let storedHash = "";
  deps.recordIpClaim = async (ipHash, userId) => { storedHash = ipHash; calls.ipRecords.push(userId); };
  expect((await handleClaim(request("token", "verified-jwt", { "x-forwarded-for": "198.51.100.8, 10.0.0.1" }), deps)).status).toBe(200);
  expect(storedHash).toMatch(/^[a-f0-9]{64}$/);
  expect(storedHash.includes("198.51.100.8")).toBe(false);
  expect(calls.ipRecords).toEqual(["account-a"]);
});

test("no IP header skips the IP check and still allows the claim", async () => {
  const { deps, calls } = fixture();
  deps.ipAlreadyClaimed = async () => { throw new Error("IP store must not be called"); };
  expect((await handleClaim(request(), deps)).status).toBe(200);
  expect(calls.ipChecks).toBe(0);
  expect(calls.ipRecords).toEqual([]);
});

test("zero configured amount refuses before account checks, attempts and Turnstile", async () => {
  const { deps, calls } = fixture();
  deps.amount = async () => 0;
  deps.account = async () => { throw new Error("Account lookup must not run"); };
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.claims).toEqual([]);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "amount_zero" }]);
});

test("claim card is eligible only for unclaimed accounts with a positive default", () => {
  expect(starterCreditService.eligible(null, 5)).toBe(true);
  expect(starterCreditService.eligible("2026-12-01T00:00:00Z", 5)).toBe(false);
  expect(starterCreditService.eligible(undefined, 5)).toBe(false);
  expect(starterCreditService.eligible(null, 0)).toBe(false);
});

for (const [name, overrides] of [
  ["purchased credits", { purchasedCredits: 1 }],
  ["older than seven days", { createdAt: "2026-11-24T00:00:00Z" }],
  ["exactly seven days old", { createdAt: "2026-11-25T02:51:00Z" }],
  ["admin", { isAdmin: true }],
  ["garage owner", { ownsGarage: true }],
  ["token usage", { hasUsage: true }],
] as const) {
  test(`disposable account with ${name} is kept`, async () => {
    const { deps, calls } = fixture();
    const original = deps.deletionGuard;
    deps.deletionGuard = async id => {
      const guard = await original(id);
      return guard ? { ...guard, ...overrides } : null;
    };
    deps.disposableDomains = async () => new Set(["example.com"]);
    await expectRefusal(deps);
    expect(calls.deletions).toEqual([]);
    expect(calls.attempts).toBe(0);
  });
}

test("null purchased credits permit disposable deletion", async () => {
  const { deps, calls } = fixture();
  const original = deps.deletionGuard;
  deps.deletionGuard = async id => {
    const guard = await original(id);
    return guard ? { ...guard, purchasedCredits: null } : null;
  };
  deps.disposableDomains = async () => new Set(["example.com"]);
  await expectRefusal(deps);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
});

for (const status of [200, 404, 500]) {
  test(`gateway deletion HTTP ${status} still proceeds to auth deletion`, async () => {
    const { deps, calls } = fixture();
    deps.disposableDomains = async () => new Set(["example.com"]);
    deps.deleteGatewayUser = async id => { calls.deletions.push(`gateway:${id}`); return status; };
    await expectRefusal(deps);
    expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
  });
}

test("gateway exception still proceeds to auth deletion", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  deps.deleteGatewayUser = async id => { calls.deletions.push(`gateway:${id}`); throw new Error("timeout"); };
  await expectRefusal(deps);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
});

test("auth deletion failure preserves the refusal", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  deps.deleteAuthUser = async id => { calls.deletions.push(`auth:${id}`); throw new Error("failed"); };
  await expectRefusal(deps);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
});

test("guard lookup failure keeps the disposable account", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  deps.deletionGuard = async () => { throw new Error("lookup failed"); };
  await expectRefusal(deps);
  expect(calls.deletions).toEqual([]);
});

for (const reason of ["unconfirmed", "IP", "zero amount", "rate limit", "Turnstile"] as const) {
  test(`${reason} refusal never checks deletion guards or deletes`, async () => {
    const { deps, calls } = fixture();
    let guardChecks = 0;
    deps.deletionGuard = async () => { guardChecks++; throw new Error("must not run"); };
    if (reason === "unconfirmed") deps.account = async () => ({ email: "person@rurasa.my.id", emailConfirmedAt: null });
    if (reason === "IP") deps.ipAlreadyClaimed = async () => true;
    if (reason === "zero amount") deps.amount = async () => 0;
    if (reason === "rate limit") deps.attempt = async () => false;
    if (reason === "Turnstile") deps.verify = async () => false;
    const result = await handleClaim(request("token", "verified-jwt", { "cf-connecting-ip": "203.0.113.10" }), deps);
    expect(result.status).toBe(reason === "rate limit" ? 429 : reason === "Turnstile" ? 400 : 403);
    expect(calls.deletions).toEqual([]);
    expect(guardChecks).toBe(0);
  });
}

test("email without a domain records no_domain", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "invalid", emailConfirmedAt: "2026-12-01T00:00:00Z" });
  await expectRefusal(deps);
  expect(calls.refusals).toEqual([{ userId: "account-a", reason: "no_domain" }]);
  expect(calls.attempts).toBe(0);
});

for (const path of ["eligibility", "disposable", "rate limit", "Turnstile", "invalid token"] as const) {
  test(`recordRefusal failure preserves ${path} response and cleanup`, async () => {
    const { deps, calls } = fixture();
    let recorded = 0;
    deps.recordRefusal = async () => { recorded++; throw new Error("Storage unavailable"); };
    if (path === "eligibility") deps.amount = async () => 0;
    if (path === "disposable") deps.disposableDomains = async () => new Set(["example.com"]);
    if (path === "rate limit") deps.attempt = async () => false;
    if (path === "Turnstile") deps.verify = async () => false;
    const result = await handleClaim(request(path === "invalid token" ? "" : "token"), deps);
    expect(result).toEqual(path === "eligibility" || path === "disposable"
      ? { status: 403, body: NOT_ELIGIBLE_BODY }
      : path === "rate limit"
        ? { status: 429, body: { error: "Too many attempts. Please try again in an hour." } }
        : { status: 400, body: { error: "Verification failed, please try again" } });
    expect(recorded).toBe(1);
    expect(calls.deletions).toEqual(path === "disposable" ? ["gateway:gateway-a", "auth:account-a"] : []);
  });
}

test("disposable refusal is recorded before the account is deleted", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  deps.deleteAuthUser = async id => {
    expect(calls.refusals).toEqual([{ userId: "account-a", reason: "disposable_domain" }]);
    calls.deletions.push(`auth:${id}`);
  };
  await expectRefusal(deps);
  expect(calls.deletions).toEqual(["gateway:gateway-a", "auth:account-a"]);
});
