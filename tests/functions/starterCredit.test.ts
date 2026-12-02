import { expect, test } from "bun:test";
import { handleClaim, NOT_ELIGIBLE_BODY, type ClaimDependencies, type ClaimedProfile } from "../../supabase/functions/claim-starter-credit/handler";
import { starterCreditService } from "../../src/models/services/starterCreditService";

const profile: ClaimedProfile = { id: "account-a", starting_credit_usd: 5, purchased_credits_usd: 12 };
const request = (token: unknown = "turnstile-token", jwt = "verified-jwt", headers: Record<string, string> = {}) => new Request("https://example.test", {
  method: "POST", headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json", ...headers }, body: JSON.stringify({ token }),
});
function fixture() {
  const calls = { claims: [] as string[], sync: [] as ClaimedProfile[], attempts: 0, verifies: 0, ipChecks: 0, ipRecords: [] as string[] };
  let claimed = false;
  const deps: ClaimDependencies = {
    secret: "test-only-secret",
    authenticate: async jwt => jwt === "verified-jwt" ? "account-a" : null,
    amount: async () => 5,
    account: async () => ({ email: "person@example.com", emailConfirmedAt: "2026-12-01T00:00:00Z" }),
    disposableDomains: async () => new Set<string>(),
    resolveMx: async () => [],
    ipAlreadyClaimed: async () => { calls.ipChecks++; return false; },
    recordIpClaim: async (_ipHash, userId) => { calls.ipRecords.push(userId); },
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

async function expectRefusal(deps: ClaimDependencies, req = request("token", "verified-jwt", { "cf-connecting-ip": "203.0.113.10" })) {
  expect(await handleClaim(req, deps)).toEqual({ status: 403, body: NOT_ELIGIBLE_BODY });
}

test("missing Turnstile secret fails closed and grants nothing", async () => {
  const { deps, calls } = fixture();
  deps.secret = undefined;
  expect((await handleClaim(request(), deps)).status).toBe(503);
  expect(calls.claims).toEqual([]);
  expect(calls.verifies).toBe(0);
});

test("failed verification never grants starter credit", async () => {
  const { deps, calls } = fixture();
  deps.verify = async () => false;
  expect((await handleClaim(request(), deps)).status).toBe(400);
  expect(calls.claims).toEqual([]);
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
});

test("successful claim returns the configured amount and syncs starting plus purchased profile", async () => {
  const { deps, calls } = fixture();
  expect(await handleClaim(request(), deps)).toEqual({ status: 200, body: { credit: 5 } });
  expect(calls.sync).toEqual([profile]);
  expect(calls.sync[0].starting_credit_usd + calls.sync[0].purchased_credits_usd).toBe(17);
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
  }
});

test("unconfirmed email is refused before attempts and Turnstile", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@example.com", emailConfirmedAt: null });
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
  expect(calls.claims).toEqual([]);
});

test("a listed disposable domain is refused without recording an attempt", async () => {
  const { deps, calls } = fixture();
  deps.disposableDomains = async () => new Set(["example.com"]);
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
});

test("a parent-domain blocklist match is refused", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@a.b.example.com", emailConfirmedAt: "2026-12-01T00:00:00Z" });
  deps.disposableDomains = async () => new Set(["b.example.com"]);
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
});

test("an explicitly blocked domain is refused", async () => {
  const { deps, calls } = fixture();
  deps.account = async () => ({ email: "person@rurasa.my.id", emailConfirmedAt: "2026-12-01T00:00:00Z" });
  await expectRefusal(deps);
  expect(calls.verifies).toBe(0);
});

test("a blocked MX suffix is refused", async () => {
  const { deps, calls } = fixture();
  deps.resolveMx = async () => ["mail.erinn.biz."];
  await expectRefusal(deps);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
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
  await expectRefusal(deps);
  expect(calls.ipChecks).toBe(1);
  expect(calls.attempts).toBe(0);
  expect(calls.verifies).toBe(0);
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
});

test("claim card is eligible only for unclaimed accounts with a positive default", () => {
  expect(starterCreditService.eligible(null, 5)).toBe(true);
  expect(starterCreditService.eligible("2026-12-01T00:00:00Z", 5)).toBe(false);
  expect(starterCreditService.eligible(undefined, 5)).toBe(false);
  expect(starterCreditService.eligible(null, 0)).toBe(false);
});
