// Shared model-catalogue sync: LiteLLM /model/info -> public.curated_models.
// Garage connectivity comes from gateway tunnel health; providers retain endpoint test/health rules.
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import { getProxyBaseUrl } from "./proxyConfig.ts";
import { tunnelStatus } from "./tunnel.ts";
import { garageModelEligibility, isGarageModelOffered, type ModelOffer } from "./garageModels.ts";
import { AUTO_CATALOG_ID, AUTO_TIER, autoCatalogRow } from "./autoRoute.ts";
import { isProbeDeployment, isProbeName } from "./probeDeployments.ts";
import { isPrivateDeployment } from './privateMachines.ts';
import { GARAGE_SELECT, modelIdentities, identityOf, gatewayHealthy, deploymentId, isModelSellable, latestTests, reconcileGarageRouting, type RoutingGarage, type LatestTest } from "./garageRouting.ts";

interface LiteLLMModelInfo {
  model_name: string;
  litellm_params?: { model?: string };
  model_info?: {
    id?: string;
    max_tokens?: number;
    max_input_tokens?: number;
    max_output_tokens?: number;
    input_cost_per_token?: number;
    output_cost_per_token?: number;
    cache_read_input_token_cost?: number | null;
    mode?: string;
    garage?: string;
    garage_tier?: string;
  };
}

export interface SyncOptions {
  checkNonGarageHealth: boolean;
  enableNewGarageModels: boolean;
  /** Acceptance results for one garage: underlying model -> passed. */
  testResults?: { garage: string; results: Map<string, boolean> };
}

export interface SyncResult {
  synced: number;
  deleted: number;
  health: Record<string, number>;
  /** Per-garage connectivity used for this sync (garages with LiteLLM deployments only). */
  garageConnectivity: Record<string, "healthy" | "unhealthy" | "unknown">;
}

type CatalogueEligibility = { id: string; garage?: string | null; enabled: boolean; disabled_reason: string | null; status?: string | null; supports_tools?: boolean | null };
type OfferInventory = ModelOffer & { garage_id: string; model: string };
type EligibilityGarage = RoutingGarage & { paused_by_admin?: boolean };

/**
 * Apply one offer/admin/test rule to live deployments and retained idle catalogue rows alike.
 * A row that gets no market route in this run is disabled ('failed_test' when the latest conclusive
 * test failed, otherwise 'not_routed'), so the catalogue never shows a model nobody can call.
 * `privateModels` = "garage_id::model" keys of provider-private models (never pooled).
 */
export async function syncGarageModelEligibility(
  admin: SupabaseClient, garages: EligibilityGarage[], inventory: OfferInventory[], rows: CatalogueEligibility[],
  tests: Map<string, LatestTest>, privateModels: Set<string> = new Set(),
): Promise<Set<string>> {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const sellable = new Set<string>();
  for (const g of garages) {
    const models = new Map(inventory.filter((r) => r.garage_id === g.id).map((r) => [r.model, r]));
    const handled = new Set<string>();
    for (const model of new Set([...(g.models || []), ...models.keys()])) {
      const offer = models.get(model);
      const test = tests.get(`${g.id}::${model}`);
      const sell = !g.paused_by_admin && isGarageModelOffered(offer) && isModelSellable(g, model, test);
      if (sell) sellable.add(`${g.name}::${model}`);
      for (const tier of ["dedicated", "pool"] as const) {
        const id = deploymentId(g.name, model, tier);
        handled.add(id);
        const current = byId.get(id);
        if (!current) continue;
        const routable = sell && !(tier === "pool" && privateModels.has(`${g.id}::${model}`));
        const next = garageModelEligibility(offer, g, current, test?.passed, routable);
        const changed = next.enabled !== current.enabled || next.disabled_reason !== current.disabled_reason;
        if (changed || (!next.enabled && current.status === "healthy")) {
          // A disabled row is never shown as healthy; a restored row is routable, so it is healthy.
          await admin.from("curated_models").update({ ...next, status: next.enabled ? "healthy" : "unhealthy" }).eq("id", id).or("disabled_reason.is.null,disabled_reason.neq.admin");
        }
        // Tool support comes from the latest passing acceptance test, for every row.
        if (test?.supports_tools != null && current.supports_tools !== test.supports_tools) {
          await admin.from("curated_models").update({ supports_tools: test.supports_tools }).eq("id", id);
        }
      }
    }
    // Gone from both inventory and LiteLLM: remove orphans, except retained admin blocks.
    for (const row of rows.filter((r) => r.garage === g.name && !handled.has(r.id) && /__(dedicated|pool)$/.test(r.id))) {
      if (row.disabled_reason === "admin") continue;
      await admin.from("curated_models").delete().eq("id", row.id);
    }
  }
  return sellable;
}

