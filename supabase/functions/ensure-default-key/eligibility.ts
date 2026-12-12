export interface DefaultKeyCreditState {
  starterAmount: number;
  refused: boolean;
  budgetRemaining: number | null;
}

/** A default key is shown only after credit, or when credit is unavailable by design/refusal. */
export function defaultKeyCreditAllowed({ starterAmount, refused, budgetRemaining }: DefaultKeyCreditState): boolean {
  return refused || starterAmount === 0 || (budgetRemaining ?? 0) > 0;
}
