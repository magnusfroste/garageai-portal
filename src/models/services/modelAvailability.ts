import type { GarageModelRow } from "@/data/repositories/garageRepository";
import type { CuratedModel } from "@/models/types/curatedModel.types";

export type AvailabilityGarage = { name: string; disabled?: boolean; paused_by_admin?: boolean; paused_at?: string | null; agent_state?: unknown; runtime_ok?: boolean | null; mesh_connected?: boolean | null; status?: string };
export type AvailabilityRow = Pick<CuratedModel, "id" | "garage" | "disabled_reason" | "status">;
export type ModelAvailability = "For sale and answering" | "Testing" | "Not answering" | "Not for sale" | "Garage paused" | "Blocked by admin";

/** Presentation only: never writes or decides routing eligibility. Admin blocks win across both tiers. */
export function modelAvailability(garage: AvailabilityGarage | undefined, model: Pick<GarageModelRow, "offered" | "installed" | "status" | "paused_at"> | undefined, tiers: AvailabilityRow[] = []): ModelAvailability {
  if (garage?.disabled || garage?.paused_by_admin || tiers.some(t => t.disabled_reason === "admin")) return "Blocked by admin";
  if (garage?.paused_at || garage?.agent_state) return "Garage paused";
  if (model && (!model.offered || !model.installed || model.paused_at)) return "Not for sale";
  if (tiers.some(t => t.disabled_reason === "not_offered")) return "Not for sale";
  if (tiers.some(t => t.disabled_reason === "paused")) return "Garage paused";
  if (model?.status === "testing") return "Testing";
  if (model?.status === "failed" || tiers.some(t => t.disabled_reason === "failed_test" || t.disabled_reason === "not_routed")) return "Not answering";
  if (garage?.runtime_ok === false || garage?.mesh_connected === false || garage?.status === "offline" || tiers.some(t => t.status === "unhealthy")) return "Not answering";
  if (model?.status === "live" || (!model && tiers.some(t => t.status === "healthy"))) return "For sale and answering";
  return "Testing";
}

export function modelTierIds(garageName: string, runtime: string): string[] {
  const base = `${garageName}__${runtime.replace(/[^A-Za-z0-9._-]/g, "-")}`;
  return [`${base}__pool`, `${base}__dedicated`];
}