import { describe, expect, it } from "bun:test";
import { handleStarterCreditStatus } from "../../supabase/functions/claim-starter-credit/status";
import { EMAIL_UNCONFIRMED_BODY, IP_CLAIMED_BODY, NOT_ELIGIBLE_BODY, type RefusalReason } from "../../supabase/functions/claim-starter-credit/handler";

const request = () => new Request("https://example.test", { headers: { Authorization: "Bearer valid" } });
const deps = (reason: RefusalReason | null) => ({
  authenticate: async (jwt: string) => jwt === "valid" ? "account-a" : null,
  claimedAt: async () => null,
  latestRefusal: async (_userId: string, since: string) => {
    expect(Date.parse(since)).toBe(Date.parse("2026-12-11T12:00:00Z"));
    return reason;
  },
  now: () => Date.parse("2026-12-12T12:00:00Z"),
});

describe("starter credit status", () => {
  it("requires the signed-in account", async () => {
    expect((await handleStarterCreditStatus(new Request("https://example.test"), deps(null))).status).toBe(401);
    expect((await handleStarterCreditStatus(request(), { ...deps(null), authenticate: async () => null })).status).toBe(401);
  });
  it("returns claim state without a refusal", async () => {
    expect(await handleStarterCreditStatus(request(), deps(null))).toEqual({ status: 200, body: { starter_credit_claimed_at: null, refused: false, refusal: null } });
  });
  it("ignores a recent network refusal after credit is claimed or granted", async () => {
    const claimedAt = "2026-12-12T11:00:00Z";
    expect(await handleStarterCreditStatus(request(), { ...deps("ip_claimed_24h"), claimedAt: async () => claimedAt })).toEqual({
      status: 200,
      body: { starter_credit_claimed_at: claimedAt, refused: false, refusal: null },
    });
  });
  it("explains only network and unconfirmed-email refusals", async () => {
    expect((await handleStarterCreditStatus(request(), deps("ip_claimed_24h"))).body.refusal).toEqual({ reason: "ip_claimed_24h", message: IP_CLAIMED_BODY.message });
    expect((await handleStarterCreditStatus(request(), deps("email_unconfirmed"))).body.refusal).toEqual({ reason: "email_unconfirmed", message: EMAIL_UNCONFIRMED_BODY.message });
  });
  it("persists a generic refusal without exposing domain or MX checks", async () => {
    for (const reason of ["disposable_domain", "blocked_domain", "blocked_mx", "no_domain"] as const) {
      expect((await handleStarterCreditStatus(request(), deps(reason))).body.refusal).toEqual({ reason: null, message: NOT_ELIGIBLE_BODY.message });
    }
  });
});
