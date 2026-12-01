import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/hooks/useSession";
import { useSiteSettings } from "@/hooks/useSiteSettings";
import { starterCreditService } from "@/models/services/starterCreditService";

export function useStarterCredit() {
  const { session } = useSession();
  const { settings } = useSiteSettings();
  const queryClient = useQueryClient();
  const userId = session?.user.id;
  const queryKey = ["starter-credit", userId];
  const amount = Number(settings?.starting_credit_usd ?? 0);
  const status = useQuery({
    queryKey,
    queryFn: () => userId ? starterCreditService.status(userId) : Promise.resolve(null),
    enabled: !!userId && amount > 0,
  });
  const claim = useMutation({
    mutationFn: starterCreditService.claim,
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey }); },
  });
  return { amount, eligible: !!userId && starterCreditService.eligible(status.data?.starter_credit_claimed_at, amount), claim };
}