import { expect, mock, test } from "bun:test";
import { readFileSync } from "node:fs";
mock.module("https://esm.sh/@supabase/supabase-js@2.45.0", () => ({ createClient: () => null }));
const { syncGarageModelEligibility } = await import("../../supabase/functions/_shared/syncModels");
const { deploymentId } = await import("../../supabase/functions/_shared/garageRouting");
import type { RoutingGarage } from "../../supabase/functions/_shared/garageRouting";

const garage = { id: "g", name: "city-garaget", models: ["kimi"], disabled: false, status: "online", connection_type: "endpoint", endpoint_url: "https://provider.fixture/v1", last_gateway_check_at: new Date().toISOString(), runtime_ok: true } as RoutingGarage;
function fixture(reason: string | null = null) {
  const rows = ["pool", "dedicated"].map(tier => ({ id: deploymentId(garage.name, "kimi", tier as "pool" | "dedicated"), garage: garage.name, enabled: reason === null, disabled_reason: reason }));
  const inventory = [{ garage_id: "g", model: "kimi", offered: false, installed: true, paused_at: null as string | null }];
  const tests = new Map<string, { passed: boolean; tested_at: number; supports_tools?: boolean | null }>([["g::kimi", { passed: true, tested_at: Date.now() }]]);
  const writes: object[] = [];
  const admin = { from(table: string) {
    expect(table).toBe("curated_models");
    let value: object = {}, id = "", deleting = false;
    const q = {
      update(v: object) { value = v; writes.push(v); deleting = false; return q; },
      delete() { deleting = true; return q; },
      eq(key: string, v: string) { if (key === "id") id = v; return q; },
      or() { return q; },
      then(resolve: (v: unknown) => unknown) {
        const index = rows.findIndex(r => r.id === id);
        if (deleting) { if (index >= 0) rows.splice(index, 1); }
        else if (index >= 0 && rows[index].disabled_reason !== "admin") Object.assign(rows[index], value);
        return Promise.resolve({ error: null }).then(resolve);
      },
    };
    return q;
  } };
  const sync = (g = garage) => syncGarageModelEligibility(admin as never, [g], inventory, rows, tests);
  return { rows, inventory, tests, writes, sync };
}

