export interface DefaultKeyCreditState {
  starterAmount: number;
  refused: boolean;
  budgetRemaining: number | null;
}

export function defaultKeyRefusalApplies(claimedAt: string | null, refused: boolean): boolean {
  return claimedAt === null && refused;
}

/** A default key is shown only after credit, or when credit is unavailable by design/refusal. */
export function defaultKeyCreditAllowed({ starterAmount, refused, budgetRemaining }: DefaultKeyCreditState): boolean {
  return refused || starterAmount === 0 || (budgetRemaining ?? 0) > 0;
}
