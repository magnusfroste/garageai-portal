import { operatorTermsState } from "@/models/services/operatorTerms";
import { creditsText } from "@/models/services/credits";
import { Building2, Rocket, Clock3, Coins, HeartPulse, MapPin, Network, Server, UserRound } from "lucide-react";
import type { ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { GarageHealthIndicators, GarageModelList } from "@/views/Garages/components/GarageHealth";
import { ToolsTestBadge } from "@/views/Garages/components/GarageShared";
import { GarageCountryCell } from "../GarageCountryEditor";
import { GaragePauseButton } from "@/views/Garages/components/GarageOperatorControls";
import { GarageStatusCell } from "./GarageStatusCell";
import type { AdminGarageRow } from "./types";
import { GarageOnboardingSection } from "./GarageOnboardingSection";
import { runtimeLabel } from "@/models/services/garageRuntime";
import { t } from "@/i18n";
import { transportLabel } from "@/models/services/transport";
import { BridgeAgentSection } from "@/views/Garages/components/BridgeAgentSection";
import { ManagedModelStatusList } from "@/views/Garages/components/ManagedModels";
import { useManagedModels } from "@/hooks/useManagedModels";
import { machineMismatch, shortMachineId } from "@/models/services/bridgeLinkService";

import { GarageEarningBuckets } from './GarageEarningBuckets';
import { AdminGarageEnergy } from '@/views/Garages/components/GarageEnergy';

const Section = ({ icon: Icon, title, children }: { icon: typeof Server; title: string; children: ReactNode }) => (
  <section className="space-y-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><Icon className="h-4 w-4 text-primary" />{title}</h3>{children}</section>
);
const Field = ({ label, value }: { label: string; value: ReactNode }) => <div className="min-w-0"><dt className="admin-meta">{label}</dt><dd className="mt-0.5 break-words text-sm">{value || "—"}</dd></div>;
const date = (value?: string | null) => value ? new Date(value).toLocaleString() : "—";
const usd = (value: number) => `${creditsText(value.toFixed(value < 1 ? 4 : 2))}`;

export const GarageDetailSheet = ({ row, open, onOpenChange, pending, onToggle, onAlias, onSaved }: {
  row: AdminGarageRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: string | null;
  onToggle: (garage: string, model: string, offered: boolean) => Promise<unknown>;
  onAlias: (garage: string, model: string, canonical: string, isPrivate: boolean) => Promise<unknown>;
  onSaved: () => void;
}) => {
  if (!row) return null;
  const { garage } = row;
  const provider = garage.connection_type === "endpoint";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto p-0 sm:max-w-2xl">
        <SheetHeader className="sticky top-0 z-10 border-b bg-background px-5 py-4 text-left">
          <div className="flex items-start gap-3 pr-8">
            <div className="mt-1 rounded-md border bg-muted/40 p-2">{provider ? <Building2 className="h-4 w-4" /> : <Network className="h-4 w-4" />}</div>
            <div className="min-w-0 flex-1"><SheetTitle className="truncate font-mono">{garage.name}</SheetTitle><SheetDescription>{garage.display_name || t(provider ? "Provider" : "Garage")}</SheetDescription></div>
            <GarageStatusCell view={row.view} />
            <GaragePauseButton garage={garage} admin onDone={onSaved} />
          </div>
        </SheetHeader>
        <div className="space-y-6 px-5 py-5">
          <Section icon={HeartPulse} title={t("Health")}>
            <GarageHealthIndicators garage={garage} models={row.models} />
            <dl className="grid grid-cols-2 gap-3"><Field label={t("Last gateway check")} value={date(garage.last_gateway_check_at)} /><Field label={t("Last heartbeat")} value={provider ? t("Not applicable") : date(garage.last_heartbeat_at)} /></dl>
          </Section>
          {garage.agent && <><Separator /><BridgeAgentSection agent={garage.agent} at={garage.agent_at ?? null} />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums text-muted-foreground">
              {garage.agent.machine?.gpu_util_pct != null && <span>{t("GPU utilisation")}: {garage.agent.machine.gpu_util_pct}%</span>}
              {garage.agent.machine?.gpu_power_w != null && <span>{t("GPU power")}: {garage.agent.machine.gpu_power_w} W{garage.agent.machine.gpu_temp_c != null && <> · {garage.agent.machine.gpu_temp_c} °C</>}</span>}
              {garage.agent.machine?.gpu_power_w == null && garage.agent.machine?.gpu_temp_c != null && <span>{t("GPU temperature")}: {garage.agent.machine.gpu_temp_c} °C</span>}
            </div>
          </>}
          {!provider && <AdminGarageEnergy id={garage.id} />}
          <AdminManagedModels garageId={garage.id} />
          <Separator />
          {!provider && <><Section icon={Rocket} title={t("Onboarding")}><GarageOnboardingSection garageId={garage.id} /></Section><Separator /></>}
          <Section icon={Server} title={t("Models")}>
            {row.models.length ? <GarageModelList garageName={garage.name} models={row.models} pending={pending} onToggle={onToggle} readOnly onAlias={provider ? onAlias : undefined} offline={garage.runtime_ok === false || garage.mesh_connected === false || garage.status === "offline" || garage.disabled} /> : <p className="text-sm text-muted-foreground">{t("No models reported.")}</p>}
            {row.models.map((model) => { const test = row.tests.get(`${garage.id}::${model.model}`); return test ? <div key={model.model} className="flex flex-wrap items-center gap-2 text-xs"><Badge variant={test.passed ? "success" : "danger"}>{test.passed ? t("Passed") : t("Failed")}</Badge><span className="font-mono">{model.canonical_model || model.model}</span>{test.tokens_per_second != null && <span className="tabular-nums text-muted-foreground">{test.tokens_per_second} tok/s</span>}{test.ttft_ms != null && <span className="tabular-nums text-muted-foreground">TTFT {test.ttft_ms} ms</span>}<ToolsTestBadge test={test} runtime={garage.runtime} /></div> : null; })}
          </Section>
          <Separator />
          <Section icon={Network} title={t("Connection")}>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Field label={t("Type")} value={t(provider ? "Endpoint" : "Tunnel")} /><Field label={t(provider ? "Endpoint host" : "Tunnel address")} value={provider ? (garage.endpoint_url ? new URL(garage.endpoint_url).host : "—") : garage.tunnel_ip} />{!provider && <Field label={t("Transport")} value={transportLabel(garage)} />}<Field label={t("API host override")} value={garage.api_host} /><Field label={t("Runtime")} value={garage.runtime ? runtimeLabel(garage.runtime) : "—"} /><Field label={t("Port")} value={garage.port} /><Field label={t("Registered")} value={date(garage.last_registered_at)} />{!provider && <Field label={t("Machine")} value={garage.machine_id ? <span>{garage.machine_hostname || "—"} <span className="font-mono text-muted-foreground">{shortMachineId(garage.machine_id)}</span></span> : null} />}</dl>
            {!provider && machineMismatch(garage) && <p className="rounded border border-warning-border bg-warning-surface p-2 text-xs text-warning-foreground">{t("Heartbeats come from another machine ({id}) than the one this garage was linked to.").replace("{id}", shortMachineId(garage.last_machine_id) ?? "")}</p>}
          </Section>
          <Separator />
          <Section icon={UserRound} title={t("Owner & terms")}><dl className="grid grid-cols-2 gap-3"><Field label={t("Operator")} value={row.operatorEmail || t("No owner")} /><Field label={t("Terms")} value={garage.terms_accepted_at ? `${garage.terms_version || "—"} · ${date(garage.terms_accepted_at)}${operatorTermsState(garage) === "old" ? ` · ${t("Old version")}` : ""}${garage.terms_accepted_via === "admin" ? ` · ${t("Recorded by admin")}${garage.terms_note ? `: ${garage.terms_note}` : ""}` : ""}` : t("Missing")} /></dl></Section>
          <Separator />
          <Section icon={MapPin} title={t("Location")}><GarageCountryCell garage={garage} changedRecently={row.changedRecently} onSaved={onSaved} /><dl className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Field label={t("Measured")} value={garage.measured_country} /><Field label={t("Declared")} value={garage.declared_country} /><Field label={t("Admin override")} value={garage.country_override} /><Field label={t("Public display")} value={garage.location_display} /></dl></Section>
          <Separator />
          <Section icon={Coins} title={t("Pricing")}><dl className="grid grid-cols-2 gap-3"><Field label={t("Pool · tokens in")} value={`${usd(garage.pool_input_cost_per_million ?? 0)} / 1M`} /><Field label={t("Pool · tokens out")} value={`${usd(garage.pool_output_cost_per_million ?? 0)} / 1M`} /><Field label={t("Specific garage · tokens in")} value={`${usd(garage.dedicated_input_cost_per_million ?? 0)} / 1M`} /><Field label={t("Specific garage · tokens out")} value={`${usd(garage.dedicated_output_cost_per_million ?? 0)} / 1M`} /></dl></Section>
          <Separator />
          <Section icon={Clock3} title={t("Revenue this month")}>
            <GarageEarningBuckets garageId={garage.id} />
            {row.revenue ? <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3"><Field label={t("Requests")} value={row.revenue.requests.toLocaleString()} /><Field label={t("Failures")} value={row.revenue.failures.toLocaleString()} /><Field label={t("Tokens in / out")} value={`${row.revenue.promptTokens.toLocaleString()} / ${row.revenue.completionTokens.toLocaleString()}`} /><Field label={t("Revenue") } value={usd(row.revenue.revenue)} /><Field label={t("Payable") } value={usd(row.revenue.payable)} /></dl> : <p className="text-sm text-muted-foreground">{t("No usage this month.")}</p>}
          </Section>
        </div>
      </SheetContent>
    </Sheet>
  );
};
const AdminManagedModels = ({ garageId }: { garageId: string }) => {
  const { byGarage, cancel, pending } = useManagedModels([garageId]);
  return <ManagedModelStatusList rows={byGarage.get(garageId) ?? []} busy={pending} onCancel={(model) => cancel({ garageId, model })} />;
};
