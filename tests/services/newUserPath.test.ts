import { describe, expect, it, mock } from "bun:test";
import { defaultKeyDisplayAvailable, defaultKeyTimingAllowed } from "@/models/services/defaultKeyTiming";
import { defaultKeyCreditAllowed, defaultKeyRefusalApplies } from "../../supabase/functions/ensure-default-key/eligibility";
import { setupChecklistSteps } from "@/models/services/setupChecklist";
import { FIRST_CHAT_PATH } from "@/models/services/firstChatService";
import { GATEWAY_BASE_URL, KEY_TEST_PROMPT, keySetupExamples, testGatewayKey } from "@/models/services/keySetup";
import { isFreeModel } from "@/models/services/freeModel";
import { needsCreditWarning } from "@/models/services/credits";
import { latestUnclaimedRefusals } from "../../supabase/functions/admin-users/starterRefusals";

const stepsInput = { hasCredits: false, hasRequest: false, hasKey: false, garageState: "Not connected", garagePath: "/dashboard/offer", garageDone: false };

describe("new-user credit and key timing", () => {
  it("waits for a positive balance unless credit is not offered or was refused", () => {
    const base = { settingsLoaded: true, starterAmount: 5, refused: false, budgetRemaining: 0 };
    expect(defaultKeyTimingAllowed(base)).toBe(false);
    expect(defaultKeyTimingAllowed({ ...base, budgetRemaining: 0.01 })).toBe(true);
    expect(defaultKeyTimingAllowed({ ...base, starterAmount: 0 })).toBe(true);
    expect(defaultKeyTimingAllowed({ ...base, refused: true })).toBe(true);
    expect(defaultKeyTimingAllowed({ ...base, starterAmount: 0, settingsLoaded: false })).toBe(false);
  });
  it("never creates a hidden key on Chat or the first-answer redirect", () => {
    expect(defaultKeyDisplayAvailable("/dashboard/chat", true)).toBe(false);
    expect(defaultKeyDisplayAvailable("/dashboard", true)).toBe(false);
    expect(defaultKeyDisplayAvailable("/dashboard/keys", true)).toBe(true);
    expect(defaultKeyDisplayAvailable("/dashboard/credits", false)).toBe(true);
  });
  it("ignores a recent refusal for an account whose credit was claimed or granted", () => {
    expect(defaultKeyRefusalApplies(null, true)).toBe(true);
    expect(defaultKeyRefusalApplies("2026-12-12T11:00:00Z", true)).toBe(false);
  });
  it("uses the same credit gate in the key function", () => {
    expect(defaultKeyCreditAllowed({ starterAmount: 5, refused: false, budgetRemaining: 0 })).toBe(false);
    expect(defaultKeyCreditAllowed({ starterAmount: 5, refused: false, budgetRemaining: 2 })).toBe(true);
    expect(defaultKeyCreditAllowed({ starterAmount: 0, refused: false, budgetRemaining: 0 })).toBe(true);
    expect(defaultKeyCreditAllowed({ starterAmount: 5, refused: true, budgetRemaining: 0 })).toBe(true);
  });
  it("warns only below half a credit", () => {
    expect(needsCreditWarning(0.49)).toBe(true);
    expect(needsCreditWarning(0.50)).toBe(false);
  });
});

describe("setup checklist", () => {
  it("uses credits, chat, key, request and optional GPU order", () => {
    const steps = setupChecklistSteps(stepsInput);
    expect(steps.map(s => s.title)).toEqual(["Get credits", "Try it in Chat", "API key", "First request", "Offer your GPU"]);
    expect(steps[0].to).toBe("/dashboard/credits");
    expect(steps[1].to).toBe(FIRST_CHAT_PATH);
    expect(steps[4].optional).toBe(true);
  });
  it("completes credit and chat independently", () => {
    const steps = setupChecklistSteps({ ...stepsInput, hasCredits: true, hasRequest: true });
    expect(steps.map(s => s.done)).toEqual([true, true, false, true, false]);
  });
});

describe("show-once key setup", () => {
  it("fills the issued key, gateway, Auto and OpenAI SDK examples", () => {
    const examples = keySetupExamples("sk-once");
    for (const example of Object.values(examples)) {
      expect(example).toContain("sk-once");
      expect(example).toContain(GATEWAY_BASE_URL);
      expect(example).toContain("garageai/auto");
    }
    expect(examples.Python).toContain("from openai import OpenAI");
    expect(examples.JavaScript).toContain('import OpenAI from "openai"');
  });
  it("tests one tiny Auto chat request with the new key", async () => {
    const fetcher = mock(async (_url: any, init: any) => {
      expect(init.headers.Authorization).toBe("Bearer sk-once");
      expect(JSON.parse(init.body)).toEqual({ model: "garageai/auto", messages: [{ role: "user", content: KEY_TEST_PROMPT }], max_tokens: 20 });
      return Response.json({ choices: [{ message: { content: "Hello from your new key" } }] });
    });
    expect(await testGatewayKey("sk-once", fetcher as typeof fetch)).toEqual({ ok: true, message: "Hello from your new key" });
  });
  it("preserves a 402 gateway message and marks it out of credits", async () => {
    const fetcher = mock(async () => Response.json({ error: { type: "budget_exceeded", message: "Add credits to continue." } }, { status: 402 }));
    expect(await testGatewayKey("sk-once", fetcher as typeof fetch)).toEqual({ ok: false, status: 402, message: "Add credits to continue.", outOfCredits: true });
  });
});

describe("free models and admin refusals", () => {
  it("marks only models with both prices exactly zero", () => {
    expect(isFreeModel(0, 0)).toBe(true);
    expect(isFreeModel(0, 0.1)).toBe(false);
    expect(isFreeModel(null, 0)).toBe(false);
  });
  it("shows the newest refusal for seven days only while unclaimed", () => {
    const now = Date.parse("2026-12-12T12:00:00Z");
    const map = latestUnclaimedRefusals(
      [{ id: "a" }, { id: "claimed", starter_credit_claimed_at: "2026-12-12T00:00:00Z" }],
      [
        { user_id: "a", reason: "blocked_mx", created_at: "2026-12-11T00:00:00Z" },
        { user_id: "a", reason: "ip_claimed_24h", created_at: "2026-12-12T00:00:00Z" },
        { user_id: "claimed", reason: "blocked_mx", created_at: "2026-12-12T00:00:00Z" },
        { user_id: "old", reason: "blocked_mx", created_at: "2026-12-01T00:00:00Z" },
      ], now,
    );
    expect(map).toEqual({ a: { reason: "ip_claimed_24h", created_at: "2026-12-12T00:00:00Z" } });
  });
});
