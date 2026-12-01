import { expect, test } from "bun:test";
import { handleClaim, type ClaimDependencies, type ClaimedProfile } from "../../supabase/functions/claim-starter-credit/handler";
import { starterCreditService } from "../../src/models/services/starterCreditService";

const profile: ClaimedProfile = { id: "account-a", starting_credit_usd: 5, purchased_credits_usd: 12 };
const request = (token: unknown = "turnstile-token", jwt = "verified-jwt") => new Request("https://example.test", {
  method: "POST", headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" }, body: JSON.stringify({ token }),
});
function fixture() {
  const calls = { claims: [] as string[], sync: [] as ClaimedProfile[], attempts: 0, verifies: 0 };
  let claimed = false;
  const deps: ClaimDependencies = {
    secret: "test-only-secret",
    authenticate: async jwt => jwt === "verified-jwt" ? "account-a" : null,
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

test("claim card is eligible only for unclaimed accounts with a positive default", () => {
  expect(starterCreditService.eligible(null, 5)).toBe(true);
  expect(starterCreditService.eligible("2026-12-01T00:00:00Z", 5)).toBe(false);
  expect(starterCreditService.eligible(undefined, 5)).toBe(false);
  expect(starterCreditService.eligible(null, 0)).toBe(false);
});