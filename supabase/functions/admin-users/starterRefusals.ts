export interface RefusalRow { user_id: string; reason: string; created_at: string }

/** Latest visible refusal per unclaimed account; callers also bound the query to seven days. */
export function latestUnclaimedRefusals(
  profiles: Array<{ id: string; starter_credit_claimed_at?: string | null }>,
  rows: RefusalRow[],
  now: number,
): Record<string, { reason: string; created_at: string }> {
  const claimed = new Set(profiles.filter(p => p.starter_credit_claimed_at).map(p => p.id));
  const cutoff = now - 7 * 24 * 60 * 60 * 1000;
  const result: Record<string, { reason: string; created_at: string }> = {};
  const sorted = [...rows].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  for (const row of sorted) {
    if (!claimed.has(row.user_id) && Date.parse(row.created_at) >= cutoff && !result[row.user_id]) {
      result[row.user_id] = { reason: row.reason, created_at: row.created_at };
    }
  }
  return result;
}
