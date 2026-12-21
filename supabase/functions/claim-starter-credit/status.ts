import { EMAIL_UNCONFIRMED_BODY, IP_CLAIMED_BODY, NOT_ELIGIBLE_BODY, type RefusalReason } from "./handler.ts";

export interface StarterCreditStatus {
  starter_credit_claimed_at: string | null;
  refused: boolean;
  refusal: { reason: "ip_claimed_24h" | "email_unconfirmed" | null; message: string } | null;
}

interface StatusDependencies {
  authenticate: (jwt: string) => Promise<string | null>;
  claimedAt: (userId: string) => Promise<string | null>;
  latestRefusal: (userId: string, since: string) => Promise<RefusalReason | null>;
  now: () => number;
}

export async function handleStarterCreditStatus(req: Request, deps: StatusDependencies): Promise<{ status: number; body: Record<string, unknown> }> {
  if (req.method !== "GET") return { status: 405, body: { error: "Method not allowed" } };
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return { status: 401, body: { error: "Unauthorized" } };
  const userId = await deps.authenticate(authorization.slice(7));
  if (!userId) return { status: 401, body: { error: "Unauthorized" } };

  const since = new Date(deps.now() - 24 * 60 * 60 * 1000).toISOString();
  const [claimedAt, latestReason] = await Promise.all([deps.claimedAt(userId), deps.latestRefusal(userId, since)]);
  let refusal: StarterCreditStatus["refusal"] = null;
  if (!claimedAt && latestReason === "ip_claimed_24h") refusal = { reason: latestReason, message: IP_CLAIMED_BODY.message };
  else if (!claimedAt && latestReason === "email_unconfirmed") refusal = { reason: latestReason, message: EMAIL_UNCONFIRMED_BODY.message };
  else if (!claimedAt && latestReason) refusal = { reason: null, message: NOT_ELIGIBLE_BODY.message };

  return { status: 200, body: { starter_credit_claimed_at: claimedAt, refused: !claimedAt && !!latestReason, refusal } };
}
