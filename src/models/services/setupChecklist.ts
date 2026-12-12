import { FIRST_CHAT_PATH } from "./firstChatService";

export interface SetupStep {
  title: string;
  done: boolean;
  to: string;
  state: string;
  optional?: boolean;
}

export function setupChecklistSteps(input: {
  hasCredits: boolean;
  hasRequest: boolean;
  hasKey: boolean;
  garageState: string;
  garagePath: string;
  garageDone: boolean;
}): SetupStep[] {
  return [
    { title: "Get credits", done: input.hasCredits, to: "/dashboard/credits", state: input.hasCredits ? "Added" : "Claim or add credits" },
    { title: "Try it in Chat", done: input.hasRequest, to: FIRST_CHAT_PATH, state: input.hasRequest ? "Completed" : "Send a message" },
    { title: "API key", done: input.hasKey, to: "/dashboard/keys", state: input.hasKey ? "Ready" : "Create a key" },
    { title: "First request", done: input.hasRequest, to: "/dashboard/api", state: input.hasRequest ? "Completed" : "Send a request" },
    { title: "Offer your GPU", done: input.garageDone, to: input.garagePath, state: input.garageState, optional: true },
  ];
}
