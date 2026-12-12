import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { useStarterCredit } from "@/hooks/useStarterCredit";

export function StarterCreditCard({ onClaimed }: { onClaimed?: () => void | Promise<void> }) {
  const { amount, eligible, claim } = useStarterCredit();
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  if (!eligible) return null;

  const submit = async () => {
    if (!token || claim.isPending) return;
    setError(null);
    try {
      const result = await claim.mutateAsync(token);
      toast.success(`${result.credit} credits added to your account`);
      await onClaimed?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Starter credit is temporarily unavailable";
      setError(message);
      setToken(null);
      setResetKey(value => value + 1);
    }
  };

  return <Card className="w-full max-w-lg">
    <CardHeader><CardTitle className="text-lg">Claim your starter credit</CardTitle></CardHeader>
    <CardContent className="space-y-4">
      <p className="text-sm text-muted-foreground">Get {amount} free credits to try the models. Confirm you're human to claim it.</p>
      <TurnstileWidget onToken={setToken} resetKey={resetKey} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button onClick={() => void submit()} disabled={!token || claim.isPending}>{claim.isPending ? "Claiming…" : "Claim credit"}</Button>
    </CardContent>
  </Card>;
}