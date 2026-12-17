import type { GarageModelRow } from "@/data/repositories/garageRepository";
import type { Garage } from "@/views/Admin/hooks/useGarages";
import { lifecyclePill } from "./agentLifecycle";
import { bridgeStatus, bridgeUpdateState, parseBridgeLatest, type BridgeLatest, type BridgeUpdateState } from "./bridgeVersionService";

export type AdminGarageStatus = "disabled" | "paused" | "offline" | "degraded" | "live";
export type AdminGarageFilter = "all" | "attention" | "live" | "paused" | "disabled" | "outdated";
export type AdminGarageTypeFilter = "all" | "garage" | "provider";

export interface AdminGaragePresentation {
  status: AdminGarageStatus;
  label: string;
  reason: string | null;
  attention: boolean;
  severity: number;
  offered: number;
  live: number;
  lastSeen: string | null;
  /** Every offered model's latest acceptance test failed (also when the endpoint itself answers). */
  failingTests?: boolean;
  bridgeVersion?: string | null;
  bridgeOutdated?: boolean;
  bridgeUpdate?: BridgeUpdateState;
}

const newest = (...values: Array<string | null | undefined>) => {
  const valid = values.filter((v): v is string => Boolean(v));
  return valid.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ?? null;
};

export type AdminGarageTest = { passed: boolean; error?: string | null; http_status?: number | null; tested_at: string };

/** Readable error from a stored test: the gateway's JSON message when there is one, else the raw text. */
export const testErrorText = (test: Pick<AdminGarageTest, "error" | "http_status">): string => {
  let text = (test.error ?? "").trim();
  try { const parsed = JSON.parse(text); const message = parsed?.error?.message ?? parsed?.message; if (typeof message === "string" && message) text = message; } catch { /* plain text or cut-off JSON */ }
  const cut = text.match(/"message"\s*:\s*"([^"]+)/);
  if (text.startsWith("{") && cut) text = cut[1];
  if (!text) text = test.http_status ? `HTTP ${test.http_status}` : "No error text recorded";
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
};

/** The newest failed test when every offered model's latest test failed (inconclusive ones included); null otherwise. */
export const allModelsFailing = (garageId: string, models: GarageModelRow[], tests?: Map<string, AdminGarageTest>): AdminGarageTest | null => {
  const offered = models.filter((model) => model.offered);
  if (!tests || !offered.length) return null;
  const latest = offered.map((model) => tests.get(`${garageId}::${model.model}`));
  if (latest.some((test) => !test || test.passed)) return null;
  return (latest as AdminGarageTest[]).sort((a, b) => Date.parse(b.tested_at) - Date.parse(a.tested_at))[0];
};

export const presentAdminGarage = (garage: Garage, models: GarageModelRow[], now = Date.now(), tests?: Map<string, AdminGarageTest>): AdminGaragePresentation => {
  const offeredRows = models.filter((model) => model.offered);
  const live = offeredRows.filter((model) => model.installed && model.status === "live").length;
  const lastSeen = garage.connection_type === "endpoint"
    ? garage.last_gateway_check_at ?? null
    : newest(garage.last_heartbeat_at, garage.last_gateway_check_at);
  const stale = !lastSeen || now - new Date(lastSeen).getTime() > 15 * 60_000;
  const failedModels = offeredRows.some((model) => model.status === "failed");

  if (garage.disabled) return { status: "disabled", label: "Disabled", reason: "Disabled by admin", attention: false, severity: 4, offered: offeredRows.length, live, lastSeen };
  if (garage.paused_at) return { status: "paused", label: "Paused", reason: garage.paused_reason || null, attention: false, severity: 3, offered: offeredRows.length, live, lastSeen };
  // Planned absence chosen by the operator (Door agent.state): a pill, never "needs attention".
  if (garage.agent_state) return { status: "paused", label: lifecyclePill(garage.agent_state), reason: garage.agent_state.reason || null, attention: false, severity: 3, offered: offeredRows.length, live, lastSeen };
  if (garage.mesh_connected === false) return { status: "offline", label: "Offline", reason: "Tunnel disconnected", attention: true, severity: 0, offered: offeredRows.length, live: 0, lastSeen };
  if (garage.runtime_ok === false) return { status: "offline", label: "Offline", reason: garage.runtime_error || "Runtime unavailable", attention: true, severity: 0, offered: offeredRows.length, live: 0, lastSeen };
  if (garage.status === "offline") return { status: "offline", label: "Offline", reason: "Garage is offline", attention: offeredRows.length > 0, severity: 0, offered: offeredRows.length, live: 0, lastSeen };
  const failing = allModelsFailing(garage.id, models, tests);
  if (failing) return { status: "degraded", label: "All models failing tests", reason: testErrorText(failing), attention: true, severity: 0, offered: offeredRows.length, live: 0, lastSeen, failingTests: true };
  if (!garage.terms_accepted_at) return { status: "degraded", label: "Degraded", reason: "Operator terms missing", attention: true, severity: 1, offered: offeredRows.length, live, lastSeen };
  if (failedModels) return { status: "degraded", label: "Degraded", reason: "An offered model failed testing", attention: true, severity: 1, offered: offeredRows.length, live, lastSeen };
  if (stale) return { status: "degraded", label: "Degraded", reason: "No signal for more than 15 min", attention: true, severity: 2, offered: offeredRows.length, live, lastSeen };
  return { status: "live", label: "Live", reason: null, attention: false, severity: 2, offered: offeredRows.length, live, lastSeen };
};

export const presentAdminBridge = (garage: Garage, latest: BridgeLatest = parseBridgeLatest(null), stable: string | null = null) => {
  const bridge = bridgeStatus(garage.agent?.version, latest, stable);
  return { bridgeVersion: bridge.version, bridgeOutdated: bridge.outdated, bridgeUpdate: bridgeUpdateState(garage.agent, stable) };
};

export const matchesAdminGarage = (garage: Garage, view: AdminGaragePresentation, search: string, status: AdminGarageFilter, type: AdminGarageTypeFilter) => {
  const query = search.trim().toLowerCase();
  const matchesSearch = !query || [garage.name, garage.display_name, garage.runtime, garage.endpoint_url].some((value) => value?.toLowerCase().includes(query));
  const matchesStatus = status === "all" || (status === "attention" ? view.attention : status === "outdated" ? view.bridgeOutdated === true : view.status === status);
  const matchesType = type === "all" || (type === "provider" ? garage.connection_type === "endpoint" : garage.connection_type !== "endpoint");
  return matchesSearch && matchesStatus && matchesType;
};

export const sortAdminGarages = <T extends { garage: Garage; view: AdminGaragePresentation }>(rows: T[]) => [...rows].sort((a, b) => {
  if (a.view.attention !== b.view.attention) return a.view.attention ? -1 : 1;
  if (a.view.status === "live" && b.view.status !== "live") return -1;
  if (b.view.status === "live" && a.view.status !== "live") return 1;
  if (a.view.severity !== b.view.severity) return a.view.severity - b.view.severity;
  const time = new Date(b.view.lastSeen ?? 0).getTime() - new Date(a.view.lastSeen ?? 0).getTime();
  return time || a.garage.name.localeCompare(b.garage.name);
});