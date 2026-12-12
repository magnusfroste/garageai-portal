import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { t } from "@/i18n";
import { CommandBlock } from "@/views/Garages/components/GarageShared";
import { GATEWAY_BASE_URL, keySetupExamples, testGatewayKey, type KeyTestResult } from "@/models/services/keySetup";
import { OpencodeSetupSection } from "./OpencodeSetupSection";
import { OutOfCreditsCard } from "./OutOfCreditsCard";

export { GATEWAY_BASE_URL } from "@/models/services/keySetup";

interface Props {
  title: string;
  keyValue: string | null;
  onClose: () => void;
  /** Optional extra action, e.g. revoking the old key after a rotate. */
  footer?: React.ReactNode;
}

/** Shows a new key value exactly once, with copy, setup and a real gateway test. */
export const ShowKeyOnceDialog = ({ title, keyValue, onClose, footer }: Props) => {
  const [copied, setCopied] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<KeyTestResult | null>(null);
  const close = () => { setCopied(false); setResult(null); onClose(); };
  const copy = async () => {
    if (!keyValue) return;
    try { await navigator.clipboard.writeText(keyValue); setCopied(true); toast.success(t("Key copied")); }
    catch { toast.error(t("Could not copy. Select the key and copy it by hand.")); }
  };
  const test = async () => {
    if (!keyValue || testing) return;
    setTesting(true); setResult(null);
    try { setResult(await testGatewayKey(keyValue)); }
    catch (e) { setResult({ ok: false, status: 0, message: e instanceof Error ? e.message : t("Could not test the key"), outOfCredits: false }); }
    finally { setTesting(false); }
  };
  const examples = keyValue ? keySetupExamples(keyValue) : null;
  return (
    <Dialog open={!!keyValue} onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t("Use it with {url} and the model garageai/auto", { url: GATEWAY_BASE_URL })}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <code className="min-w-0 flex-1 select-all break-all rounded-md border border-input bg-background px-3 py-2 font-mono text-sm">{keyValue}</code>
          <Button variant="outline" size="icon" onClick={copy} aria-label={t("Copy key")}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
        {examples && <Tabs defaultValue="curl" className="min-w-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="curl">curl</TabsTrigger>
            <TabsTrigger value="Python">Python</TabsTrigger>
            <TabsTrigger value="JavaScript">JavaScript</TabsTrigger>
          </TabsList>
          {(Object.keys(examples) as Array<keyof typeof examples>).map(name => <TabsContent value={name} key={name}>
            <p className="mb-2 text-xs text-muted-foreground">{name === "curl" ? t("Chat Completions") : t("OpenAI SDK")}</p>
            <CommandBlock command={examples[name]} />
          </TabsContent>)}
        </Tabs>}
        {keyValue && <OpencodeSetupSection keyValue={keyValue} />}
        <div className="space-y-3">
          <Button variant="outline" onClick={() => void test()} disabled={!keyValue || testing}>{testing ? t("Testing…") : t("Test this key")}</Button>
          {result?.ok && <p role="status" className="whitespace-pre-wrap text-sm">{result.message}</p>}
          {result && !result.ok && "status" in result && result.status === 402 && <OutOfCreditsCard message={result.message} onClaim={() => { close(); requestAnimationFrame(() => document.getElementById("starter-credit-card")?.scrollIntoView({ behavior: "smooth", block: "start" })); }} />}
          {result && !result.ok && "status" in result && result.status !== 402 && <p role="alert" className="whitespace-pre-wrap text-sm text-destructive">{result.message}</p>}
        </div>
        <p className="text-sm text-muted-foreground">{t("You won't see it again; you can create more keys and rename this one on the")} <Link className="text-primary underline" to="/dashboard/keys?manage=1" onClick={close}>{t("API keys page")}</Link>.</p>
        <DialogFooter className="gap-2">
          {footer}
          <Button onClick={close}>{t("Done")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
