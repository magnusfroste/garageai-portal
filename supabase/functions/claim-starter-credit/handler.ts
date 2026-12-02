export interface ClaimedProfile {
  id: string;
  email?: string | null;
  litellm_user_id?: string | null;
  starting_credit_usd: number;
  purchased_credits_usd: number;
}

export interface ClaimAccount {
  email: string | null;
  emailConfirmedAt: string | null;
}

export interface ClaimDependencies {
  secret?: string;
  authenticate: (jwt: string) => Promise<string | null>;
  amount: () => Promise<number>;
  account: (userId: string) => Promise<ClaimAccount | null>;
  disposableDomains: () => Promise<Set<string>>;
  resolveMx: (domain: string) => Promise<string[]>;
  ipAlreadyClaimed: (ipHash: string) => Promise<boolean>;
  recordIpClaim: (ipHash: string, userId: string) => Promise<void>;
  hashIp: (ip: string) => Promise<string>;
  attempt: (userId: string) => Promise<boolean>;
  verify: (secret: string, token: string, req: Request) => Promise<boolean>;
  claim: (userId: string) => Promise<ClaimedProfile | null>;
  sync: (profile: ClaimedProfile) => Promise<unknown>;
}

export const NOT_ELIGIBLE_BODY = {
  error: "not_eligible",
  message: "Starter credit isn't available for this account. Add credits to get started.",
};

export const EXTRA_BLOCKED_DOMAINS = ["rurasa.my.id"];
export const BLOCKED_MX_SUFFIXES = ["erinn.biz"];

export function requestIp(req: Request): string | null {
  const connecting = req.headers.get("cf-connecting-ip")?.split(",")[0]?.trim();
  if (connecting) return connecting;
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return req.headers.get("x-real-ip")?.trim() || null;
}

function domainIsListed(domain: string, blocked: Set<string>): boolean {
  const labels = domain.split(".");
  return labels.some((_, index) => blocked.has(labels.slice(index).join(".")));
}

export async function handleClaim(req: Request, deps: ClaimDependencies): Promise<{ status: number; body: Record<string, unknown> }> {
  const error = (status: number, message: string) => ({ status, body: { error: message } });
  const refuse = (userId: string, reason: string) => {
    console.log(`Starter credit refused for ${userId}: ${reason}`);
    return { status: 403, body: { ...NOT_ELIGIBLE_BODY } };
  };
  if (req.method !== "POST") return error(405, "Method not allowed");
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return error(401, "Unauthorized");
  const userId = await deps.authenticate(authorization.slice(7));
  if (!userId) return error(401, "Unauthorized");

  const amount = await deps.amount();
  if (!Number.isFinite(amount) || amount <= 0) return refuse(userId, "starter credit amount is zero");

  const account = await deps.account(userId);
  if (!account?.emailConfirmedAt) return refuse(userId, "email is not confirmed");
  const domain = account.email?.split("@").pop()?.toLowerCase() ?? "";
  if (!domain || !account.email?.includes("@")) return refuse(userId, "account email has no domain");

  const blockedDomains = await deps.disposableDomains();
  if (domainIsListed(domain, blockedDomains)) return refuse(userId, "disposable email domain");
  if (EXTRA_BLOCKED_DOMAINS.includes(domain)) return refuse(userId, "extra blocked email domain");

  let exchanges: string[] = [];
  try {
    exchanges = await deps.resolveMx(domain);
  } catch (error) {
    console.log(`Starter credit MX check failed for ${userId}; continuing`, error);
  }
  if (exchanges.some(exchange => {
    const host = exchange.toLowerCase().replace(/\.$/, "");
    return BLOCKED_MX_SUFFIXES.some(suffix => host === suffix || host.endsWith(`.${suffix}`));
  })) return refuse(userId, "blocked mail exchange");

  const ip = requestIp(req);
  let ipHash: string | null = null;
  if (ip) {
    ipHash = await deps.hashIp(ip);
    if (await deps.ipAlreadyClaimed(ipHash)) return refuse(userId, "IP already claimed within 24 hours");
  } else {
    console.log(`Starter credit IP check skipped for ${userId}: no IP header`);
  }

  if (!deps.secret) return error(503, "Starter credit is temporarily unavailable");
  if (!await deps.attempt(userId)) return error(429, "Too many attempts. Please try again in an hour.");
  const body = await req.json().catch(() => null);
  if (!body || typeof body.token !== "string" || !body.token.trim() || body.token.length > 2048) {
    return error(400, "Verification failed, please try again");
  }
  if (!await deps.verify(deps.secret, body.token, req)) return error(400, "Verification failed, please try again");
  const profile = await deps.claim(userId);
  if (!profile) return error(409, "Starter credit already claimed");
  if (ipHash) await deps.recordIpClaim(ipHash, userId);
  try {
    await deps.sync(profile);
  } catch {
    // Never undo a successful atomic claim or allow a second grant after a gateway failure.
    return error(502, "Starter credit was claimed, but the gateway balance could not refresh. Please try refreshing your balance shortly.");
  }
  return { status: 200, body: { credit: Number(profile.starting_credit_usd) } };
}
