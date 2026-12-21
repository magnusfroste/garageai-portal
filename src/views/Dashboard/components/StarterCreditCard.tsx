import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { useStarterCredit } from "@/hooks/useStarterCredit";
import { StarterCreditRefusalError, type StarterCreditRefusal } from "@/data/repositories/starterCreditRepository";
import { ContactSupportLink } from "@/views/Support/SupportProvider";

export function StarterCreditCard({ onClaimed }: { onClaimed?: () => void | Promise<void> }) {
  const { amount, eligible, refusal: savedRefusal, claimedAt, status, claim } = useStarterCredit();
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sessionRefusal, setSessionRefusal] = useState<StarterCreditRefusal | null>(null);
  const refusal = sessionRefusal ?? savedRefusal;
  if (claimedAt || status.isLoading) return null;
  if (!eligible && !refusal) return null;

  const submit = async () => {
    if (!token || claim.isPending || refusal) return;
    setError(null);
    try {
      const result = await claim.mutateAsync(token);
      toast.success(`${result.credit} credits added to your account`);
      await onClaimed?.();
    } catch (e) {
      if (e instanceof StarterCreditRefusalError) {
        setSessionRefusal({ reason: e.reason, message: e.message });
        setError(null);
        return;
      }
      const message = e instanceof Error ? e.message : "Starter credit is temporarily unavailable";
      setError(message);
      setToken(null);
      setResetKey(value => value + 1);
    }
  };

  return <Card id="starter-credit-card" className="w-full max-w-lg scroll-mt-16">
    <CardHeader><CardTitle className="text-lg">Claim your starter credit</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      {refusal ? <>
        <p role="alert" className="text-sm text-muted-foreground">{refusal.message}</p>
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild><Link to="/dashboard/credits">Add credits</Link></Button>
          <ContactSupportLink />
        </div>
      </> : <>
        <p className="text-sm text-muted-foreground">Get {amount} free credits to try the models. Confirm you're human to claim it.</p>
        <TurnstileWidget onToken={setToken} resetKey={resetKey} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button onClick={() => void submit()} disabled={!token || claim.isPending}>{claim.isPending ? "Claiming…" : "Claim credit"}</Button>
      </>}
    </CardContent>
  </Card>;
}