test("syncModels disables both tiers of an un-offered installed idle model", async () => {
  const f = fixture();
  expect((await f.sync()).size).toBe(0);
  expect(f.rows).toHaveLength(2);
  for (const r of f.rows) expect([r.enabled, r.disabled_reason]).toEqual([false, "not_offered"]);
});
test("syncModels restores re-offered models from not_offered", async () => {
  const f = fixture("not_offered"); f.inventory[0].offered = true;
  expect(await f.sync()).toEqual(new Set(["city-garaget::kimi"]));
  for (const r of f.rows) expect([r.enabled, r.disabled_reason]).toEqual([true, null]);
});
test("admin blocks survive un-offer and re-offer on both tiers", async () => {
  const f = fixture("admin"); await f.sync(); f.inventory[0].offered = true; await f.sync();
  for (const r of f.rows) expect([r.enabled, r.disabled_reason]).toEqual([false, "admin"]);
  expect(f.writes).toEqual([]);
});
test("uninstalled models are not_offered even when offered", async () => {
  const f = fixture(); f.inventory[0].offered = true; f.inventory[0].installed = false;
  expect((await f.sync()).size).toBe(0);
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "not_offered")).toBe(true);
});
test("inventory-gone rows are deleted", async () => {
  const f = fixture(); f.inventory.length = 0; await f.sync({ ...garage, models: [] });
  expect(f.rows).toEqual([]);
});
test("inventory-gone admin rows are kept", async () => {
  const f = fixture("admin"); f.inventory.length = 0; await f.sync({ ...garage, models: [] });
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "admin")).toBe(true);
  expect(f.writes).toEqual([]);
});
test("re-offering cannot override a failed latest acceptance test", async () => {
  const f = fixture("not_offered"); f.inventory[0].offered = true;
  f.tests.set("g::kimi", { passed: false, tested_at: Date.now() }); await f.sync();
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "failed_test")).toBe(true);
});
test("passing tests restore failed_test rows only while offered", async () => {
  const f = fixture("failed_test"); await f.sync();
  expect(f.rows[0].disabled_reason).toBe("not_offered");
  f.inventory[0].offered = true; await f.sync(); expect(f.rows[0].enabled).toBe(true);
});
test("model pause, garage pause and agent absence remain excluded", async () => {
  for (const state of [{ paused_at: "2026-12-05T01:00:00Z" }, { agent_state: { kind: "maintenance" } }, {}]) {
    const f = fixture(); f.inventory[0].offered = true;
    if (!Object.keys(state).length) f.inventory[0].paused_at = "2026-12-05T01:00:00Z";
    expect((await f.sync({ ...garage, ...state })).size).toBe(0);
    expect(f.rows.every(r => !r.enabled && r.disabled_reason === "paused")).toBe(true);
  }
});
test("garage admin blocks prevent automatic restoration", async () => {
  for (const state of [{ disabled: true }, { paused_by_admin: true }]) {
    const f = fixture("not_offered"); f.inventory[0].offered = true;
    expect((await f.sync({ ...garage, ...state })).size).toBe(0);
    expect(f.rows.every(r => !r.enabled && r.disabled_reason === "paused")).toBe(true);
  }
});
test("garage block maps null reason to paused and lifting it restores enabled rows", async () => {
  const f = fixture(); f.inventory[0].offered = true;
  await f.sync({ ...garage, disabled: true });
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "paused")).toBe(true);
  expect(await f.sync()).toEqual(new Set(["city-garaget::kimi"]));
  expect(f.rows.every(r => r.enabled && r.disabled_reason === null)).toBe(true);
});
test("admin rows stay admin under a garage block", async () => {
  const f = fixture("admin"); f.inventory[0].offered = true;
  await f.sync({ ...garage, paused_by_admin: true });
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "admin")).toBe(true);
  expect(f.writes).toEqual([]);
});

test("kept garage admin pause removes market eligibility and lifts cleanly", async () => {
  const f = fixture(); f.inventory[0].offered = true;
  expect((await f.sync({ ...garage, paused_by_admin: true, paused_at: "2026-12-06T00:00:00Z" })).size).toBe(0);
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "paused")).toBe(true);
  expect(await f.sync()).toEqual(new Set(["city-garaget::kimi"]));
  expect(f.rows.every(r => r.enabled && r.disabled_reason === null)).toBe(true);
});

