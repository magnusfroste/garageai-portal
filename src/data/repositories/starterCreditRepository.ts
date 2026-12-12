import { supabase } from "@/integrations/supabase/client";

export type StarterCreditRefusal = {
  reason: "ip_claimed_24h" | "email_unconfirmed" | null;
  message: string;
};

export interface StarterCreditStatus {
  starter_credit_claimed_at: string | null;
  refused: boolean;
  refusal: StarterCreditRefusal | null;
}

export class StarterCreditRefusalError extends Error {
  constructor(message: string, public reason: StarterCreditRefusal["reason"]) {
    super(message);
    this.name = "StarterCreditRefusalError";
  }
}

export const starterCreditRepository = {
  async status(): Promise<StarterCreditStatus> {
    const { data, error } = await supabase.functions.invoke("claim-starter-credit", { method: "GET" });
    if (error) throw new Error("Could not check starter credit status");
    return data as StarterCreditStatus;
  },
  async claim(token: string): Promise<{ credit: number }> {
    const { data, error } = await supabase.functions.invoke("claim-starter-credit", { body: { token } });
    if (error) {
      const response = error.context instanceof Response ? error.context : null;
      const body = response ? await response.json().catch(() => null) : null;
      if (body?.error === "not_eligible" && typeof body?.message === "string") {
        const reason = body.reason === "ip_claimed_24h" || body.reason === "email_unconfirmed" ? body.reason : null;
        throw new StarterCreditRefusalError(body.message, reason);
      }
      const message = body?.error;
      throw new Error(typeof message === "string" ? message : "Starter credit is temporarily unavailable");
    }
    if (data?.error) throw new Error(data.error);
    return data;
  },
};
