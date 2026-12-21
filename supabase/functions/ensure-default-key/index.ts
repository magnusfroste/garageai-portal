import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { accountTermsAccepted, ACCOUNT_TERMS_ERROR_CODE } from "../_shared/accountTerms.ts";
import { createPortalKey } from "../_shared/portalKeys.ts";
import { getProxyBaseUrl } from "../_shared/proxyConfig.ts";
import { resolveUserBudget } from "../_shared/userBudget.ts";
import { defaultKeyCreditAllowed, defaultKeyRefusalApplies } from "./eligibility.ts";

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Creates the account's "Default" key once, after the terms are accepted, and
// returns its value exactly once. Accounts that already had keys were marked
// done by the migration, so they never get an extra key.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);
  const { data: { user } } = await admin.auth.getUser(auth.slice(7));
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!await accountTermsAccepted(admin, user.id)) return json({ created: false, reason: ACCOUNT_TERMS_ERROR_CODE });

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [profileResult, amountResult, refusalResult] = await Promise.all([
    admin.from("profiles").select("id, litellm_user_id, starting_credit_usd, purchased_credits_usd, starter_credit_claimed_at").eq("id", user.id).single(),
    admin.from("admin_settings").select("value").eq("key", "default_user_budget_usd").maybeSingle(),
    admin.from("starter_credit_refusals").select("id").eq("user_id", user.id).gte("created_at", since).limit(1),
  ]);
  if (profileResult.error || amountResult.error || refusalResult.error || !profileResult.data) return json({ error: "key_create_failed" }, 503);
  const profile = profileResult.data;
  const starterAmount = Number(amountResult.data?.value ?? 0);
  const refused = defaultKeyRefusalApplies(profile.starter_credit_claimed_at, (refusalResult.data?.length ?? 0) > 0);
  let budgetRemaining: number | null = null;
  if (!refused && starterAmount !== 0) {
    if (profile.litellm_user_id) {
      const masterKey = Deno.env.get("LITELLM_MASTER_KEY");
      if (!masterKey) return json({ error: "key_create_failed" }, 503);
      try {
        const base = await getProxyBaseUrl(admin);
        const infoUrl = new URL(`${base}/user/info`);
        infoUrl.searchParams.set("user_id", profile.litellm_user_id);
        const response = await fetch(infoUrl, { headers: { Authorization: `Bearer ${masterKey}` }, signal: AbortSignal.timeout(10_000) });
        if (!response.ok) return json({ created: false, reason: "budget_unavailable" }, 503);
        const body = await response.json();
        budgetRemaining = resolveUserBudget(profile, body.user_info || body).budget_remaining;
      } catch {
        return json({ created: false, reason: "budget_unavailable" }, 503);
      }
    } else {
      budgetRemaining = resolveUserBudget(profile).budget_remaining;
    }
  }
  if (!defaultKeyCreditAllowed({ starterAmount, refused, budgetRemaining })) return json({ created: false, reason: "credit_required" });

  // Atomic claim: only one request can create the default key.
  const { data: claimed, error } = await admin.from("profiles").update({ default_key_at: new Date().toISOString() })
    .eq("id", user.id).is("default_key_at", null).select("id");
  if (error) return json({ error: "key_create_failed" }, 502);
  if (!claimed?.length) return json({ created: false });
  try {
    const key = await createPortalKey(admin, { userId: user.id, name: "Default", kind: "default", showOnce: true });
    return json({ created: true, id: key.id, key: key.key, name: key.name, last4: key.last4 });
  } catch (e) {
    console.error("default key failed:", e instanceof Error ? e.message : e);
    await admin.from("profiles").update({ default_key_at: null }).eq("id", user.id);
    return json({ error: "key_create_failed" }, 502);
  }
});
