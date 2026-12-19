import { supabase } from "@/integrations/supabase/client";
import { FunctionRegion } from "@supabase/supabase-js";
import type { GarageCredentials } from "@/models/services/garageCommand";

export interface GarageRow {
  visibility?: 'market' | 'private';
  smart?: boolean;
  smart_disk_gb?: number;
  agent?: import("@/models/services/agentReport").AgentReport | null;
  agent_at?: string | null;
  machine_id?: string | null;
  machine_hostname?: string | null;
  last_machine_id?: string | null;
  transport?: "endpoint" | "tunnel" | string | null;
  tunnel_ip?: string | null;
  first_models_at?: string | null;
  offer_page_seen_at?: string | null;
  id: string;
  name: string;
  operator_id: string | null;
  api_host: string | null;
  runtime: string | null;
  port: number | null;
  models: string[];
  status: string;
  disabled: boolean;
  last_registered_at: string | null;
  last_heartbeat_at: string | null;
  created_at: string;
  pool_input_cost_per_million?: number;
  pool_output_cost_per_million?: number;
  dedicated_input_cost_per_million?: number;
  dedicated_output_cost_per_million?: number;
  pool_cache_read_cost_per_million?: number | null;
  dedicated_cache_read_cost_per_million?: number | null;
  connection_type?: string | null;
  last_gateway_check_at?: string | null;
  mesh_connected?: boolean | null;
  runtime_ok?: boolean | null;
  runtime_error?: string | null;
  paused_at?: string | null;
  paused_reason?: string | null;
  agent_state?: { kind: "maintenance" | "starting" | "away"; reason: string | null; since: string | null; until: string | null } | null;
  paused_by_admin?: boolean;
  canary?: boolean;
  terms_accepted_at?: string | null;
  terms_version?: string | null;
  location_display?: "country" | "region" | "hidden";
}

export type GarageModelStatus = "untested" | "testing" | "live" | "failed" | "paused";
export interface GarageModelRow {
  context_length?: number | null;
  quantization?: string | null;
  pool_input_cost_per_million?: number | null;
  pool_output_cost_per_million?: number | null;
  dedicated_input_cost_per_million?: number | null;
  dedicated_output_cost_per_million?: number | null;
  garage_id: string;
  model: string;
  installed: boolean;
  offered: boolean;
  status: GarageModelStatus;
  paused_at?: string | null;
  updated_at: string;
  /** Catalogue name / pool route. `model` is the runtime id sent upstream. */
  canonical_model: string;
  canonical_source: "auto" | "admin";
  private: boolean;
  /** Per-model cache-read override ($/M); null = garage price or default. */
  pool_cache_read_cost_per_million?: number | null;
  dedicated_cache_read_cost_per_million?: number | null;
}

export interface DemandModel { model: string; min_gb: number; note?: string; ids?: { ollama?: string; lmstudio?: string; hf?: string; [runtime: string]: string | undefined } }

export interface GarageTestRow {
  id: string;
  garage_id: string;
  model: string;
  passed: boolean;
  http_status: number | null;
  error: string | null;
  ttft_ms: number | null;
  tokens_per_second: number | null;
  instruction_followed: boolean | null;
  supports_tools: boolean | null;
  tools_error: string | null;
  tested_at: string;
}

export interface GarageStatusResult {
  garage: GarageRow;
  mesh: { connected: boolean | null; peer_found: boolean };
  latest_tests: GarageTestRow[];
}

const PROMPT_FUNCTIONS = new Set(["retest-garage"]);

const invoke = async <T>(fn: string, body: unknown): Promise<T> => {
  const { data, error } = await supabase.functions.invoke(fn, { body, ...(PROMPT_FUNCTIONS.has(fn) ? { region: FunctionRegion.EuCentral1 } : {}) });
  if (data?.error) throw new Error(data.error);
  if (error) {
    // Try to surface the function's JSON error message
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === "function") {
      try {
        const j = await ctx.json();
        if (j?.error) throw new Error(j.error);
      } catch (e) {
        if (e instanceof Error && e.message) throw e;
      }
    }
    throw new Error(error.message || "Request failed");
  }
  return data as T;
};

