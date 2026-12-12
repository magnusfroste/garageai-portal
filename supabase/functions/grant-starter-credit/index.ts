import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { ensureLiteLLMUser } from "../_shared/litellmUsers.ts";
import { handleGrant } from "./handler.ts";

const Body = z.object({ user_id: z.string().uuid() }).strict();

const json = (body: unknown, status: number) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
    const result = await handleGrant(req, {
      authenticateAdmin: async jwt => {
        const { data: { user }, error } = await admin.auth.getUser(jwt);
        if (error || !user) return null;
        const { data: isAdmin, error: roleError } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
        if (roleError) throw roleError;
        return isAdmin === true ? user.id : null;
      },
      amount: async () => {
        const { data, error } = await admin.from("admin_settings").select("value").eq("key", "default_user_budget_usd").maybeSingle();
        if (error) throw error;
        return Number(data?.value ?? 0);
      },
      claim: async userId => {
        const { data, error } = await admin.rpc("claim_starter_credit", { p_user_id: userId }).maybeSingle();
        if (error) throw error;
        return data;
      },
      sync: profile => ensureLiteLLMUser(admin, profile),
    }, body => {
      const parsed = Body.safeParse(body);
      return parsed.success ? { userId: parsed.data.user_id } : { userId: null, fields: parsed.error.flatten().fieldErrors };
    });
    return json(result.body, result.status);
  } catch {
    return json({ error: "Could not grant starter credit" }, 503);
  }
});
