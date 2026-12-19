import { validateEndpointUrl } from "../_shared/endpointUrl.ts";
import { GARAGE_DOMAINS } from "../_shared/garageHosts.ts";

/** Apply the same public-endpoint rules as provider creation. */
export function validateEndpointChangeUrl(raw: unknown, opts: { allowPort: boolean; blockedHosts: string[] }) {
  return validateEndpointUrl(raw, {
    allowPort: opts.allowPort,
    blockedHosts: opts.blockedHosts,
    blockedDomains: [...GARAGE_DOMAINS],
  });
}

/** A differing /models list is a warning, never a reason to remove provider models. */
export function missingProviderModels(current: unknown, available: readonly string[]): string[] {
  if (!Array.isArray(current)) return [];
  const listed = new Set(available);
  return current.filter((model): model is string => typeof model === "string" && !listed.has(model));
}
