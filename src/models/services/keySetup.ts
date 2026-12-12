export const GATEWAY_BASE_URL = "https://llm.garageai.eu/v1";
export const KEY_TEST_PROMPT = "Say hello in five words";

export function keySetupExamples(key: string) {
  const body = { model: "garageai/auto", messages: [{ role: "user", content: "Hello" }] };
  return {
    curl: [
      `curl ${GATEWAY_BASE_URL}/chat/completions`,
      `  -H "Authorization: Bearer ${key}"`,
      `  -H "Content-Type: application/json"`,
      `  -d '${JSON.stringify(body).replace(/'/g, "'\\''")}'`,
    ].join(" \\\n"),
    Python: `from openai import OpenAI\n\nclient = OpenAI(api_key=${JSON.stringify(key)}, base_url=${JSON.stringify(GATEWAY_BASE_URL)})\nresponse = client.chat.completions.create(\n    model="garageai/auto",\n    messages=[{"role": "user", "content": "Hello"}],\n)\nprint(response.choices[0].message.content)`,
    JavaScript: `import OpenAI from "openai";\n\nconst client = new OpenAI({\n  apiKey: ${JSON.stringify(key)},\n  baseURL: ${JSON.stringify(GATEWAY_BASE_URL)},\n});\nconst response = await client.chat.completions.create(${JSON.stringify(body, null, 2)});\nconsole.log(response.choices[0].message.content);`,
  };
}

export type KeyTestResult =
  | { ok: true; message: string }
  | { ok: false; status: number; message: string; outOfCredits: boolean };

export async function testGatewayKey(key: string, fetcher: typeof fetch = fetch): Promise<KeyTestResult> {
  const response = await fetcher(`${GATEWAY_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "garageai/auto", messages: [{ role: "user", content: KEY_TEST_PROMPT }], max_tokens: 20 }),
  });
  const body = await response.json().catch(() => null);
  const message = response.ok
    ? String(body?.choices?.[0]?.message?.content ?? "The key worked.")
    : String(body?.error?.message ?? body?.error ?? body?.message ?? `HTTP ${response.status}`);
  return response.ok
    ? { ok: true, message }
    : { ok: false, status: response.status, message, outOfCredits: response.status === 402 };
}
