export function defaultKeyDisplayAvailable(pathname: string, inlineSetup: boolean): boolean {
  if (pathname === "/dashboard/chat") return false;
  if (pathname === "/dashboard" && inlineSetup) return false;
  return true;
}

export function defaultKeyTimingAllowed(input: {
  settingsLoaded: boolean;
  starterAmount: number;
  refused: boolean;
  budgetRemaining: number | null | undefined;
}): boolean {
  return input.refused || (input.settingsLoaded && input.starterAmount === 0) || (input.budgetRemaining ?? 0) > 0;
}
