import { expect, test } from "bun:test";
import { modelAvailability, modelTierIds, type AvailabilityRow } from "../../../src/models/services/modelAvailability";

const garage = { name: "city", status: "online", runtime_ok: true };
const model = { offered: true, installed: true, status: "live" as const, paused_at: null };
const tier = (disabled_reason: AvailabilityRow["disabled_reason"], status: AvailabilityRow["status"] = "healthy"): AvailabilityRow => ({ id: "city__model__pool", garage: "city", disabled_reason, status });
test("offered live answering model presents the answering state", () => expect(modelAvailability(garage, model, [tier(null)])).toBe("For sale and answering"));
test("acceptance in progress presents Testing", () => expect(modelAvailability(garage, { ...model, status: "testing" }, [tier(null, "unknown")])).toBe("Testing"));
test("failed acceptance or unhealthy gateway presents Not answering", () => {
  expect(modelAvailability(garage, { ...model, status: "failed" }, [tier(null)])).toBe("Not answering");
  expect(modelAvailability(garage, model, [tier("failed_test")])).toBe("Not answering");
  expect(modelAvailability(garage, model, [tier(null, "unhealthy")])).toBe("Not answering");
});
test("unoffered, uninstalled or legacy model-paused models are Not for sale", () => {
  for (const change of [{ offered: false }, { installed: false }, { paused_at: "2026-12-06T00:00:00Z" }]) expect(modelAvailability(garage, { ...model, ...change }, [tier(null)])).toBe("Not for sale");
  expect(modelAvailability(garage, undefined, [tier("not_offered")])).toBe("Not for sale");
});
test("operator garage pause and automatic agent absence present Garage paused", () => {
  expect(modelAvailability({ ...garage, paused_at: "2026-12-06T00:00:00Z" }, model)).toBe("Garage paused");
  expect(modelAvailability({ ...garage, agent_state: { kind: "away" } }, model)).toBe("Garage paused");
});
test("admin blocks win over all operator and technical states across both tiers", () => {
  expect(modelAvailability(garage, { ...model, offered: false }, [tier(null), tier("admin")])).toBe("Blocked by admin");
  expect(modelAvailability({ ...garage, paused_by_admin: true }, model)).toBe("Blocked by admin");
  expect(modelAvailability({ ...garage, disabled: true }, model)).toBe("Blocked by admin");
});
test("both tier identities derive from the same runtime model without canonical collisions", () => expect(modelTierIds("city", "moonshotai/kimi" )).toEqual(["city__moonshotai-kimi__pool", "city__moonshotai-kimi__dedicated"]));
test("a model without a working route presents Not answering", () => expect(modelAvailability(garage, model, [tier("not_routed", "unhealthy")])).toBe("Not answering"));
