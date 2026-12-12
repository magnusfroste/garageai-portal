import { starterCreditRepository } from "@/data/repositories/starterCreditRepository";

export const starterCreditService = {
  status: () => starterCreditRepository.status(),
  claim: starterCreditRepository.claim,
  eligible: (claimedAt: string | null | undefined, amount: number) => claimedAt === null && Number.isFinite(amount) && amount > 0,
  canClaim: (claimedAt: string | null | undefined, amount: number, refused: boolean) => !refused && starterCreditService.eligible(claimedAt, amount),
};