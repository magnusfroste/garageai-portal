import { supabase } from "@/integrations/supabase/client";
import type { AvailabilityGarage, AvailabilityRow } from "@/models/services/modelAvailability";
import type { GarageModelRow } from "./garageRepository";

export async function fetchModelAvailability(names: string[]) {
  const [garageResult, curatedResult] = await Promise.all([
    supabase.from("garages").select("id, name, disabled, paused_by_admin, paused_at, agent_state, runtime_ok, mesh_connected, status").in("name", names),
    supabase.from("curated_models").select("id, garage, disabled_reason, status").in("garage", names),
  ]);
  if (garageResult.error) throw garageResult.error;
  if (curatedResult.error) throw curatedResult.error;
  const garages = garageResult.data ?? [];
  const ids = garages.map(g => g.id);
  const inventoryResult = ids.length ? await supabase.from("garage_models").select("*").in("garage_id", ids) : { data: [], error: null };
  if (inventoryResult.error) throw inventoryResult.error;
  return { garages: garages as Array<AvailabilityGarage & { id: string }>, curated: curatedResult.data as AvailabilityRow[], inventory: inventoryResult.data as GarageModelRow[] };
}