import { useQuery } from "@tanstack/react-query";
import { fetchModelAvailability } from "@/data/repositories/modelAvailabilityRepository";
import { modelAvailability, modelTierIds } from "@/models/services/modelAvailability";
import type { GarageModelRow } from "@/data/repositories/garageRepository";
import type { CuratedModel } from "@/models/types/curatedModel.types";

export function useModelAvailability(names: string[]) {
  const unique = [...new Set(names)].sort();
  const query = useQuery({ queryKey: ["model-availability", unique.join(",")], enabled: unique.length > 0, queryFn: () => fetchModelAvailability(unique), staleTime: 30_000 });
  const data = query.data;
  const tiersFor = (name: string, runtime: string) => {
    const ids = modelTierIds(name, runtime);
    return data?.curated.filter(t => ids.includes(t.id)) ?? [];
  };
  const forInventory = (name: string, model: GarageModelRow) => modelAvailability(data?.garages.find(g => g.name === name), model, tiersFor(name, model.model));
  const forCatalogue = (row: CuratedModel) => {
    const garage = data?.garages.find(g => g.name === row.garage);
    const model = data?.inventory.find(m => m.garage_id === garage?.id && modelTierIds(row.garage ?? "", m.model).includes(row.id));
    const base = row.id.replace(/__(pool|dedicated)$/, "");
    const tiers = data?.curated.filter(t => t.garage === row.garage && t.id.replace(/__(pool|dedicated)$/, "") === base) ?? [row];
    return modelAvailability(garage, model, tiers);
  };
  return { ...query, forInventory, forCatalogue };
}