import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/hooks/useSession";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { starterCreditService } from "@/models/services/starterCreditService";

export function useStarterCredit() {
  const { session } = useSession();
  const { settings, isLoading: settingsLoading } = useSiteSettings();
  const queryClient = useQueryClient();
  const userId = session?.user.id;
  const queryKey = ["starter-credit", userId];
  const amount = Number(settings?.starting_credit_usd ?? 0);
  const status = useQuery({
    queryKey,
    queryFn: () => userId ? starterCreditService.status() : Promise.resolve(null),
    enabled: !!userId && amount > 0,
  });
  const claim = useMutation({
    mutationFn: starterCreditService.claim,
    onSettled: async () => { await queryClient.invalidateQueries({ queryKey }); },
  });
  const refusal = status.data?.refusal ?? null;
  return {
    amount,
    settingsLoading,
    status,
    refusal,
    refused: status.data?.refused ?? false,
    claimedAt: status.data?.starter_credit_claimed_at ?? null,
    eligible: !!userId && starterCreditService.canClaim(status.data?.starter_credit_claimed_at, amount, !!refusal),
    claim,
  };
}
