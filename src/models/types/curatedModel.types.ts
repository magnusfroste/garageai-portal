export interface CuratedModel {
  id: string;
  model_name: string | null;
  /** Admin block or automatic test, pause, or offer eligibility reason. */
  disabled_reason?: "admin" | "failed_test" | "paused" | "not_offered" | "not_routed" | null;
  provider: string;
  max_input_tokens: number | null;
  max_output_tokens: number | null;
  input_cost_per_million: number | null;
  output_cost_per_million: number | null;
  cache_read_cost_per_million?: number | null;
  mode: string | null;
  status: "healthy" | "unhealthy" | "unknown";
  enabled: boolean;
  is_default: boolean;
  /** Only set on the garageai/auto row: true when every routed entry supports tools. */
  supports_tools?: boolean | null;
  garage: string | null;
  garage_tier: string | null;
  huggingface_url: string | null;
  last_synced_at: string;
  created_at: string;
  updated_at: string;
}