/**
 * Safety net after routing: an enabled garage tier row without a desired market route in this run
 * is disabled as 'not_routed' in the same run (restored by the eligibility rule once it is routable).
 */
export async function disableUnroutedRows(admin: SupabaseClient, rows: Array<{ id: string; enabled: boolean; disabled_reason: string | null }>, routes: { has(id: string): boolean }): Promise<string[]> {
  const ids = rows.filter((r) => r.enabled && !r.disabled_reason && r.id !== AUTO_CATALOG_ID && /__(dedicated|pool)$/.test(r.id) && !routes.has(r.id)).map((r) => r.id);
  if (ids.length) await admin.from("curated_models").update({ enabled: false, disabled_reason: "not_routed", status: "unhealthy" }).in("id", ids).eq("enabled", true);
  return ids;
}

async function checkModelHealth(base: string, modelName: string, authHeaders: Record<string, string>, timeoutMs = 8000): Promise<string> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const res = await fetch(`${base}/health?model=${encodeURIComponent(modelName)}`, { headers: authHeaders, signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) {
      await res.text();
      console.warn(`Health check for ${modelName} returned ${res.status}`);
      return "unknown";
    }
    const data = await res.json();
    if ((data.unhealthy_endpoints || []).length > 0) return "unhealthy";
    if ((data.healthy_endpoints || []).length > 0) return "healthy";
    return "unknown";
  } catch {
    console.warn(`Health check timeout/error for ${modelName}`);
    return "unknown";
  }
}