test("gateway-health-report updates only enabled rows, never not_offered or admin rows", async () => {
  // Execute the actual report's database statement against an in-memory query implementation.
  const source = readFileSync("supabase/functions/gateway-health-report/index.ts", "utf8");
  const statement = source.match(/await admin\.from\("curated_models"\)[^;]+;/)?.[0];
  if (!statement) throw new Error("Missing catalogue health update");
  const rows = [
    { garage: "city-garaget", enabled: true, disabled_reason: null, status: "unhealthy" },
    { garage: "city-garaget", enabled: false, disabled_reason: "not_offered", status: "unhealthy" },
    { garage: "city-garaget", enabled: false, disabled_reason: "admin", status: "unhealthy" },
    { garage: "other", enabled: true, disabled_reason: null, status: "unhealthy" },
  ];
  const admin = { from() {
    let patch: object = {}; const filters: Array<[string, unknown]> = [];
    const q = { update(v: object) { patch = v; return q; }, eq(k: string, v: unknown) { filters.push([k, v]); return q; }, then(resolve: (v: unknown) => unknown) {
      for (const row of rows) if (filters.every(([k, v]) => row[k as keyof typeof row] === v)) Object.assign(row, patch);
      return Promise.resolve({ error: null }).then(resolve);
    } }; return q;
  } };
  await new Function("admin", "healthy", "g", `return (async () => { ${statement} })();`)(admin, true, garage);
  expect(rows.map(r => r.status)).toEqual(["healthy", "unhealthy", "unhealthy", "unhealthy"]);
});
// ---- Incident 2026-12-16: a provider failing every test stayed in the catalogue ----
const DAY = 24 * 60 * 60 * 1000;
test("a failed latest conclusive test disables both tiers as failed_test and unhealthy", async () => {
  // latestTests hands over the newest conclusive test only, so an older pass under 24 h cannot win.
  const f = fixture(); f.inventory[0].offered = true;
  f.tests.set("g::kimi", { passed: false, tested_at: Date.now() });
  expect((await f.sync()).size).toBe(0);
  expect(f.rows.map(r => [r.enabled, r.disabled_reason, (r as { status?: string }).status])).toEqual([[false, "failed_test", "unhealthy"], [false, "failed_test", "unhealthy"]]);
  f.tests.set("g::kimi", { passed: true, tested_at: Date.now() });
  expect(await f.sync()).toEqual(new Set(["city-garaget::kimi"]));
  expect(f.rows.map(r => [r.enabled, r.disabled_reason, (r as { status?: string }).status])).toEqual([[true, null, "healthy"], [true, null, "healthy"]]);
});
test("an enabled row whose model gets no route this run becomes not_routed, and returns with a fresh pass", async () => {
  // Only inconclusive tests for over a day: the last pass is too old to route on.
  const f = fixture(); f.inventory[0].offered = true;
  f.tests.set("g::kimi", { passed: true, tested_at: Date.now() - DAY - 60_000 });
  expect((await f.sync()).size).toBe(0);
  expect(f.rows.map(r => [r.enabled, r.disabled_reason, (r as { status?: string }).status])).toEqual([[false, "not_routed", "unhealthy"], [false, "not_routed", "unhealthy"]]);
  await f.sync();
  expect(f.rows.every(r => !r.enabled && r.disabled_reason === "not_routed")).toBe(true);
  f.tests.set("g::kimi", { passed: true, tested_at: Date.now() });
  expect(await f.sync()).toEqual(new Set(["city-garaget::kimi"]));
  expect(f.rows.every(r => r.enabled && r.disabled_reason === null)).toBe(true);
});
test("no test at all and an unreachable garage are not_routed too; admin blocks stay", async () => {
  const a = fixture(); a.inventory[0].offered = true; a.tests.clear(); await a.sync();
  expect(a.rows.every(r => !r.enabled && r.disabled_reason === "not_routed")).toBe(true);
  const b = fixture(); b.inventory[0].offered = true; await b.sync({ ...garage, runtime_ok: false });
  expect(b.rows.every(r => !r.enabled && r.disabled_reason === "not_routed")).toBe(true);
  const c = fixture("admin"); c.inventory[0].offered = true; c.tests.clear(); await c.sync();
  expect(c.rows.every(r => !r.enabled && r.disabled_reason === "admin")).toBe(true);
  expect(c.writes).toEqual([]);
});
test("a provider-private model's pool tier is not_routed while its dedicated tier stays on", async () => {
  const f = fixture(); f.inventory[0].offered = true;
  const admin = { from() { let v: Record<string, unknown> = {}, id = ""; const q = { update(x: Record<string, unknown>) { v = x; return q; }, eq(k: string, x: string) { if (k === "id") id = x; return q; }, or() { return q; }, then(res: (x: unknown) => unknown) { Object.assign(f.rows.find(r => r.id === id) ?? {}, v); return Promise.resolve({ error: null }).then(res); } }; return q; } };
  await syncGarageModelEligibility(admin as never, [garage], f.inventory, f.rows, f.tests, new Set(["g::kimi"]));
  expect(Object.fromEntries(f.rows.map(r => [r.id.split("__").pop(), r.disabled_reason]))).toEqual({ pool: "not_routed", dedicated: null });
});
test("supports_tools is filled from the latest passing test on every row, admin-blocked ones included", async () => {
  for (const reason of [null, "admin"]) {
    const f = fixture(reason); f.inventory[0].offered = true;
    f.tests.set("g::kimi", { passed: true, tested_at: Date.now(), supports_tools: true });
    const updates: Array<Record<string, unknown>> = [];
    const admin = { from() { let v: Record<string, unknown> = {}; const q = { update(x: Record<string, unknown>) { v = x; updates.push(x); return q; }, eq() { return q; }, or() { return q; }, then(res: (x: unknown) => unknown) { return Promise.resolve({ error: null }).then(res); } }; void v; return q; } };
    await syncGarageModelEligibility(admin as never, [garage], f.inventory, f.rows, f.tests);
    expect(updates.filter(u => u.supports_tools === true)).toHaveLength(2);
    // Already filled: nothing more to write.
    updates.length = 0;
    await syncGarageModelEligibility(admin as never, [garage], f.inventory, f.rows.map(r => ({ ...r, supports_tools: true })), f.tests);
    expect(updates.filter(u => "supports_tools" in u)).toEqual([]);
  }
});
test("rows left enabled without a desired route are disabled as not_routed in the same run", async () => {
  const { disableUnroutedRows } = await import("../../supabase/functions/_shared/syncModels");
  const rows = [
    { id: "city-garaget__a__pool", enabled: true, disabled_reason: null },
    { id: "city-garaget__a__dedicated", enabled: true, disabled_reason: null },
    { id: "city-garaget__b__pool", enabled: false, disabled_reason: "admin" },
    { id: "garageai-auto", enabled: true, disabled_reason: null },
    { id: "vendor-model", enabled: true, disabled_reason: null },
  ];
  const calls: Array<{ patch: object; ids: string[] }> = [];
  const admin = { from() { let patch = {}; const q = { update(v: object) { patch = v; return q; }, in(_k: string, ids: string[]) { calls.push({ patch, ids }); return q; }, eq() { return q; }, then(res: (x: unknown) => unknown) { return Promise.resolve({ error: null }).then(res); } }; return q; } };
  expect(await disableUnroutedRows(admin as never, rows, new Set(["city-garaget__a__dedicated"]))).toEqual(["city-garaget__a__pool"]);
  expect(calls).toEqual([{ patch: { enabled: false, disabled_reason: "not_routed", status: "unhealthy" }, ids: ["city-garaget__a__pool"] }]);
  calls.length = 0;
  expect(await disableUnroutedRows(admin as never, rows, new Set(["city-garaget__a__dedicated", "city-garaget__a__pool"]))).toEqual([]);
  expect(calls).toEqual([]);
});
test("latestTests reads the SQL lookup and keeps tool support; falls back to the plain query", async () => {
  const { latestTests } = await import("../../supabase/functions/_shared/garageRouting");
  const viaRpc = await latestTests({ rpc: async (name: string) => ({ error: null, data: name === "garage_latest_tests" ? [{ garage_id: "g", model: "kimi", passed: false, tested_at: "2026-12-17T00:00:00Z", supports_tools: true }] : [] }) } as never, ["g"]);
  expect(viaRpc.get("g::kimi")).toEqual({ passed: false, tested_at: Date.parse("2026-12-17T00:00:00Z"), supports_tools: true });
  const q: Record<string, unknown> = {};
  for (const m of ["select", "in", "eq", "order"]) q[m] = () => q;
  q.limit = async () => ({ data: [{ garage_id: "g", model: "kimi", passed: false, tested_at: "2026-12-17T00:00:00Z" }, { garage_id: "g", model: "kimi", passed: true, tested_at: "2026-12-16T12:00:00Z" }] });
  const viaQuery = await latestTests({ rpc: async () => ({ error: { message: "missing" }, data: null }), from: () => q } as never, ["g"]);
  expect(viaQuery.get("g::kimi")?.passed).toBe(false);
});
