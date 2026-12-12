import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useStarterCredit } from "@/hooks/useStarterCredit";

export function OutOfCreditsCard({ message, onClaim }: { message: string; onClaim?: () => void }) {
  const { eligible } = useStarterCredit();
  const claim = () => {
    if (onClaim) return onClaim();
    document.getElementById("starter-credit-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return <Card role="alert" className="border-warning-border bg-warning-surface text-warning-foreground">
    <CardHeader><CardTitle className="text-base">You're out of credits</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      <p className="whitespace-pre-wrap text-sm">{message}</p>
      {eligible
        ? <Button size="sm" onClick={claim}>Claim starter credit</Button>
        : <Button asChild size="sm"><Link to="/dashboard/credits">Add credits</Link></Button>}
    </CardContent>
  </Card>;
}
