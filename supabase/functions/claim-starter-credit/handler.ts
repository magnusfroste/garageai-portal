export interface ClaimedProfile {
  id: string;
  email?: string | null;
  litellm_user_id?: string | null;
  starting_credit_usd: number;
  purchased_credits_usd: number;
}

export interface ClaimDependencies {
  secret?: string;
  authenticate: (jwt: string) => Promise<string | null>;
  attempt: (userId: string) => Promise<boolean>;
  verify: (secret: string, token: string, req: Request) => Promise<boolean>;
  claim: (userId: string) => Promise<ClaimedProfile | null>;
  sync: (profile: ClaimedProfile) => Promise<unknown>;
}

export async function handleClaim(req: Request, deps: ClaimDependencies): Promise<{ status: number; body: Record<string, unknown> }> {
  const error = (status: number, message: string) => ({ status, body: { error: message } });
  if (req.method !== "POST") return error(405, "Method not allowed");
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return error(401, "Unauthorized");
  const userId = await deps.authenticate(authorization.slice(7));
  if (!userId) return error(401, "Unauthorized");
  if (!deps.secret) return error(503, "Starter credit is temporarily unavailable");
  if (!await deps.attempt(userId)) return error(429, "Too many attempts. Please try again in an hour.");
  const body = await req.json().catch(() => null);
  if (!body || typeof body.token !== "string" || !body.token.trim() || body.token.length > 2048) {
    return error(400, "Verification failed, please try again");
  }
  if (!await deps.verify(deps.secret, body.token, req)) return error(400, "Verification failed, please try again");
  const profile = await deps.claim(userId);
  if (!profile) return error(409, "Starter credit already claimed");
  try {
    await deps.sync(profile);
  } catch {
    // Never undo a successful atomic claim or allow a second grant after a gateway failure.
    return error(502, "Starter credit was claimed, but the gateway balance could not refresh. Please try refreshing your balance shortly.");
  }
  return { status: 200, body: { credit: Number(profile.starting_credit_usd) } };
}