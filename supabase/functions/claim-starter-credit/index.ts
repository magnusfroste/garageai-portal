import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isIP } from "node:net";
import { callerAddress } from "../_shared/callerAddress.ts";
import { ensureLiteLLMUser } from "../_shared/litellmUsers.ts";
import { handleClaim } from "./handler.ts";

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const auth = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "");
    const result = await handleClaim(req, {
      secret: Deno.env.get("TURNSTILE_SECRET_KEY"),
      authenticate: async jwt => {
        const { data, error } = await auth.auth.getClaims(jwt);
        return !error && typeof data?.claims?.sub === "string" ? data.claims.sub : null;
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