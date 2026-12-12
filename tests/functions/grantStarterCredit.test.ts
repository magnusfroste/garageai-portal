import { describe, expect, it } from "bun:test";
import { handleGrant, type GrantDependencies, type GrantedProfile } from "../../supabase/functions/grant-starter-credit/handler";

const userId = "11111111-1111-4111-8111-111111111111";
const profile: GrantedProfile = { id: userId, starting_credit_usd: 5, purchased_credits_usd: 2 };
const request = () => new Request("https://example.test", { method: "POST", headers: { Authorization: "Bearer admin", "Content-Type": "application/json" }, body: JSON.stringify({ user_id: userId }) });
function fixture() {
  const calls = { amount: 0, claims: [] as string[], sync: [] as GrantedProfile[] };
  const deps: GrantDependencies = {
    authenticateAdmin: async jwt => jwt === "admin" ? "admin-id" : null,
    amount: async () => { calls.amount++; return 5; },
    claim: async id => { calls.claims.push(id); return profile; },
    sync: async p => { calls.sync.push(p); },
  };
  return { deps, calls };
}

describe("admin starter-credit grant", () => {
  it("requires a server-checked admin before reading settings or claiming", async () => {
    const { deps, calls } = fixture();
    expect((await handleGrant(request(), { ...deps, authenticateAdmin: async () => null })).status).toBe(403);
    expect(calls).toEqual({ amount: 0, claims: [], sync: [] });
  });
  it("validates the target account", async () => {
    const { deps, calls } = fixture();
    const req = new Request("https://example.test", { method: "POST", headers: { Authorization: "Bearer admin" }, body: JSON.stringify({ user_id: "not-a-uuid" }) });
    expect((await handleGrant(req, deps)).status).toBe(400);
    expect(calls.claims).toEqual([]);
  });
  it("uses the configured amount through the atomic claim and syncs the same profile", async () => {
    const { deps, calls } = fixture();
    expect(await handleGrant(request(), deps)).toEqual({ status: 200, body: { credit: 5 } });
    expect(calls.amount).toBe(1);
    expect(calls.claims).toEqual([userId]);
    expect(calls.sync).toEqual([profile]);
  });
  it("cannot grant twice", async () => {
    const { deps } = fixture();
    deps.claim = async () => null;
    expect((await handleGrant(request(), deps)).status).toBe(409);
  });
  it("does not undo a granted credit when gateway sync fails", async () => {
    const { deps, calls } = fixture();
    deps.sync = async () => { throw new Error("offline"); };
    expect((await handleGrant(request(), deps)).status).toBe(502);
    expect(calls.claims).toEqual([userId]);
  });
});
