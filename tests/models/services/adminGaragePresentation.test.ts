import { describe, expect, test } from "bun:test";
import type { GarageModelRow } from "@/data/repositories/garageRepository";
import type { Garage } from "@/views/Admin/hooks/useGarages";
import {
  matchesAdminGarage,
  presentAdminGarage,
  sortAdminGarages,
} from "@/models/services/adminGaragePresentation";

const NOW = Date.parse("2026-10-07T23:00:00Z");

const garage = (overrides: Partial<Garage> = {}): Garage => ({
  id: "garage-1",
  name: "mesh-one",
  display_name: "Mesh One",
  operator_id: null,
  api_host: null,
  runtime: "ollama",
  port: 11434,
  models: [],
  status: "online",
  disabled: false,
  last_registered_at: "2026-10-07T20:00:00Z",
  last_heartbeat_at: "2026-10-07T22:58:00Z",
  last_gateway_check_at: "2026-10-07T22:57:00Z",
  created_at: "2026-10-01T00:00:00Z",
  connection_type: "mesh",
  mesh_connected: true,
  runtime_ok: true,
  paused_at: null,
  terms_accepted_at: "2026-10-01T00:00:00Z",
  ...overrides,
});

const model = (overrides: Partial<GarageModelRow> = {}): GarageModelRow => ({
  garage_id: "garage-1",
  model: "runtime-model",
  canonical_model: "creator/model",
  canonical_source: "auto",
  private: false,
  installed: true,
  offered: true,
  status: "live",
  updated_at: "2026-10-07T22:58:00Z",
  ...overrides,
});

describe("all models failing tests", () => {
  const failed = (m: string, at: string, error: string | null, extra = {}) => [`garage-1::${m}`, { passed: false, error, http_status: 503, tested_at: at, ...extra }] as const;
  const provider = garage({ connection_type: "endpoint", runtime_ok: true, mesh_connected: null });
  test("shows a failing badge with the latest error, also for a provider whose endpoint answers", () => {
    const tests = new Map([failed("a", "2026-10-07T21:00:00Z", "older"), failed("b", "2026-10-07T22:00:00Z", '{"error":{"message":"Incorrect API key (401)"}}', { inconclusive: true })]);
    const view = presentAdminGarage(provider, [model({ model: "a" }), model({ model: "b" })], NOW, tests);
    expect([view.label, view.reason, view.failingTests, view.attention, view.live]).toEqual(["All models failing tests", "Incorrect API key (401)", true, true, 0]);
  });
  test("one passing or untested offered model, or no offered model, shows no failing badge", () => {
    const tests = new Map<string, { passed: boolean; error: string | null; tested_at: string }>([failed("a", "2026-10-07T22:00:00Z", "x"), ["garage-1::b", { passed: true, error: null, tested_at: "2026-10-07T22:00:00Z" }]]);
    expect(presentAdminGarage(provider, [model({ model: "a" }), model({ model: "b" })], NOW, tests).failingTests).toBeUndefined();
    expect(presentAdminGarage(provider, [model({ model: "a" }), model({ model: "c" })], NOW, tests).failingTests).toBeUndefined();
    expect(presentAdminGarage(provider, [model({ model: "a", offered: false })], NOW, tests).failingTests).toBeUndefined();
    expect(presentAdminGarage(provider, [model({ model: "a" })], NOW).failingTests).toBeUndefined();
  });
  test("offline and paused states keep their own label", () => {
    const tests = new Map([failed("a", "2026-10-07T22:00:00Z", "x")]);
    expect(presentAdminGarage(garage({ runtime_ok: false }), [model({ model: "a" })], NOW, tests).label).toBe("Offline");
    expect(presentAdminGarage(garage({ paused_at: "2026-10-07T21:00:00Z" }), [model({ model: "a" })], NOW, tests).label).toBe("Paused");
  });
  test("cut-off gateway JSON still yields its message", () => {
    const tests = new Map([failed("a", "2026-10-07T22:00:00Z", '{"error":{"message":"probe/x is temporarily unavailable","type":"internal_server_error","param":null,"co')]);
    expect(presentAdminGarage(provider, [model({ model: "a" })], NOW, tests).reason).toBe("probe/x is temporarily unavailable");
  });
});

describe("presentAdminGarage", () => {
  test("applies Disabled → Paused → Offline → Degraded → Live precedence", () => {
    expect(presentAdminGarage(garage({ disabled: true, paused_at: "2026-10-07T21:00:00Z", runtime_ok: false }), [], NOW).status).toBe("disabled");
    expect(presentAdminGarage(garage({ paused_at: "2026-10-07T21:00:00Z", runtime_ok: false }), [], NOW).status).toBe("paused");
    expect(presentAdminGarage(garage({ runtime_ok: false, terms_accepted_at: null }), [], NOW).status).toBe("offline");
    expect(presentAdminGarage(garage({ terms_accepted_at: null }), [], NOW).status).toBe("degraded");
    expect(presentAdminGarage(garage(), [model()], NOW).status).toBe("live");
  });

  test("marks failed connectivity, tests, missing terms, and stale signals for attention", () => {
    expect(presentAdminGarage(garage({ mesh_connected: false }), [], NOW).attention).toBe(true);
    expect(presentAdminGarage(garage({ runtime_ok: false, runtime_error: "runtime 401" }), [], NOW).reason).toBe("runtime 401");
    expect(presentAdminGarage(garage(), [model({ status: "failed" })], NOW).attention).toBe(true);
    expect(presentAdminGarage(garage({ terms_accepted_at: null }), [], NOW).attention).toBe(true);
    expect(presentAdminGarage(garage({ last_heartbeat_at: "2026-10-07T22:30:00Z", last_gateway_check_at: null }), [], NOW).attention).toBe(true);
  });

  test("counts every offered model but only installed live models as live", () => {
    const view = presentAdminGarage(garage(), [model(), model({ model: "missing", installed: false })], NOW);
    expect({ offered: view.offered, live: view.live }).toEqual({ offered: 2, live: 1 });
  });

  test("uses gateway checks for providers and newest gateway/heartbeat signal for mesh", () => {
    expect(presentAdminGarage(garage(), [], NOW).lastSeen).toBe("2026-10-07T22:58:00Z");
    expect(presentAdminGarage(garage({ connection_type: "endpoint", last_heartbeat_at: "2026-10-07T22:59:00Z" }), [], NOW).lastSeen).toBe("2026-10-07T22:57:00Z");
  });
});

test("filters search, attention, and garage/provider type independently", () => {
  const mesh = garage();
  const view = presentAdminGarage(mesh, [model({ status: "failed" })], NOW);
  expect(matchesAdminGarage(mesh, view, "mesh one", "attention", "garage")).toBe(true);
  expect(matchesAdminGarage(mesh, view, "mesh one", "attention", "provider")).toBe(false);
});

test("sorts attention first, then live, with stable name fallback", () => {
  const attention = garage({ id: "a", name: "attention", runtime_ok: false });
  const liveA = garage({ id: "b", name: "alpha" });
  const liveB = garage({ id: "c", name: "beta" });
  const rows = [liveB, liveA, attention].map((item) => ({ garage: item, view: presentAdminGarage(item, [model()], NOW) }));
  expect(sortAdminGarages(rows).map((row) => row.garage.name)).toEqual(["attention", "alpha", "beta"]);
});