export interface ProviderPrices {
  dedicated_input_cost_per_million?: number; dedicated_output_cost_per_million?: number;
  pool_input_cost_per_million?: number; pool_output_cost_per_million?: number;
  pool_cache_read_cost_per_million?: number | null; dedicated_cache_read_cost_per_million?: number | null;
}
export interface ModelCacheReadPrices { model: string; pool_cache_read_cost_per_million: number | null; dedicated_cache_read_cost_per_million: number | null }
export interface ProviderResult {
  garage: { name: string; display_name: string; endpoint_url: string };
  acceptance: Array<{ model: string; passed: boolean; error?: string | null }>;
}
export interface ProviderEndpointResult {
  ok: boolean;
  endpoint_url: string;
  available_models: string[];
  missing_models: string[];
  acceptance: Array<{ model: string; passed: boolean; error?: string | null }>;
  catalog_synced: boolean;
}

export const garageRepository = {
  setPrices: (name: string, prices: ProviderPrices, model_prices?: ModelCacheReadPrices[]) => invoke<{ ok: boolean; routing_synced: boolean }>("set-garage-prices", { name, prices, model_prices }),
  listProviderModels: (endpoint_url: string, api_key: string) =>
    invoke<{ endpoint_url: string; models: string[] }>("create-provider", { list_only: true, endpoint_url, api_key }),

  createProvider: (body: { terms_accepted: boolean; name: string; display_name: string; endpoint_url: string; api_key?: string; models: string[]; prices: ProviderPrices; declared_country?: string }) =>
    invoke<ProviderResult>("create-provider", body),

  updateProviderKey: (name: string, api_key: string) =>
    invoke<{ ok: boolean }>("create-provider", { update_key: true, name, api_key }),

  updateProviderEndpoint: (name: string, endpoint_url: string, api_key?: string) =>
    invoke<ProviderEndpointResult>("create-provider", { update_endpoint: true, name, endpoint_url, api_key }),

  /** RLS returns only the caller's garages (admins see all). */
  async listOwn(userId: string): Promise<GarageRow[]> {
    const { data, error } = await supabase
      .from("garages")
      .select("id, name, operator_id, api_host, runtime, port, models, status, disabled, last_registered_at, last_heartbeat_at, created_at, pool_input_cost_per_million, pool_output_cost_per_million, dedicated_input_cost_per_million, dedicated_output_cost_per_million, pool_cache_read_cost_per_million, dedicated_cache_read_cost_per_million, connection_type, last_gateway_check_at, mesh_connected, runtime_ok, runtime_error, paused_at, paused_reason, paused_by_admin, canary, location_display, terms_accepted_at, terms_version, agent, agent_at, machine_id, machine_hostname, last_machine_id, transport, tunnel_ip, smart, smart_disk_gb, agent_state, visibility")
      .eq("operator_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as GarageRow[];
  },

  async latestTests(garageIds: string[]): Promise<Map<string, GarageTestRow>> {
    const latest = new Map<string, GarageTestRow>();
    if (garageIds.length === 0) return latest;
    const { data, error } = await supabase
      .from("garage_model_tests")
      .select("*")
      .in("garage_id", garageIds)
      .order("tested_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    for (const t of (data ?? []) as GarageTestRow[]) {
      const key = `${t.garage_id}::${t.model}`;
      if (!latest.has(key)) latest.set(key, t);
    }
    return latest;
  },

  create: (body: { name: string; terms_accepted?: boolean }) =>
    invoke<GarageCredentials>("create-garage", body),

  acceptTerms: (name: string) => invoke<{ ok: boolean }>("set-garage-terms", { name, terms_accepted: true }),
  status: (name: string) => invoke<GarageStatusResult>("garage-status", { name }),

  retest: (name: string) =>
    invoke<{ status: string; acceptance: Array<{ model: string; passed: boolean }> }>("retest-garage", { name }),

  /** Permanent: admins or the owning operator. Ledger rows are kept. */
  remove: (garage_id: string) =>
    invoke<{ ok: boolean; litellm_removed: number; rows_deleted: Record<string, number> }>("delete-garage", { garage_id }),

  setDisabled: (name: string, disabled: boolean) =>
    invoke<{ ok: boolean; status: string }>("set-garage-disabled", { name, disabled }),

  async listModels(garageIds: string[]): Promise<GarageModelRow[]> {
    if (garageIds.length === 0) return [];
    const { data, error } = await supabase.from("garage_models").select("*").in("garage_id", garageIds).order("model");
    if (error) throw error;
    return (data ?? []) as GarageModelRow[];
  },

  setOffered: (name: string, model: string, offered: boolean) =>
    invoke<{ ok: boolean; acceptance: Array<{ model: string; passed: boolean }> }>("set-model-offered", { name, model, offered }),

  /** Admin only, endpoint providers only: empty canonical reverts to the automatic name. */
  setAlias: (name: string, model: string, canonical: string, isPrivate: boolean) =>
    invoke<{ ok: boolean; canonical_model: string }>("set-model-alias", { name, model, canonical, private: isPrivate }),

  async setCanary(garageId: string, canary: boolean) {
    const { error } = await supabase.rpc("set_garage_canary", { _garage_id: garageId, _canary: canary });
    if (error) throw error;
  },
  setPaused: (name: string, paused: boolean, opts: { reason?: string; admin_block?: boolean } = {}) =>
    invoke<{ ok: boolean; paused: boolean; routing_synced: boolean }>("set-garage-paused", { name, paused, ...opts }),
  setVisibility: (garage_id: string, visibility: 'market' | 'private') =>
    invoke<{ ok: boolean; visibility: 'market' | 'private' }>('set-machine-visibility', { garage_id, visibility }),

  async setLocationDisplay(garageId: string, mode: "country" | "region" | "hidden") {
    const { error } = await supabase.rpc("set_garage_location_display", { _garage_id: garageId, _mode: mode });
    if (error) throw error;
  },

  /** Admin only (RLS): declared country for providers, or a support override for any garage. */
  async setCountry(garageId: string, patch: { declared_country?: string | null; country_override?: string | null }) {
    const { error } = await supabase.from("garages").update(patch).eq("id", garageId);
    if (error) throw error;
  },

  async countryChangedRecently(garageIds: string[]): Promise<Set<string>> {
    const out = new Set<string>();
    if (!garageIds.length) return out;
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    const { data, error } = await supabase.from("garage_country_history").select("garage_id, seen_at").in("garage_id", garageIds).order("seen_at", { ascending: true });
    if (error) throw error;
    const seen = new Map<string, number>();
    for (const r of data ?? []) {
      const n = (seen.get(r.garage_id) ?? 0) + 1; seen.set(r.garage_id, n);
      // The first row is the initial measurement; later rows in the last 7 days are changes.
      if (n > 1 && r.seen_at >= since) out.add(r.garage_id);
    }
    return out;
  },

  async demandModels(): Promise<DemandModel[]> {
    const { data, error } = await supabase.from("admin_settings").select("value").eq("key", "demand_models").maybeSingle();
    if (error) throw error;
    return Array.isArray(data?.value) ? (data.value as unknown as DemandModel[]) : [];
  },

  async operatorEmails(ids: string[]): Promise<Map<string, string>> {
    const map = new Map<string, string>();
    if (ids.length === 0) return map;
    const { data, error } = await supabase.from("profiles").select("id, email").in("id", ids);
    if (error) throw error;
    for (const p of data ?? []) map.set(p.id, p.email);
    return map;
  },
};
