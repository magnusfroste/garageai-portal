import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isIP } from "node:net";
import { callerAddress } from "../_shared/callerAddress.ts";
import { ensureLiteLLMUser } from "../_shared/litellmUsers.ts";
import { getProxyBaseUrl } from "../_shared/proxyConfig.ts";
import { handleClaim } from "./handler.ts";
import { handleStarterCreditStatus } from "./status.ts";

const BLOCKLIST_URL = "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";
const BLOCKLIST_REFRESH_MS = 6 * 60 * 60 * 1000;
let blockedDomains = new Set<string>();
let blocklistFetchedAt = 0;
let blocklistRefresh: Promise<Set<string>> | null = null;

async function disposableDomainList(): Promise<Set<string>> {
  if (Date.now() - blocklistFetchedAt < BLOCKLIST_REFRESH_MS) return blockedDomains;
  if (blocklistRefresh) return blocklistRefresh;
  blocklistRefresh = (async () => {
    try {
      const response = await fetch(BLOCKLIST_URL, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) throw new Error(`Blocklist returned ${response.status}`);
      const text = await response.text();
      blockedDomains = new Set(text.split("\n")
        .map(line => line.trim().toLowerCase())
        .filter(line => line && !line.startsWith("#")));
      blocklistFetchedAt = Date.now();
    } catch (error) {
      console.log("Disposable email blocklist refresh failed; using cached list", error);
    } finally {
      blocklistRefresh = null;
    }
    return blockedDomains;
  })();
  return blocklistRefresh;
}

async function resolveMx(domain: string): Promise<string[]> {
  let timeout: number | undefined;
  try {
    const records = await Promise.race([
      Deno.resolveDns(domain, "MX"),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error("MX lookup timed out")), 3_000);
      }),
    ]);
    return records.map(record => record.exchange);
  } catch (error) {
    console.log(`MX lookup failed for ${domain}; continuing`, error);
    return [];
  } finally {
    if (timeout !== undefined) clearTimeout(timeout);
  }
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const auth = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "");
    if (req.method === "GET") {
      const result = await handleStarterCreditStatus(req, {
        authenticate: async jwt => {
          const { data, error } = await auth.auth.getClaims(jwt);
          return !error && typeof data?.claims?.sub === "string" ? data.claims.sub : null;
        },
        claimedAt: async userId => {
          const { data, error } = await admin.from("profiles").select("starter_credit_claimed_at").eq("id", userId).maybeSingle();
          if (error) throw error;
          return data?.starter_credit_claimed_at ?? null;
        },
        latestRefusal: async (userId, since) => {
          const { data, error } = await admin.from("starter_credit_refusals").select("reason").eq("user_id", userId).gte("created_at", since).order("created_at", { ascending: false }).limit(1).maybeSingle();
          if (error) throw error;
          return data?.reason ?? null;
        },
        now: Date.now,
      });
      return json(result.body, result.status);
    }
    const result = await handleClaim(req, {
      secret: Deno.env.get("TURNSTILE_SECRET_KEY"),
      authenticate: async jwt => {
        const { data, error } = await auth.auth.getClaims(jwt);
        return !error && typeof data?.claims?.sub === "string" ? data.claims.sub : null;
      },
      amount: async () => {
        const { data, error } = await admin.from("admin_settings").select("value").eq("key", "default_user_budget_usd").maybeSingle();
        if (error) throw error;
        return Number(data?.value ?? 0);
      },
      account: async userId => {
        const { data, error } = await admin.auth.admin.getUserById(userId);
        if (error || !data.user) return null;
        return { email: data.user.email ?? null, emailConfirmedAt: data.user.email_confirmed_at ?? null };
      },
      now: Date.now,
      deletionGuard: async userId => {
        const [profile, account, roles, garages, usage] = await Promise.all([
          admin.from("profiles").select("purchased_credits_usd, litellm_user_id").eq("id", userId).maybeSingle(),
          admin.auth.admin.getUserById(userId),
          admin.from("user_roles").select("user_id").eq("user_id", userId).eq("role", "admin").limit(1),
          admin.from("garages").select("id").eq("operator_id", userId).limit(1),
          admin.from("token_usage").select("id").eq("user_id", userId).limit(1),
        ]);
        if (profile.error || account.error || roles.error || garages.error || usage.error) {
          throw new Error("Deletion guard lookup failed");
        }
        if (!profile.data || !account.data.user) return null;
        return {
          purchasedCredits: profile.data.purchased_credits_usd === null ? null : Number(profile.data.purchased_credits_usd),
          createdAt: account.data.user.created_at,
          gatewayUserId: profile.data.litellm_user_id || userId,
          isAdmin: (roles.data?.length ?? 0) > 0,
          ownsGarage: (garages.data?.length ?? 0) > 0,
          hasUsage: (usage.data?.length ?? 0) > 0,
        };
      },
      deleteGatewayUser: async gatewayUserId => {
        const masterKey = Deno.env.get("LITELLM_MASTER_KEY");
        if (!masterKey) throw new Error("Gateway credentials unavailable");
        const base = await getProxyBaseUrl(admin);
        const response = await fetch(`${base}/user/delete`, {
          method: "POST",
          headers: { Authorization: `Bearer ${masterKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ user_ids: [gatewayUserId] }),
          signal: AbortSignal.timeout(10_000),
        });
        await response.body?.cancel();
        return response.status;
      },
      deleteAuthUser: async userId => {
        const { error } = await admin.auth.admin.deleteUser(userId);
        if (error) throw new Error("Auth deletion failed");
      },
      disposableDomains: disposableDomainList,
      resolveMx,
      hashIp: sha256,
      ipAlreadyClaimed: async ipHash => {
        const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const { data, error } = await admin.from("starter_credit_ip_claims").select("ip_hash").eq("ip_hash", ipHash).gte("claimed_at", since).limit(1);
        if (error) throw error;
        return (data?.length ?? 0) > 0;
      },
      recordIpClaim: async (ipHash, userId) => {
        const { error } = await admin.from("starter_credit_ip_claims").insert({ ip_hash: ipHash, user_id: userId });
        if (error) throw error;
      },
      recordRefusal: async (userId, reason) => {
        const { error } = await admin.from("starter_credit_refusals").insert({ user_id: userId, reason });
        if (error) throw error;
      },
      attempt: async userId => {
        const { data, error } = await admin.rpc("starter_credit_attempt", { p_user_id: userId });
        if (error) throw error;
        return data === true;
      },
      verify: async (secret, token, request) => {
        const form = new URLSearchParams({ secret, response: token });
        const { address } = callerAddress(request);
        if (isIP(address)) form.set("remoteip", address);
        const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
          method: "POST", body: form, signal: AbortSignal.timeout(10_000),
        });
        const verification = await response.json().catch(() => null);
        return response.ok && verification?.success === true;
      },
      claim: async userId => {
        const { data, error } = await admin.rpc("claim_starter_credit", { p_user_id: userId }).maybeSingle();
        if (error) throw error;
        return data;
      },
      sync: profile => ensureLiteLLMUser(admin, profile),
    });
    return json(result.body, result.status);
  } catch {
    return json({ error: "Starter credit is temporarily unavailable" }, 503);
  }
});
