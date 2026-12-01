import { supabase } from "@/integrations/supabase/client";

export const starterCreditRepository = {
  async status(userId: string) {
    const { data, error } = await supabase.from("profiles").select("starter_credit_claimed_at").eq("id", userId).single();
    if (error) throw error;
    return data;
  },
  async claim(token: string): Promise<{ credit: number }> {
    const { data, error } = await supabase.functions.invoke("claim-starter-credit", { body: { token } });
    if (error) {
      const response = error.context instanceof Response ? error.context : null;
      const body = response ? await response.json().catch(() => null) : null;
      throw new Error(typeof body?.error === "string" ? body.error : "Starter credit is temporarily unavailable");
    }
    if (data?.error) throw new Error(data.error);
    return data;
  },
};