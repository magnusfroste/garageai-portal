import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { errorMessage } from "@/data/repositories/edgeError";
import { garageRepository, type ProviderEndpointResult } from "@/data/repositories/garageRepository";
import { t } from "@/i18n";
import type { Garage } from "../hooks/useGarages";

interface Props {
  garage: Garage;
  onClose: () => void;
  onSaved: () => void;
}

export function ProviderEndpointDialog({ garage, onClose, onSaved }: Props) {
  const { toast } = useToast();
  const [url, setUrl] = useState(garage.endpoint_url ?? "");
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ProviderEndpointResult | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      const updated = await garageRepository.updateProviderEndpoint(garage.name, url, apiKey || undefined);
      setResult(updated);
      onSaved();
    } catch (error) {
      toast({ title: t("Could not change endpoint"), description: errorMessage(error), variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const unchanged = url.trim() === (garage.endpoint_url ?? "").trim() && !apiKey;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("Change endpoint")}</DialogTitle>
          <DialogDescription>{garage.display_name || garage.name}</DialogDescription>
        </DialogHeader>
        {result ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {result.acceptance.map((test) => (
                <Badge key={test.model} variant={test.passed ? "secondary" : "destructive"} className="font-mono text-[10px]" title={test.error ?? undefined}>
                  {test.passed ? "✓" : "✗"} {test.model}
                </Badge>
              ))}
            </div>
            {result.missing_models.length > 0 && (
              <p role="alert" className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                {t("The endpoint does not list:")} {result.missing_models.join(", ")}
              </p>
            )}
            <Button className="w-full" onClick={onClose}>{t("Done")}</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="provider-endpoint-url">{t("Endpoint URL")}</Label>
              <Input id="provider-endpoint-url" value={url} onChange={(event) => setUrl(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="provider-endpoint-key">{t("API key")}</Label>
              <Input id="provider-endpoint-key" type="password" autoComplete="off" value={apiKey} onChange={(event) => setApiKey(event.target.value)} />
              <p className="text-xs text-muted-foreground">{t("Leave empty to keep the current key")}</p>
            </div>
            <Button className="w-full" onClick={save} disabled={busy || unchanged || !url.trim()}>
              {t(busy ? "Saving and testing..." : "Save and test")}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
