export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      announcements: {
        Row: {
          audience: string
          body: string
          created_at: string
          created_by: string
          ends_at: string | null
          id: string
          level: string
          link_text: string | null
          link_url: string | null
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          body: string
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          level?: string
          link_text?: string | null
          link_url?: string | null
          starts_at?: string
          title: string
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          created_by?: string
          ends_at?: string | null
          id?: string
          level?: string
          link_text?: string | null
          link_url?: string | null
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      api_keys: {
        Row: {
          created_at: string
          device_label: string | null
          expires_at: string | null
          id: string
          internal: boolean
          is_active: boolean
          key_last4: string | null
          key_value: string
          kind: string
          limit_reset: string | null
          limit_usd: number | null
          litellm_alias: string | null
          litellm_token: string | null
          metadata: Json | null
          models: string[] | null
          name: string
          revoked_at: string | null
          rpm: number | null
          trial_credits_usd: number | null
          updated_at: string | null
          used_credits_usd: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_label?: string | null
          expires_at?: string | null
          id?: string
          internal?: boolean
          is_active?: boolean
          key_last4?: string | null
          key_value: string
          kind?: string
          limit_reset?: string | null
          limit_usd?: number | null
          litellm_alias?: string | null
          litellm_token?: string | null
          metadata?: Json | null
          models?: string[] | null
          name: string
          revoked_at?: string | null
          rpm?: number | null
          trial_credits_usd?: number | null
          updated_at?: string | null
          used_credits_usd?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          device_label?: string | null
          expires_at?: string | null
          id?: string
          internal?: boolean
          is_active?: boolean
          key_last4?: string | null
          key_value?: string
          kind?: string
          limit_reset?: string | null
          limit_usd?: number | null
          litellm_alias?: string | null
          litellm_token?: string | null
          metadata?: Json | null
          models?: string[] | null
          name?: string
          revoked_at?: string | null
          rpm?: number | null
          trial_credits_usd?: number | null
          updated_at?: string | null
          used_credits_usd?: number | null
          user_id?: string
        }
        Relationships: []
      }
      auto_route: {
        Row: {
          created_at: string
          curated_model_id: string | null
          enabled: boolean
          id: string
          note: string | null
          pool_model: string | null
          position: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curated_model_id?: string | null
          enabled?: boolean
          id?: string
          note?: string | null
          pool_model?: string | null
          position: number
        }
        Update: {
          created_at?: string
          curated_model_id?: string | null
          enabled?: boolean
          id?: string
          note?: string | null
          pool_model?: string | null
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "auto_route_curated_model_id_fkey"
            columns: ["curated_model_id"]
            isOneToOne: true
            referencedRelation: "curated_models"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_links: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          arch: string | null
          bridge_version: string | null
          created_at: string
          credentials: Json | null
          device_code_hash: string
          entry: string | null
          expires_at: string
          garage_id: string | null
          gpu: string | null
          hostname: string | null
          id: string
          last_poll_at: string | null
          machine_id: string | null
          memory_gb: number | null
          models: NonNullable<Json>
          os: string | null
          picked_up_at: string | null
          requested_ip_country: string | null
          requested_ip_hash: string | null
          runtime: string | null
          status: string
          suggested_name: string | null
          transport: string
          user_code: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          arch?: string | null
          bridge_version?: string | null
          created_at?: string
          credentials?: Json | null
          device_code_hash: string
          entry?: string | null
          expires_at?: string
          garage_id?: string | null
          gpu?: string | null
          hostname?: string | null
          id?: string
          last_poll_at?: string | null
          machine_id?: string | null
          memory_gb?: number | null
          models?: NonNullable<Json>
          os?: string | null
          picked_up_at?: string | null
          requested_ip_country?: string | null
          requested_ip_hash?: string | null
          runtime?: string | null
          status?: string
          suggested_name?: string | null
          transport?: string
          user_code: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          arch?: string | null
          bridge_version?: string | null
          created_at?: string
          credentials?: Json | null
          device_code_hash?: string
          entry?: string | null
          expires_at?: string
          garage_id?: string | null
          gpu?: string | null
          hostname?: string | null
          id?: string
          last_poll_at?: string | null
          machine_id?: string | null
          memory_gb?: number | null
          models?: NonNullable<Json>
          os?: string | null
          picked_up_at?: string | null
          requested_ip_country?: string | null
          requested_ip_hash?: string | null
          runtime?: string | null
          status?: string
          suggested_name?: string | null
          transport?: string
          user_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "bridge_links_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_release_runs: {
        Row: {
          error_garages: string[]
          first_seen_at: string
          garages_seen: string[]
          last_error: string | null
          last_seen_at: string
          update_errors: number
          version: string
        }
        ComputedFields: never
        Insert: {
          error_garages?: string[]
          first_seen_at?: string
          garages_seen?: string[]
          last_error?: string | null
          last_seen_at?: string
          update_errors?: number
          version: string
        }
        Update: {
          error_garages?: string[]
          first_seen_at?: string
          garages_seen?: string[]
          last_error?: string | null
          last_seen_at?: string
          update_errors?: number
          version?: string
        }
        Relationships: []
      }
      buyer_first_requests: {
        Row: {
          first_request_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          first_request_at: string
          user_id: string
        }
        Update: {
          first_request_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "buyer_first_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          created_at: string
          id: string
          messages: NonNullable<Json>
          model: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          model?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages?: NonNullable<Json>
          model?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_payment_reversals: {
        Row: {
          charge_id: string
          charged_minor: number
          disputed_minor: number
          refunded_minor: number
          reversed_credits: number
          session_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          charge_id: string
          charged_minor: number
          disputed_minor?: number
          refunded_minor?: number
          reversed_credits?: number
          session_id: string
          updated_at?: string
        }
        Update: {
          charge_id?: string
          charged_minor?: number
          disputed_minor?: number
          refunded_minor?: number
          reversed_credits?: number
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credit_payment_reversals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: true
            referencedRelation: "credit_transactions"
            referencedColumns: ["stripe_session_id"]
          },
        ]
      }
      credit_transactions: {
        Row: {
          amount_usd: number
          created_at: string
          credits_added: number
          id: string
          original_session_id: string | null
          reason: string | null
          stripe_charge_id: string | null
          stripe_event_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd: number
          created_at?: string
          credits_added: number
          id?: string
          original_session_id?: string | null
          reason?: string | null
          stripe_charge_id?: string | null
          stripe_event_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount_usd?: number
          created_at?: string
          credits_added?: number
          id?: string
          original_session_id?: string | null
          reason?: string | null
          stripe_charge_id?: string | null
          stripe_event_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      curated_models: {
        Row: {
          cache_read_cost_per_million: number | null
          created_at: string
          disabled_reason: string | null
          download_bytes: number | null
          enabled: boolean
          garage: string | null
          garage_tier: string | null
          huggingface_url: string | null
          id: string
          input_cost_per_million: number | null
          is_default: boolean
          last_synced_at: string
          max_input_tokens: number | null
          max_output_tokens: number | null
          mode: string | null
          model_name: string | null
          ollama_tag: string | null
          output_cost_per_million: number | null
          provider: string
          size_checked_at: string | null
          status: string
          supports_tools: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cache_read_cost_per_million?: number | null
          created_at?: string
          disabled_reason?: string | null
          download_bytes?: number | null
          enabled?: boolean
          garage?: string | null
          garage_tier?: string | null
          huggingface_url?: string | null
          id: string
          input_cost_per_million?: number | null
          is_default?: boolean
          last_synced_at?: string
          max_input_tokens?: number | null
          max_output_tokens?: number | null
          mode?: string | null
          model_name?: string | null
          ollama_tag?: string | null
          output_cost_per_million?: number | null
          provider?: string
          size_checked_at?: string | null
          status?: string
          supports_tools?: boolean | null
          updated_at?: string
        }
        Update: {
          cache_read_cost_per_million?: number | null
          created_at?: string
          disabled_reason?: string | null
          download_bytes?: number | null
          enabled?: boolean
          garage?: string | null
          garage_tier?: string | null
          huggingface_url?: string | null
          id?: string
          input_cost_per_million?: number | null
          is_default?: boolean
          last_synced_at?: string
          max_input_tokens?: number | null
          max_output_tokens?: number | null
          mode?: string | null
          model_name?: string | null
          ollama_tag?: string | null
          output_cost_per_million?: number | null
          provider?: string
          size_checked_at?: string | null
          status?: string
          supports_tools?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      customer_garage_model_stats_hourly: {
        Row: {
          api_keys: string[]
          cached_prompt_tokens: number
          cached_spend_usd: number
          completion_tokens: number
          dedicated_completion_tokens: number
          dedicated_prompt_tokens: number
          failures: number
          garage_id: string
          garage_name: string | null
          hour: string
          input_spend_usd: number
          model: string
          output_spend_usd: number
          own_requests: number
          own_spend_usd: number
          payable_requests: number
          payable_spend_usd: number
          prompt_tokens: number
          requests: number
          spend_usd: number
          trial_requests: number
          trial_spend_usd: number
        }
        ComputedFields: never
        Insert: {
          api_keys?: string[]
          cached_prompt_tokens?: number
          cached_spend_usd?: number
          completion_tokens?: number
          dedicated_completion_tokens?: number
          dedicated_prompt_tokens?: number
          failures?: number
          garage_id: string
          garage_name?: string | null
          hour: string
          input_spend_usd?: number
          model: string
          output_spend_usd?: number
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          trial_requests?: number
          trial_spend_usd?: number
        }
        Update: {
          api_keys?: string[]
          cached_prompt_tokens?: number
          cached_spend_usd?: number
          completion_tokens?: number
          dedicated_completion_tokens?: number
          dedicated_prompt_tokens?: number
          failures?: number
          garage_id?: string
          garage_name?: string | null
          hour?: string
          input_spend_usd?: number
          model?: string
          output_spend_usd?: number
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          trial_requests?: number
          trial_spend_usd?: number
        }
        Relationships: []
      }
      customer_garage_request_stats_hourly: {
        Row: {
          buyer_users: string[]
          completion_tokens: number
          failures: number
          garage_id: string
          garage_name: string | null
          hour: string
          last_request_at: string | null
          own_requests: number
          own_spend_usd: number
          payable_requests: number
          payable_spend_usd: number
          prompt_tokens: number
          requests: number
          spend_usd: number
          tokens_per_second_p50: number | null
          trial_requests: number
          trial_spend_usd: number
          ttft_ms_p50: number | null
        }
        ComputedFields: never
        Insert: {
          buyer_users?: string[]
          completion_tokens?: number
          failures?: number
          garage_id: string
          garage_name?: string | null
          hour: string
          last_request_at?: string | null
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          tokens_per_second_p50?: number | null
          trial_requests?: number
          trial_spend_usd?: number
          ttft_ms_p50?: number | null
        }
        Update: {
          buyer_users?: string[]
          completion_tokens?: number
          failures?: number
          garage_id?: string
          garage_name?: string | null
          hour?: string
          last_request_at?: string | null
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          tokens_per_second_p50?: number | null
          trial_requests?: number
          trial_spend_usd?: number
          ttft_ms_p50?: number | null
        }
        Relationships: []
      }
      customer_key_events: {
        Row: {
          action: string
          at: string
          changed_fields: string[]
          id: string
          key_hash: string | null
          management_key_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          changed_fields?: string[]
          id?: string
          key_hash?: string | null
          management_key_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          at?: string
          changed_fields?: string[]
          id?: string
          key_hash?: string | null
          management_key_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_key_events_management_key_id_fkey"
            columns: ["management_key_id"]
            isOneToOne: false
            referencedRelation: "management_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_key_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_country_history: {
        Row: {
          country: string
          garage_id: string
          id: number
          seen_at: string
        }
        ComputedFields: never
        Insert: {
          country: string
          garage_id: string
          id?: number
          seen_at?: string
        }
        Update: {
          country?: string
          garage_id?: string
          id?: number
          seen_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_country_history_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_energy_daily: {
        Row: {
          busy_wh: number | null
          day: string
          efficiency_tokens: number
          efficiency_wh: number
          garage_id: string
          in_tokens: number | null
          model: string
          out_tokens: number | null
          source: string
          tokens_per_kwh: number | null
          wh: number | null
        }
        ComputedFields: never
        Insert: {
          busy_wh?: number | null
          day: string
          efficiency_tokens?: number
          efficiency_wh?: number
          garage_id: string
          in_tokens?: number | null
          model?: string
          out_tokens?: number | null
          source?: string
          tokens_per_kwh?: never
          wh?: number | null
        }
        Update: {
          busy_wh?: number | null
          day?: string
          efficiency_tokens?: number
          efficiency_wh?: number
          garage_id?: string
          in_tokens?: number | null
          model?: string
          out_tokens?: number | null
          source?: string
          tokens_per_kwh?: never
          wh?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_energy_daily_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_energy_windows: {
        Row: {
          at: string
          busy_wh: number | null
          garage_id: string
          in_tokens: number | null
          models: NonNullable<Json>
          out_tokens: number | null
          source: string | null
          wh: number | null
          window_min: number | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          busy_wh?: number | null
          garage_id: string
          in_tokens?: number | null
          models?: NonNullable<Json>
          out_tokens?: number | null
          source?: string | null
          wh?: number | null
          window_min?: number | null
        }
        Update: {
          at?: string
          busy_wh?: number | null
          garage_id?: string
          in_tokens?: number | null
          models?: NonNullable<Json>
          out_tokens?: number | null
          source?: string | null
          wh?: number | null
          window_min?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_energy_windows_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_managed_models: {
        Row: {
          action: string
          by: string
          completed_mb: number | null
          error: string | null
          garage_id: string
          model: string
          reported_at: string | null
          requested_at: string
          status: string
          total_mb: number | null
        }
        ComputedFields: never
        Insert: {
          action: string
          by: string
          completed_mb?: number | null
          error?: string | null
          garage_id: string
          model: string
          reported_at?: string | null
          requested_at?: string
          status?: string
          total_mb?: number | null
        }
        Update: {
          action?: string
          by?: string
          completed_mb?: number | null
          error?: string | null
          garage_id?: string
          model?: string
          reported_at?: string | null
          requested_at?: string
          status?: string
          total_mb?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_managed_models_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_model_failures: {
        Row: {
          consecutive_failures: number
          garage_id: string
          model: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consecutive_failures?: number
          garage_id: string
          model: string
          updated_at?: string
        }
        Update: {
          consecutive_failures?: number
          garage_id?: string
          model?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_model_failures_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_model_memory: {
        Row: {
          dedicated_cache_read_cost_per_million: number | null
          dedicated_input_cost_per_million: number | null
          dedicated_output_cost_per_million: number | null
          garage_id: string
          model: string
          offered: boolean
          pool_cache_read_cost_per_million: number | null
          pool_input_cost_per_million: number | null
          pool_output_cost_per_million: number | null
          removed_at: string
        }
        ComputedFields: never
        Insert: {
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number | null
          dedicated_output_cost_per_million?: number | null
          garage_id: string
          model: string
          offered: boolean
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number | null
          pool_output_cost_per_million?: number | null
          removed_at?: string
        }
        Update: {
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number | null
          dedicated_output_cost_per_million?: number | null
          garage_id?: string
          model?: string
          offered?: boolean
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number | null
          pool_output_cost_per_million?: number | null
          removed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_model_memory_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_model_stats_hourly: {
        Row: {
          api_keys: string[]
          cached_prompt_tokens: number
          cached_spend_usd: number
          completion_tokens: number
          dedicated_completion_tokens: number
          dedicated_prompt_tokens: number
          failures: number
          garage_id: string
          garage_name: string | null
          hour: string
          input_spend_usd: number
          model: string
          output_spend_usd: number
          own_requests: number
          own_spend_usd: number
          payable_requests: number
          payable_spend_usd: number
          prompt_tokens: number
          requests: number
          spend_usd: number
          trial_requests: number
          trial_spend_usd: number
        }
        ComputedFields: never
        Insert: {
          api_keys?: string[]
          cached_prompt_tokens?: number
          cached_spend_usd?: number
          completion_tokens?: number
          dedicated_completion_tokens?: number
          dedicated_prompt_tokens?: number
          failures?: number
          garage_id: string
          garage_name?: string | null
          hour: string
          input_spend_usd?: number
          model: string
          output_spend_usd?: number
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          trial_requests?: number
          trial_spend_usd?: number
        }
        Update: {
          api_keys?: string[]
          cached_prompt_tokens?: number
          cached_spend_usd?: number
          completion_tokens?: number
          dedicated_completion_tokens?: number
          dedicated_prompt_tokens?: number
          failures?: number
          garage_id?: string
          garage_name?: string | null
          hour?: string
          input_spend_usd?: number
          model?: string
          output_spend_usd?: number
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          trial_requests?: number
          trial_spend_usd?: number
        }
        Relationships: []
      }
      garage_model_tests: {
        Row: {
          duration_ms: number | null
          error: string | null
          garage_id: string
          http_status: number | null
          id: string
          inconclusive: boolean
          instruction_followed: boolean | null
          model: string
          output_tokens: number | null
          passed: boolean
          supports_tools: boolean | null
          tested_at: string
          tokens_per_second: number | null
          tools_error: string | null
          ttft_ms: number | null
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          error?: string | null
          garage_id: string
          http_status?: number | null
          id?: string
          inconclusive?: boolean
          instruction_followed?: boolean | null
          model: string
          output_tokens?: number | null
          passed: boolean
          supports_tools?: boolean | null
          tested_at?: string
          tokens_per_second?: number | null
          tools_error?: string | null
          ttft_ms?: number | null
        }
        Update: {
          duration_ms?: number | null
          error?: string | null
          garage_id?: string
          http_status?: number | null
          id?: string
          inconclusive?: boolean
          instruction_followed?: boolean | null
          model?: string
          output_tokens?: number | null
          passed?: boolean
          supports_tools?: boolean | null
          tested_at?: string
          tokens_per_second?: number | null
          tools_error?: string | null
          ttft_ms?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_model_tests_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_models: {
        Row: {
          canonical_model: string
          canonical_source: string
          context_length: number | null
          dedicated_cache_read_cost_per_million: number | null
          dedicated_input_cost_per_million: number | null
          dedicated_output_cost_per_million: number | null
          garage_id: string
          installed: boolean
          missing_heartbeats: number
          model: string
          offered: boolean
          paused_at: string | null
          pool_cache_read_cost_per_million: number | null
          pool_input_cost_per_million: number | null
          pool_output_cost_per_million: number | null
          private: boolean
          quantization: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_model?: string
          canonical_source?: string
          context_length?: number | null
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number | null
          dedicated_output_cost_per_million?: number | null
          garage_id: string
          installed?: boolean
          missing_heartbeats?: number
          model: string
          offered?: boolean
          paused_at?: string | null
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number | null
          pool_output_cost_per_million?: number | null
          private?: boolean
          quantization?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          canonical_model?: string
          canonical_source?: string
          context_length?: number | null
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number | null
          dedicated_output_cost_per_million?: number | null
          garage_id?: string
          installed?: boolean
          missing_heartbeats?: number
          model?: string
          offered?: boolean
          paused_at?: string | null
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number | null
          pool_output_cost_per_million?: number | null
          private?: boolean
          quantization?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_models_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_price_history: {
        Row: {
          changed_by: string | null
          effective_from: string
          garage_id: string
          garage_name: string | null
          id: string
          prices: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          effective_from?: string
          garage_id: string
          garage_name?: string | null
          id?: string
          prices: NonNullable<Json>
        }
        Update: {
          changed_by?: string | null
          effective_from?: string
          garage_id?: string
          garage_name?: string | null
          id?: string
          prices?: NonNullable<Json>
        }
        Relationships: []
      }
      garage_region_events: {
        Row: {
          actor_id: string
          created_at: string
          garage_id: string
          id: string
          previous_region: string | null
          region: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          garage_id: string
          id?: string
          previous_region?: string | null
          region?: string | null
        }
        Update: {
          actor_id?: string
          created_at?: string
          garage_id?: string
          id?: string
          previous_region?: string | null
          region?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_region_events_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_request_stats_hourly: {
        Row: {
          buyer_users: string[]
          completion_tokens: number
          failures: number
          garage_id: string
          garage_name: string | null
          hour: string
          last_request_at: string | null
          own_requests: number
          own_spend_usd: number
          payable_requests: number
          payable_spend_usd: number
          prompt_tokens: number
          requests: number
          spend_usd: number
          tokens_per_second_p50: number | null
          trial_requests: number
          trial_spend_usd: number
          ttft_ms_p50: number | null
        }
        ComputedFields: never
        Insert: {
          buyer_users?: string[]
          completion_tokens?: number
          failures?: number
          garage_id: string
          garage_name?: string | null
          hour: string
          last_request_at?: string | null
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          tokens_per_second_p50?: number | null
          trial_requests?: number
          trial_spend_usd?: number
          ttft_ms_p50?: number | null
        }
        Update: {
          buyer_users?: string[]
          completion_tokens?: number
          failures?: number
          garage_id?: string
          garage_name?: string | null
          hour?: string
          last_request_at?: string | null
          own_requests?: number
          own_spend_usd?: number
          payable_requests?: number
          payable_spend_usd?: number
          prompt_tokens?: number
          requests?: number
          spend_usd?: number
          tokens_per_second_p50?: number | null
          trial_requests?: number
          trial_spend_usd?: number
          ttft_ms_p50?: number | null
        }
        Relationships: []
      }
      garage_runtime_secrets: {
        Row: {
          garage_id: string
          runtime_api_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          garage_id: string
          runtime_api_key?: string | null
          updated_at?: string
        }
        Update: {
          garage_id?: string
          runtime_api_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_runtime_secrets_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: true
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_smart_events: {
        Row: {
          action: string
          created_at: string
          day: string
          email_sent_at: string | null
          garage_id: string
          id: string
          model: string
          operator_id: string
          reason: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          day?: string
          email_sent_at?: string | null
          garage_id: string
          id?: string
          model: string
          operator_id: string
          reason: NonNullable<Json>
        }
        Update: {
          action?: string
          created_at?: string
          day?: string
          email_sent_at?: string | null
          garage_id?: string
          id?: string
          model?: string
          operator_id?: string
          reason?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "garage_smart_events_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garage_smart_events_operator_id_fkey"
            columns: ["operator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_status_samples: {
        Row: {
          garage_id: string
          id: number
          online: boolean
          reason: string | null
          sampled_at: string
        }
        ComputedFields: never
        Insert: {
          garage_id: string
          id?: never
          online: boolean
          reason?: string | null
          sampled_at?: string
        }
        Update: {
          garage_id?: string
          id?: never
          online?: boolean
          reason?: string | null
          sampled_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_status_samples_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_status_summary: {
        Row: {
          first_online_at: string | null
          first_sampled_at: string
          garage_id: string
          last_online_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          first_online_at?: string | null
          first_sampled_at: string
          garage_id: string
          last_online_at?: string | null
          updated_at?: string
        }
        Update: {
          first_online_at?: string | null
          first_sampled_at?: string
          garage_id?: string
          last_online_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_status_summary_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: true
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_terms_events: {
        Row: {
          accepted_at: string | null
          action: string
          actor_id: string
          created_at: string
          garage_id: string
          id: string
          note: string | null
          terms_version: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          action: string
          actor_id: string
          created_at?: string
          garage_id: string
          id?: string
          note?: string | null
          terms_version?: string | null
        }
        Update: {
          accepted_at?: string | null
          action?: string
          actor_id?: string
          created_at?: string
          garage_id?: string
          id?: string
          note?: string | null
          terms_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garage_terms_events_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garage_tokens: {
        Row: {
          created_at: string | null
          garage_id: string
          id: string
          relink: boolean
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          garage_id: string
          id?: string
          relink?: boolean
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          created_at?: string | null
          garage_id?: string
          id?: string
          relink?: boolean
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "garage_tokens_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      garages: {
        Row: {
          agent: Json | null
          agent_at: string | null
          agent_nodes: Json | null
          agent_state: Json | null
          api_host: string | null
          canary: boolean
          connection_type: string
          country_override: string | null
          created_at: string
          declared_country: string | null
          dedicated_cache_read_cost_per_million: number | null
          dedicated_input_cost_per_million: number
          dedicated_output_cost_per_million: number
          disabled: boolean
          display_name: string | null
          endpoint_url: string | null
          first_models_at: string | null
          id: string
          last_gateway_check_at: string | null
          last_heartbeat_at: string | null
          last_machine_id: string | null
          last_registered_at: string | null
          location_display: string
          machine_hostname: string | null
          machine_id: string | null
          measured_country: string | null
          measured_country_at: string | null
          mesh_connected: boolean | null
          mesh_ip: string | null
          models: string[]
          name: string
          netbird_peer_id: string | null
          offer_page_seen_at: string | null
          operator_id: string | null
          paused_at: string | null
          paused_by_admin: boolean
          paused_reason: string | null
          pool_cache_read_cost_per_million: number | null
          pool_input_cost_per_million: number
          pool_output_cost_per_million: number
          port: number | null
          provider_region: string | null
          provider_region_at: string | null
          provider_region_by: string | null
          runtime: string | null
          runtime_error: string | null
          runtime_models: string[]
          runtime_ok: boolean | null
          smart: boolean
          smart_changed_at: string | null
          smart_changed_by: string | null
          smart_disk_gb: number
          status: string
          terms_accepted_at: string | null
          terms_accepted_by: string | null
          terms_accepted_via: string | null
          terms_note: string | null
          terms_version: string | null
          transport: string
          tunnel_assigned_at: string | null
          tunnel_ip: string | null
          tunnel_public_key: string | null
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          agent?: Json | null
          agent_at?: string | null
          agent_nodes?: Json | null
          agent_state?: Json | null
          api_host?: string | null
          canary?: boolean
          connection_type?: string
          country_override?: string | null
          created_at?: string
          declared_country?: string | null
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number
          dedicated_output_cost_per_million?: number
          disabled?: boolean
          display_name?: string | null
          endpoint_url?: string | null
          first_models_at?: string | null
          id?: string
          last_gateway_check_at?: string | null
          last_heartbeat_at?: string | null
          last_machine_id?: string | null
          last_registered_at?: string | null
          location_display?: string
          machine_hostname?: string | null
          machine_id?: string | null
          measured_country?: string | null
          measured_country_at?: string | null
          mesh_connected?: boolean | null
          mesh_ip?: string | null
          models?: string[]
          name: string
          netbird_peer_id?: string | null
          offer_page_seen_at?: string | null
          operator_id?: string | null
          paused_at?: string | null
          paused_by_admin?: boolean
          paused_reason?: string | null
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number
          pool_output_cost_per_million?: number
          port?: number | null
          provider_region?: string | null
          provider_region_at?: string | null
          provider_region_by?: string | null
          runtime?: string | null
          runtime_error?: string | null
          runtime_models?: string[]
          runtime_ok?: boolean | null
          smart?: boolean
          smart_changed_at?: string | null
          smart_changed_by?: string | null
          smart_disk_gb?: number
          status?: string
          terms_accepted_at?: string | null
          terms_accepted_by?: string | null
          terms_accepted_via?: string | null
          terms_note?: string | null
          terms_version?: string | null
          transport?: string
          tunnel_assigned_at?: string | null
          tunnel_ip?: string | null
          tunnel_public_key?: string | null
          updated_at?: string
          visibility?: string
        }
        Update: {
          agent?: Json | null
          agent_at?: string | null
          agent_nodes?: Json | null
          agent_state?: Json | null
          api_host?: string | null
          canary?: boolean
          connection_type?: string
          country_override?: string | null
          created_at?: string
          declared_country?: string | null
          dedicated_cache_read_cost_per_million?: number | null
          dedicated_input_cost_per_million?: number
          dedicated_output_cost_per_million?: number
          disabled?: boolean
          display_name?: string | null
          endpoint_url?: string | null
          first_models_at?: string | null
          id?: string
          last_gateway_check_at?: string | null
          last_heartbeat_at?: string | null
          last_machine_id?: string | null
          last_registered_at?: string | null
          location_display?: string
          machine_hostname?: string | null
          machine_id?: string | null
          measured_country?: string | null
          measured_country_at?: string | null
          mesh_connected?: boolean | null
          mesh_ip?: string | null
          models?: string[]
          name?: string
          netbird_peer_id?: string | null
          offer_page_seen_at?: string | null
          operator_id?: string | null
          paused_at?: string | null
          paused_by_admin?: boolean
          paused_reason?: string | null
          pool_cache_read_cost_per_million?: number | null
          pool_input_cost_per_million?: number
          pool_output_cost_per_million?: number
          port?: number | null
          provider_region?: string | null
          provider_region_at?: string | null
          provider_region_by?: string | null
          runtime?: string | null
          runtime_error?: string | null
          runtime_models?: string[]
          runtime_ok?: boolean | null
          smart?: boolean
          smart_changed_at?: string | null
          smart_changed_by?: string | null
          smart_disk_gb?: number
          status?: string
          terms_accepted_at?: string | null
          terms_accepted_by?: string | null
          terms_accepted_via?: string | null
          terms_note?: string | null
          terms_version?: string | null
          transport?: string
          tunnel_assigned_at?: string | null
          tunnel_ip?: string | null
          tunnel_public_key?: string | null
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      gateway_key_records: {
        Row: {
          alias: string | null
          checked_at: string
          fingerprint: string
          internal: boolean
        }
        ComputedFields: never
        Insert: {
          alias?: string | null
          checked_at?: string
          fingerprint: string
          internal?: boolean
        }
        Update: {
          alias?: string | null
          checked_at?: string
          fingerprint?: string
          internal?: boolean
        }
        Relationships: []
      }
      ingest_cursors: {
        Row: {
          last_request_id: string | null
          last_row_at: string | null
          name: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          last_request_id?: string | null
          last_row_at?: string | null
          name: string
          updated_at?: string
          value: string
        }
        Update: {
          last_request_id?: string | null
          last_row_at?: string | null
          name?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      internal_model_stats_hourly: {
        Row: {
          garage_id: string
          hour: string
          model: string
          requests: number
          spend_usd: number
          tokens: number
        }
        ComputedFields: never
        Insert: {
          garage_id: string
          hour: string
          model: string
          requests?: number
          spend_usd?: number
          tokens?: number
        }
        Update: {
          garage_id?: string
          hour?: string
          model?: string
          requests?: number
          spend_usd?: number
          tokens?: number
        }
        Relationships: []
      }
      internal_secrets: {
        Row: {
          created_at: string
          name: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          value: string
        }
        Update: {
          created_at?: string
          name?: string
          value?: string
        }
        Relationships: []
      }
      mail_delivery_state: {
        Row: {
          recent_sent: string[]
          sent_events: NonNullable<Json>
          total_sent: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          recent_sent?: string[]
          sent_events?: NonNullable<Json>
          total_sent?: number
          user_id: string
        }
        Update: {
          recent_sent?: string[]
          sent_events?: NonNullable<Json>
          total_sent?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_delivery_state_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_log: {
        Row: {
          created_at: string
          error: string | null
          event_ref: string
          id: string
          mode: string
          provider: string | null
          provider_message_id: string | null
          status: string
          template_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          event_ref?: string
          id?: string
          mode: string
          provider?: string | null
          provider_message_id?: string | null
          status: string
          template_key: string
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          event_ref?: string
          id?: string
          mode?: string
          provider?: string | null
          provider_message_id?: string | null
          status?: string
          template_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mail_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      mail_templates: {
        Row: {
          body_en: string
          body_sv: string
          enabled: boolean
          key: string
          kind: string
          subject_en: string
          subject_sv: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_sv: string
          enabled?: boolean
          key: string
          kind?: string
          subject_en: string
          subject_sv: string
          updated_at?: string
        }
        Update: {
          body_en?: string
          body_sv?: string
          enabled?: boolean
          key?: string
          kind?: string
          subject_en?: string
          subject_sv?: string
          updated_at?: string
        }
        Relationships: []
      }
      mail_worker_lock: {
        Row: {
          owner: string
          singleton: boolean
          until_at: string
        }
        ComputedFields: never
        Insert: {
          owner: string
          singleton?: boolean
          until_at: string
        }
        Update: {
          owner?: string
          singleton?: boolean
          until_at?: string
        }
        Relationships: []
      }
      management_keys: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          key_hash: string
          key_last4: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          user_id: string
          window_count: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash: string
          key_last4: string
          last_used_at?: string | null
          name: string
          revoked_at?: string | null
          user_id: string
          window_count?: number
          window_start?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          key_hash?: string
          key_last4?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          user_id?: string
          window_count?: number
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "management_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      market_prices: {
        Row: {
          fetched_at: string
          input_per_m: number
          model_id: string
          output_per_m: number
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string
          input_per_m: number
          model_id: string
          output_per_m: number
        }
        Update: {
          fetched_at?: string
          input_per_m?: number
          model_id?: string
          output_per_m?: number
        }
        Relationships: []
      }
      onboarding_events: {
        Row: {
          arch: string | null
          created_at: string
          garage_id: string
          gpu: string | null
          id: string
          machine_id: string | null
          memory_gb: string | null
          message: string | null
          node_name: string | null
          os: string | null
          port: string | null
          profile: Json | null
          runtime: string | null
          script_version: string | null
          status: string
          step: string
        }
        ComputedFields: never
        Insert: {
          arch?: string | null
          created_at?: string
          garage_id: string
          gpu?: string | null
          id?: string
          machine_id?: string | null
          memory_gb?: string | null
          message?: string | null
          node_name?: string | null
          os?: string | null
          port?: string | null
          profile?: Json | null
          runtime?: string | null
          script_version?: string | null
          status: string
          step: string
        }
        Update: {
          arch?: string | null
          created_at?: string
          garage_id?: string
          gpu?: string | null
          id?: string
          machine_id?: string | null
          memory_gb?: string | null
          message?: string | null
          node_name?: string | null
          os?: string | null
          port?: string | null
          profile?: Json | null
          runtime?: string | null
          script_version?: string | null
          status?: string
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_events_garage_id_fkey"
            columns: ["garage_id"]
            isOneToOne: false
            referencedRelation: "garages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          chat_sync: boolean
          chat_sync_answered_at: string | null
          company: string | null
          connect_page_seen_at: string | null
          created_at: string
          default_key_at: string | null
          email: string
          first_goal: string | null
          first_goal_asked: boolean
          first_goal_at: string | null
          full_name: string | null
          id: string
          litellm_user_id: string | null
          mail_language: string
          mail_opt_out_at: string | null
          mail_test: boolean
          onboarding_done: boolean
          preferred_language: string
          purchased_credits_usd: number
          signup_intent: string | null
          starter_credit_claimed_at: string | null
          starting_credit_usd: number
          terms_accepted_at: string | null
          terms_notice_dismissed_version: string | null
          terms_version: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          chat_sync?: boolean
          chat_sync_answered_at?: string | null
          company?: string | null
          connect_page_seen_at?: string | null
          created_at?: string
          default_key_at?: string | null
          email: string
          first_goal?: string | null
          first_goal_asked?: boolean
          first_goal_at?: string | null
          full_name?: string | null
          id: string
          litellm_user_id?: string | null
          mail_language?: string
          mail_opt_out_at?: string | null
          mail_test?: boolean
          onboarding_done?: boolean
          preferred_language?: string
          purchased_credits_usd?: number
          signup_intent?: string | null
          starter_credit_claimed_at?: string | null
          starting_credit_usd?: number
          terms_accepted_at?: string | null
          terms_notice_dismissed_version?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Update: {
          chat_sync?: boolean
          chat_sync_answered_at?: string | null
          company?: string | null
          connect_page_seen_at?: string | null
          created_at?: string
          default_key_at?: string | null
          email?: string
          first_goal?: string | null
          first_goal_asked?: boolean
          first_goal_at?: string | null
          full_name?: string | null
          id?: string
          litellm_user_id?: string | null
          mail_language?: string
          mail_opt_out_at?: string | null
          mail_test?: boolean
          onboarding_done?: boolean
          preferred_language?: string
          purchased_credits_usd?: number
          signup_intent?: string | null
          starter_credit_claimed_at?: string | null
          starting_credit_usd?: number
          terms_accepted_at?: string | null
          terms_notice_dismissed_version?: string | null
          terms_version?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      signup_welcome_notices: {
        Row: {
          event_id: string
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          event_id?: string
          sent_at?: string | null
          user_id: string
        }
        Update: {
          event_id?: string
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "signup_welcome_notices_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      starter_credit_attempts: {
        Row: {
          attempted_at: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string[]
          user_id: string
        }
        Update: {
          attempted_at?: string[]
          user_id?: string
        }
        Relationships: []
      }
      starter_credit_ip_claims: {
        Row: {
          claimed_at: string
          ip_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          ip_hash: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          ip_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      starter_credit_refusals: {
        Row: {
          created_at: string
          id: number
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: number
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: number
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          body: string
          context: Json | null
          created_at: string
          id: string
          sender: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          context?: Json | null
          created_at?: string
          id?: string
          sender: string
          thread_id: string
        }
        Update: {
          body?: string
          context?: Json | null
          created_at?: string
          id?: string
          sender?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "support_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      support_prompt_days: {
        Row: {
          day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day?: string
          user_id: string
        }
        Update: {
          day?: string
          user_id?: string
        }
        Relationships: []
      }
      support_threads: {
        Row: {
          admin_read_at: string | null
          closed_at: string | null
          created_at: string
          id: string
          last_admin_message_at: string | null
          last_user_message_at: string | null
          status: string
          tag: string
          user_id: string
          user_read_at: string | null
        }
        ComputedFields: never
        Insert: {
          admin_read_at?: string | null
          closed_at?: string | null
          created_at?: string
          id?: string
          last_admin_message_at?: string | null
          last_user_message_at?: string | null
          status?: string
          tag?: string
          user_id: string
          user_read_at?: string | null
        }
        Update: {
          admin_read_at?: string | null
          closed_at?: string | null
          created_at?: string
          id?: string
          last_admin_message_at?: string | null
          last_user_message_at?: string | null
          status?: string
          tag?: string
          user_id?: string
          user_read_at?: string | null
        }
        Relationships: []
      }
      token_usage: {
        Row: {
          api_key_id: string
          cost_usd: number
          id: string
          model: string | null
          timestamp: string
          tokens_used: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_key_id: string
          cost_usd: number
          id?: string
          model?: string | null
          timestamp?: string
          tokens_used: number
          user_id: string
        }
        Update: {
          api_key_id?: string
          cost_usd?: number
          id?: string
          model?: string | null
          timestamp?: string
          tokens_used?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "token_usage_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_account_terms: { Args: { _version: string }; Returns: undefined }
      account_terms_valid: {
        Args: { _at?: string; _version: string }
        Returns: boolean
      }
      account_terms_version: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      apply_credit_reversal: {
        Args: {
          _charge_id: string
          _charged_minor: number
          _disputed_minor: number
          _event_id: string
          _reason: string
          _refunded_minor: number
          _session_id: string
        }
        Returns: {
          already_processed: boolean
          credits_delta: number
          user_id: string
        }[]
      }
      apply_managed_model_cancel: {
        Args: { _garage_id: string; _model: string }
        Returns: undefined
      }
      apply_managed_model_request: {
        Args: {
          _action: string
          _by: string
          _garage_id: string
          _model: string
        }
        Returns: undefined
      }
      apply_smart_model_change: {
        Args: {
          _action: string
          _garage_id: string
          _model: string
          _reason: Json
        }
        Returns: string
      }
      cancel_managed_model: {
        Args: { _garage_id: string; _model: string }
        Returns: undefined
      }
      claim_checkout_credits: {
        Args: { p_credits: number; p_session_id: string; p_user_id: string }
        Returns: {
          already_processed: boolean
          credits_added: number
          total_budget: number
        }[]
      }
      claim_starter_credit: {
        Args: { p_user_id: string }
        Returns: {
          chat_sync: boolean
          chat_sync_answered_at: string | null
          company: string | null
          connect_page_seen_at: string | null
          created_at: string
          default_key_at: string | null
          email: string
          first_goal: string | null
          first_goal_asked: boolean
          first_goal_at: string | null
          full_name: string | null
          id: string
          litellm_user_id: string | null
          mail_language: string
          mail_opt_out_at: string | null
          mail_test: boolean
          onboarding_done: boolean
          preferred_language: string
          purchased_credits_usd: number
          signup_intent: string | null
          starter_credit_claimed_at: string | null
          starting_credit_usd: number
          terms_accepted_at: string | null
          terms_notice_dismissed_version: string | null
          terms_version: string | null
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "profiles"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      dismiss_account_terms_notice: {
        Args: { _version: string }
        Returns: undefined
      }
      event_mail_candidates: {
        Args: { _mode?: string }
        Returns: {
          days_offline: number
          email: string
          event_ref: string
          garage_name: string
          key_hint: string
          template_key: string
          user_id: string
        }[]
      }
      event_mail_claim: {
        Args: {
          _manual?: boolean
          _ref: string
          _template: string
          _user_id: string
        }
        Returns: Json
      }
      event_mail_eligible_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      event_mail_finish: {
        Args: {
          _definite_failure?: boolean
          _error?: string
          _log_id: string
          _provider_id?: string
          _sent: boolean
        }
        Returns: undefined
      }
      event_mail_lock: {
        Args: { _owner: string; _release?: boolean }
        Returns: boolean
      }
      event_mail_prune: { Args: Record<PropertyKey, never>; Returns: number }
      event_mail_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      garage_daily_tokens: {
        Args: { _names: string[] }
        Returns: {
          day: string
          garage_name: string
          tokens: number
        }[]
      }
      garage_earning_buckets: {
        Args: { _from: string; _garage_id: string; _to: string }
        Returns: Json
      }
      garage_energy_summary: { Args: { _garage_id: string }; Returns: Json }
      garage_latest_tests: {
        Args: { p_garage_ids: string[] }
        Returns: {
          garage_id: string
          model: string
          passed: boolean
          supports_tools: boolean
          tested_at: string
        }[]
      }
      garage_offline_periods: {
        Args: { _limit?: number; _name: string }
        Returns: {
          duration_seconds: number
          ended_at: string
          reason: string
          started_at: string
        }[]
      }
      garage_profile: { Args: { _name: string }; Returns: Json }
      garage_public_energy: {
        Args: { _model: string }
        Returns: {
          garage_name: string
          tokens_per_kwh: number
        }[]
      }
      garage_public_locations: {
        Args: Record<PropertyKey, never>
        Returns: {
          country: string
          garage_name: string
          is_endpoint: boolean
          is_new: boolean
          live_hours_per_week: number
          live_hours_total: number
          location_display: string
          location_source: string
        }[]
      }
      garage_public_models: {
        Args: Record<PropertyKey, never>
        Returns: {
          garage_name: string
          model: string
          private: boolean
        }[]
      }
      garage_public_providers: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          garage_name: string
        }[]
      }
      garage_public_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          garage_name: string
          online: boolean
          runtime: string
          tokens_7d: number
        }[]
      }
      garage_public_supply: {
        Args: Record<PropertyKey, never>
        Returns: {
          forwards_to: string
          garage_name: string
          is_endpoint: boolean
          provider_region: string
          terms_accepted: boolean
          tokens_1d: number
          tokens_30d: number
        }[]
      }
      garage_reliability: {
        Args: { _names?: string[] }
        Returns: {
          availability: number
          garage_name: string
          grade: string
          period: string
          requests: number
          sample_days: number
          score: number
          success_rate: number
          tokens_per_second: number
          ttft_ms_p50: number
        }[]
      }
      garage_revenue: {
        Args: { _from: string; _to: string }
        Returns: {
          cached_prompt_tokens: number
          cached_spend_usd: number
          completion_tokens: number
          connection_type: string
          display_name: string
          failures: number
          garage_name: string
          input_spend_usd: number
          model: string
          output_spend_usd: number
          prompt_tokens: number
          requests: number
          runtime_models: string[]
          spend_usd: number
        }[]
      }
      garage_tool_support: {
        Args: Record<PropertyKey, never>
        Returns: {
          garage_name: string
          model: string
          supports_tools: boolean
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      management_key_auth: {
        Args: { _hash: string; _limit?: number }
        Returns: {
          allowed: boolean
          id: string
          user_id: string
        }[]
      }
      mark_connect_page_seen: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_offer_page_seen: { Args: { _garage_id: string }; Returns: undefined }
      market_garage_visible: { Args: { _name: string }; Returns: boolean }
      model_demand: {
        Args: Record<PropertyKey, never>
        Returns: {
          model: string
          requests_7d: number
        }[]
      }
      model_public_daily: {
        Args: Record<PropertyKey, never>
        Returns: {
          completion_tokens: number
          day: string
          input_spend_usd: number
          model: string
          output_spend_usd: number
          prompt_tokens: number
          requests: number
        }[]
      }
      model_quantization: { Args: { _id: string }; Returns: string }
      normalise_model_id: { Args: { _id: string }; Returns: string }
      operator_garage_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          completion_tokens: number
          estimated_earnings: number
          garage_id: string
          period: string
          prompt_tokens: number
          recorded_spend: number
          requests: number
        }[]
      }
      operator_garage_overview: { Args: { _garage_id: string }; Returns: Json }
      prune_closed_support: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      prune_garage_energy: { Args: Record<PropertyKey, never>; Returns: number }
      prune_onboarding_events: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      record_bridge_release:
        | {
            Args: { p_checked_at: string; p_tag: string; p_version: string }
            Returns: undefined
          }
        | {
            Args: {
              p_checked_at: string
              p_published_at: string
              p_tag: string
              p_version: string
            }
            Returns: undefined
          }
      record_bridge_run: {
        Args: {
          _error: string
          _error_version: string
          _garage_id: string
          _version: string
        }
        Returns: undefined
      }
      rename_api_key: {
        Args: { _id: string; _name: string }
        Returns: undefined
      }
      request_managed_model: {
        Args: { _action: string; _garage_id: string; _model: string }
        Returns: undefined
      }
      set_bridge_pin: { Args: { p_pinned: string }; Returns: undefined }
      set_bridge_update: {
        Args: {
          p_auto_after_hours?: number
          p_mode?: string
          p_stable?: string
        }
        Returns: Json
      }
      set_catalogue_model_block: {
        Args: { _blocked: boolean; _id: string }
        Returns: number
      }
      set_chat_sync: { Args: { _on: boolean }; Returns: Json }
      set_garage_canary: {
        Args: { _canary: boolean; _garage_id: string }
        Returns: undefined
      }
      set_garage_location_display: {
        Args: { _garage_id: string; _mode: string }
        Returns: undefined
      }
      set_garage_smart: {
        Args: { _disk_gb?: number; _garage_id: string; _smart: boolean }
        Returns: undefined
      }
      set_machine_visibility: {
        Args: { _garage_id: string; _visibility: string }
        Returns: undefined
      }
      set_mail_test: {
        Args: { _enabled: boolean; _user_id: string }
        Returns: undefined
      }
      set_operator_model_prices: {
        Args: {
          _direct_input: number
          _direct_output: number
          _garage_id: string
          _model: string
          _pool_input: number
          _pool_output: number
        }
        Returns: undefined
      }
      set_support_availability: {
        Args: { _away_until?: string; _mode: string }
        Returns: undefined
      }
      signup_welcome_eligible: { Args: { _user_id: string }; Returns: boolean }
      smart_model_demand: {
        Args: Record<PropertyKey, never>
        Returns: {
          distinct_keys_7d: number
          healthy_garages: number
          model: string
          requests_14d: number
          requests_7d: number
        }[]
      }
      stale_chat_keys: {
        Args: { _days?: number }
        Returns: {
          id: string
          litellm_token: string
        }[]
      }
      starter_credit_attempt: { Args: { p_user_id: string }; Returns: boolean }
      support_availability: { Args: Record<PropertyKey, never>; Returns: Json }
      support_claim_prompt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      support_diagnostics: { Args: Record<PropertyKey, never>; Returns: Json }
      support_founder_avatar: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      support_manage: {
        Args: {
          _admin?: boolean
          _read?: boolean
          _status?: string
          _tag?: string
          _thread_id: string
        }
        Returns: undefined
      }
      support_safe_text: { Args: { _text: string }; Returns: string }
      support_send: {
        Args: {
          _admin?: boolean
          _body: string
          _context?: Json
          _tag?: string
          _thread_id?: string
        }
        Returns: string
      }
      support_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      verify_cron_secret: { Args: { secret: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
