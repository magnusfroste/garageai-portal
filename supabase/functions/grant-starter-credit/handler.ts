export interface GrantedProfile {
  id: string;
  email?: string | null;
  litellm_user_id?: string | null;
  starting_credit_usd: number;
  purchased_credits_usd: number;
}

export interface GrantDependencies {
  authenticateAdmin: (jwt: string) => Promise<string | null>;
  amount: () => Promise<number>;
  claim: (userId: string) => Promise<GrantedProfile | null>;
  sync: (profile: GrantedProfile) => Promise<unknown>;
}

export type GrantBodyParser = (body: unknown) => { userId: string | null; fields?: unknown };
const defaultParse: GrantBodyParser = body => {
  const userId = typeof body === "object" && body && "user_id" in body ? String(body.user_id) : "";
  return { userId: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId) ? userId : null };
};

export async function handleGrant(req: Request, deps: GrantDependencies, parseBody: GrantBodyParser = defaultParse): Promise<{ status: number; body: Record<string, unknown> }> {
  if (req.method !== "POST") return { status: 405, body: { error: "Method not allowed" } };
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return { status: 401, body: { error: "Unauthorized" } };
  if (!await deps.authenticateAdmin(authorization.slice(7))) return { status: 403, body: { error: "Forbidden: admin role required" } };

  const parsed = parseBody(await req.json().catch(() => null));
  if (!parsed.userId) return { status: 400, body: { error: "A valid user_id is required", fields: parsed.fields } };
  const amount = await deps.amount();
  if (!Number.isFinite(amount) || amount <= 0) return { status: 409, body: { error: "Starter credit is not configured" } };

  // The service-only RPC reads default_user_budget_usd and claims atomically.
  const profile = await deps.claim(parsed.userId);
  if (!profile) return { status: 409, body: { error: "Starter credit already claimed" } };
  try {
    await deps.sync(profile);
  } catch {
    return { status: 502, body: { error: "Starter credit was granted, but the gateway balance could not refresh." } };
  }
  return { status: 200, body: { credit: Number(profile.starting_credit_usd) } };
}