export async function syncModels(admin: SupabaseClient, opts: SyncOptions): Promise<SyncResult> {
  const MASTER_KEY = Deno.env.get("LITELLM_MASTER_KEY");
  if (!MASTER_KEY) throw new Error("LITELLM_MASTER_KEY not configured");
  const authHeaders = { Authorization: `Bearer ${MASTER_KEY}` };
  const base = await getProxyBaseUrl(admin);

  const modelsRes = await fetch(`${base}/model/info`, { headers: authHeaders });
  if (!modelsRes.ok) throw new Error(`LiteLLM /model/info failed with status ${modelsRes.status}`);
  const data = await modelsRes.json();
  // Probe deployments (acceptance tests) never become catalogue rows.
  const rawModels: LiteLLMModelInfo[] = ((data.data || []) as LiteLLMModelInfo[]).filter((m) => !isProbeDeployment(m) && !isPrivateDeployment(m));
  const now = new Date().toISOString();

  const { data: existing } = await admin
    .from("curated_models")
    .select("id, garage, model_name, enabled, disabled_reason, huggingface_url, is_default, status");
  type Row = { id: string; model_name: string | null; enabled: boolean; disabled_reason: string | null; huggingface_url: string | null; is_default: boolean; status: string };
  const byId = new Map<string, Row>();
  const byName = new Map<string, Row>();
  for (const row of (existing || []) as Row[]) {
    byId.set(row.id, row);
    const key = row.model_name || row.id;
    const prev = byName.get(key);
    if (!prev || (!prev.enabled && row.enabled) || (!prev.is_default && row.is_default)) byName.set(key, row);
  }

  const garageNames = new Set<string>();
  for (const m of rawModels) {
    const g = m.model_info?.garage;
    if (typeof g === "string" && g) garageNames.add(g);
  }
  const heartbeatStatus = new Map<string, "healthy" | "unhealthy">();
  const gatewayGarages = new Set<string>();
  if (garageNames.size > 0) {
    const { data: gRows } = await admin.from("garages").select("name, last_heartbeat_at, connection_type, last_gateway_check_at, runtime_ok, mesh_connected, transport").in("name", Array.from(garageNames));
    for (const g of (gRows || []) as Array<{ name: string; last_heartbeat_at: string | null; connection_type: string | null; last_gateway_check_at: string | null; runtime_ok: boolean | null; mesh_connected: boolean | null; transport: string | null }>) {
      // Endpoints must stay on their existing gateway-health / recent-test path, even with old transport metadata.
      if (g.connection_type === "endpoint") {
        if (g.last_gateway_check_at) { gatewayGarages.add(g.name); heartbeatStatus.set(g.name, gatewayHealthy(g) ? "healthy" : "unhealthy"); }
        else heartbeatStatus.set(g.name, "healthy");
        continue;
      }
      const st = tunnelStatus(g);
      if (st !== "unknown") { if (g.last_gateway_check_at) gatewayGarages.add(g.name); heartbeatStatus.set(g.name, st); }
    }
  }
  const garageStatus = (g: string) => heartbeatStatus.get(g) ?? "unknown";

  const { data: disabledRows } = await admin.from("garages").select("name").eq("disabled", true);
  const disabledGarages = new Set(((disabledRows || []) as Array<{ name: string }>).map((g) => g.name));

  // Test results are keyed by runtime id; routes carry the canonical name.
  let testCanon: Map<string, string> | null = null;
  if (opts.testResults) {
    const { data: tg } = await admin.from("garages").select("id").eq("name", opts.testResults.garage).maybeSingle();
    if (tg) {
      const idents = await modelIdentities(admin, [(tg as { id: string }).id]);
      testCanon = new Map();
      for (const runtime of opts.testResults.results.keys()) testCanon.set(identityOf(idents, (tg as { id: string }).id, runtime).canonical, runtime);
    }
  }
  const rows = rawModels.filter((m) => m.model_info?.garage_tier !== AUTO_TIER).map((m) => {
    const info = m.model_info || {};
    const litellmModel = m.litellm_params?.model || m.model_name;
    const garage = typeof info.garage === "string" && info.garage ? info.garage : null;
    const garage_tier = garage && typeof info.garage_tier === "string" ? info.garage_tier : null;
    let provider: string;
    if (garage) provider = garage;
    else {
      const raw = litellmModel.includes("/") ? litellmModel.split("/")[0] : "unknown";
      provider = raw.charAt(0).toUpperCase() + raw.slice(1);
    }
    const id = info.id || m.model_name;
    const prev = byId.get(id) || byName.get(m.model_name);
    let enabled = prev ? prev.enabled : (opts.enableNewGarageModels && !!garage);
    // disabled_reason separates an admin's choice ('admin') from an automatic test-disable ('failed_test').
    let disabled_reason: string | null = prev ? prev.disabled_reason ?? null : null;
    if (garage && opts.testResults && opts.testResults.garage === garage) {
      const prefix = `garage/${garage}/`;
      const underlying = garage_tier === "dedicated" && m.model_name.startsWith(prefix)
        ? m.model_name.slice(prefix.length) : m.model_name;
      const passed = opts.testResults.results.get(underlying) ?? opts.testResults.results.get(testCanon?.get(underlying) ?? "");
      if (passed === false && disabled_reason !== "admin") { enabled = false; disabled_reason = "failed_test"; }
      else if (passed === true) {
        const own = byId.get(id);
        if (!own || own.disabled_reason === "failed_test" || (!own.enabled && own.disabled_reason == null)) {
          enabled = true; disabled_reason = null;
        } else if (own.disabled_reason === "admin") { enabled = false; }
      }
    }
    if (garage && disabledGarages.has(garage)) enabled = false;
    return {
      id,
      model_name: m.model_name,
      provider,
      garage,
      garage_tier,
      max_input_tokens: info.max_input_tokens || info.max_tokens || null,
      max_output_tokens: info.max_output_tokens || null,
      input_cost_per_million: info.input_cost_per_token != null ? Math.round(info.input_cost_per_token * 1_000_000 * 1000) / 1000 : null,
      output_cost_per_million: info.output_cost_per_token != null ? Math.round(info.output_cost_per_token * 1_000_000 * 1000) / 1000 : null,
      cache_read_cost_per_million: info.cache_read_input_token_cost != null ? Math.round(info.cache_read_input_token_cost * 1e6 * 1e6) / 1e6 : null,
      mode: info.mode || null,
      status: garage ? garageStatus(garage) : (prev?.status ?? "unknown"),
      enabled,
      disabled_reason: enabled ? null : disabled_reason,
      is_default: prev?.is_default ?? false,
      huggingface_url: prev?.huggingface_url ?? null,
      last_synced_at: now,
      updated_at: now,
    };
  });

  if (opts.checkNonGarageHealth) {
    const nonGarage = rows.filter((r) => !r.garage);
    const checks = await Promise.all(nonGarage.map(async (r) => ({ id: r.id, status: await checkModelHealth(base, r.model_name, authHeaders) })));
    const map = new Map(checks.map((c) => [c.id, c.status]));
    for (const r of rows) { const status = map.get(r.id); if (!r.garage && status) r.status = status; }
  }

  for (const [garage, status] of heartbeatStatus) {
    if (status !== "unhealthy" || disabledGarages.has(garage) || gatewayGarages.has(garage)) continue;
    const { error } = await admin.from("garages").update({ status: "offline" }).eq("name", garage);
    if (error) console.warn(`Failed to mark stale garage ${garage} offline:`, error.message);
  }

  const probeRows = ((existing || []) as Row[]).filter((r) => isProbeName(r.id) || isProbeName(r.model_name)).map((r) => r.id);
  if (probeRows.length) await admin.from("curated_models").delete().in("id", probeRows);
  const { error: upsertError } = await admin.from("curated_models").upsert(rows, { onConflict: "id" });
  if (upsertError) throw new Error(`Failed to save models: ${upsertError.message}`);

  const liveIds = new Set(rows.map((r) => r.id));
  const staleIds = ((existing || []) as Row[]).map((r) => r.id).filter((id) => !liveIds.has(id) && id !== AUTO_CATALOG_ID && !/__(dedicated|pool)$/.test(id));
  let deleted = 0;
  if (staleIds.length > 0) {
    const { error, count } = await admin.from("curated_models").delete({ count: "exact" }).in("id", staleIds);
    if (error) console.error("Delete error:", error.message);
    else deleted = count ?? staleIds.length;
  }

  const { data: routingRows } = await admin.from("garages").select(`${GARAGE_SELECT}, paused_by_admin`);
  const routingGarages = (routingRows || []) as EligibilityGarage[];
  const tests = await latestTests(admin, routingGarages.map((g) => g.id));
  const { data: inventory, error: inventoryError } = await admin.from("garage_models").select("garage_id, model, offered, installed, paused_at");
  if (inventoryError) throw new Error(`Failed to load model offers: ${inventoryError.message}`);
  // Absence from LiteLLM is technical health, never evidence of an operator offer.
  {
    const nameById = new Map(routingGarages.map((g) => [g.id, g.name]));
    const inventoryIds = new Set<string>();
    for (const r of (inventory || []) as OfferInventory[]) {
      const garageName = nameById.get(r.garage_id);
      if (garageName) for (const tier of ["dedicated", "pool"] as const) inventoryIds.add(deploymentId(garageName, r.model, tier));
    }
    const orphans = ((existing || []) as Row[]).filter((r) => !liveIds.has(r.id) && r.id !== AUTO_CATALOG_ID && /__(dedicated|pool)$/.test(r.id));
    const gone = orphans.filter((r) => !inventoryIds.has(r.id) && r.disabled_reason !== "admin").map((r) => r.id);
    const idle = orphans.filter((r) => inventoryIds.has(r.id)).map((r) => r.id);
    if (gone.length) {
      const { count } = await admin.from("curated_models").delete({ count: "exact" }).in("id", gone);
      deleted += count ?? 0;
    }
    if (idle.length) await admin.from("curated_models").update({ status: "unhealthy" }).in("id", idle);
  }
  const { data: eligibilityRows } = await admin.from("curated_models").select("id, garage, enabled, disabled_reason, status, supports_tools");
  const identities = await modelIdentities(admin, routingGarages.map((g) => g.id));
  const privateModels = new Set([...identities].filter(([, v]) => v.private).map(([k]) => k));
  const sellable = await syncGarageModelEligibility(admin, routingGarages, (inventory || []) as OfferInventory[], (eligibilityRows || []) as CatalogueEligibility[], tests, privateModels);
  const { data: tierRows } = await admin.from("curated_models").select("id, enabled, disabled_reason");
  const enabledTiers = new Set(((tierRows || []) as Array<{ id: string; enabled: boolean; disabled_reason: string | null }>)
    .filter((r) => r.enabled && !r.disabled_reason).map((r) => r.id));
  // First-time garage rows are desired by default once their acceptance test passes.
  for (const g of routingGarages) for (const model of g.models || []) for (const tier of ["dedicated", "pool"] as const) {
    const id = deploymentId(g.name, model, tier);
    if (!((tierRows || []) as Array<{ id: string }>).some((r) => r.id === id) && sellable.has(`${g.name}::${model}`)) enabledTiers.add(id);
  }
  const { routes, auto } = await reconcileGarageRouting(admin, routingGarages, sellable, enabledTiers, identities);
  await disableUnroutedRows(admin, (tierRows || []) as Array<{ id: string; enabled: boolean; disabled_reason: string | null }>, routes);
  // The auto catalogue row follows what is actually routed; is_default and the HF link stay as the admin set them.
  {
    const { error } = await admin.from("curated_models").upsert(autoCatalogRow(auto.settings, auto.plan, auto.anyEntryHealthy, now), { onConflict: "id" });
    if (error) console.warn("[auto] catalogue row failed:", error.message);
  }
  // Keep curated names in step with the (canonical) routes right away, e.g. after an alias change.
  for (const r of rows) {
    const route = routes.get(r.id);
    if (route && route !== r.model_name) await admin.from("curated_models").update({ model_name: route }).eq("id", r.id);
  }

  const health = rows.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc; }, {} as Record<string, number>);
  const garageConnectivity: SyncResult["garageConnectivity"] = {};
  for (const g of garageNames) garageConnectivity[g] = garageStatus(g);
  return { synced: rows.length, deleted, health, garageConnectivity };
}
