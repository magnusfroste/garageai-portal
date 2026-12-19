import { describe, expect, test } from "bun:test";
import { missingProviderModels, validateEndpointChangeUrl } from "../../supabase/functions/create-provider/endpointUpdate";

const options = { allowPort: false, blockedHosts: ["gateway.example.com"] };

describe("provider endpoint update validation", () => {
  test("uses provider creation's HTTPS, port and blocked-host rules", async () => {
    await expect(validateEndpointChangeUrl("http://8.8.8.8/v1", options)).rejects.toThrow("must use https://");
    await expect(validateEndpointChangeUrl("https://8.8.8.8:444/v1", options)).rejects.toThrow("must use port 443");
    await expect(validateEndpointChangeUrl("https://10.0.0.4/v1", options)).rejects.toThrow("private or reserved");
    await expect(validateEndpointChangeUrl("https://gateway.example.com/v1", options)).rejects.toThrow("must not point at this gateway");
    await expect(validateEndpointChangeUrl("https://api.garageai.eu/v1", options)).rejects.toThrow("must not point at this gateway");
    await expect(validateEndpointChangeUrl("https://8.8.8.8:444/v1", { ...options, allowPort: true })).resolves.toBe("https://8.8.8.8:444/v1");
  });

  test("reports current models missing from the new endpoint without changing the list", async () => {
    const current = ["alpha/model", "beta/model", "gamma/model"];
    expect(missingProviderModels(current, ["beta/model"])).toEqual(["alpha/model", "gamma/model"]);
    expect(current).toEqual(["alpha/model", "beta/model", "gamma/model"]);
    expect(missingProviderModels(null, [])).toEqual([]);
  });
});
