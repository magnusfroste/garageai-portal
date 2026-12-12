import { Badge } from "@/components/ui/badge";
import { isFreeModel } from "@/models/services/freeModel";
import { t } from "@/i18n";

export const FreeBadge = ({ input, output }: { input: number | null | undefined; output: number | null | undefined }) =>
  isFreeModel(input, output) ? <Badge variant="secondary" className="text-[10px]">{t("Free")}</Badge> : null;
