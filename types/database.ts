// Generated from the Supabase schema. Do not edit by hand.
// Regenerate after each migration: see docs/setup.md ("Database migrations").
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activities: {
        Row: {
          contact_id: string
          created_at: string
          created_by: string | null
          deal_id: string | null
          detail: string | null
          id: string
          kind: string
          quotation_id: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          contact_id: string
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          detail?: string | null
          id?: string
          kind: string
          quotation_id?: string | null
          workspace_id: string
        }
        Update: {
          contact_id?: string
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          detail?: string | null
          id?: string
          kind?: string
          quotation_id?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_workspace_id_contact_id_fkey"
            columns: ["workspace_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "activities_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      client_fields: {
        Row: {
          choices: string[]
          created_at: string
          id: string
          kind: string
          label: string
          position: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          choices?: string[]
          created_at?: string
          id?: string
          kind: string
          label: string
          position?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          choices?: string[]
          created_at?: string
          id?: string
          kind?: string
          label?: string
          position?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_fields_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          birthday_day: number | null
          birthday_month: number | null
          company_name: string | null
          created_at: string
          created_by: string | null
          details: Json
          email: string | null
          full_name: string
          id: string
          lifecycle: string
          notes: string | null
          owner_id: string | null
          phone: string | null
          source: string | null
          tags: string[]
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          birthday_day?: number | null
          birthday_month?: number | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json
          email?: string | null
          full_name: string
          id?: string
          lifecycle?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id: string
        }
        Update: {
          birthday_day?: number | null
          birthday_month?: number | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          details?: Json
          email?: string | null
          full_name?: string
          id?: string
          lifecycle?: string
          notes?: string | null
          owner_id?: string | null
          phone?: string | null
          source?: string | null
          tags?: string[]
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_workspace_id_owner_id_fkey"
            columns: ["workspace_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      deals: {
        Row: {
          closed_at: string | null
          contact_id: string
          created_at: string
          created_by: string | null
          currency: string
          expected_close_date: string | null
          id: string
          lost_reason: string | null
          owner_id: string | null
          service: string | null
          stage: string
          stage_changed_at: string
          title: string
          updated_at: string
          value: number | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          contact_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          id?: string
          lost_reason?: string | null
          owner_id?: string | null
          service?: string | null
          stage?: string
          stage_changed_at?: string
          title: string
          updated_at?: string
          value?: number | null
          workspace_id: string
        }
        Update: {
          closed_at?: string | null
          contact_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          id?: string
          lost_reason?: string | null
          owner_id?: string | null
          service?: string | null
          stage?: string
          stage_changed_at?: string
          title?: string
          updated_at?: string
          value?: number | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deals_workspace_id_contact_id_fkey"
            columns: ["workspace_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "deals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_workspace_id_owner_id_fkey"
            columns: ["workspace_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          assignee_id: string | null
          completed_at: string | null
          completed_by: string | null
          contact_id: string
          created_at: string
          created_by: string | null
          deal_id: string | null
          done: boolean
          due_on: string
          due_time: string | null
          id: string
          notes: string | null
          outcome: string | null
          repeat_every: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id: string
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          done?: boolean
          due_on: string
          due_time?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          repeat_every?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          assignee_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string
          created_at?: string
          created_by?: string | null
          deal_id?: string | null
          done?: boolean
          due_on?: string
          due_time?: string | null
          id?: string
          notes?: string | null
          outcome?: string | null
          repeat_every?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_ups_workspace_id_assignee_id_fkey"
            columns: ["workspace_id", "assignee_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "follow_ups_workspace_id_contact_id_fkey"
            columns: ["workspace_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "follow_ups_workspace_id_deal_id_fkey"
            columns: ["workspace_id", "deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "follow_ups_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          created_at: string
          created_by: string | null
          id: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by?: string | null
          id?: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string | null
          id?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      morning_summaries: {
        Row: {
          created_at: string
          enabled: boolean
          last_sent_on: string | null
          last_test_at: string | null
          send_at: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          last_sent_on?: string | null
          last_test_at?: string | null
          send_at?: string
          updated_at?: string
          user_id?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          last_sent_on?: string | null
          last_test_at?: string | null
          send_at?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "morning_summaries_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: true
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      payout_accounts: {
        Row: { account_last4: string; account_name: string; bank_name: string; created_at: string; subaccount_code: string; updated_at: string; workspace_id: string }
        Insert: { account_last4: string; account_name: string; bank_name: string; created_at?: string; subaccount_code: string; updated_at?: string; workspace_id: string }
        Update: { account_last4?: string; account_name?: string; bank_name?: string; created_at?: string; subaccount_code?: string; updated_at?: string; workspace_id?: string }
        Relationships: []
      }
      price_items: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          note: string | null
          unit_price: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          note?: string | null
          unit_price: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          note?: string | null
          unit_price?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      quotation_items: {
        Row: {
          created_at: string
          description: string
          id: string
          line_total: number
          position: number
          quantity: number
          quotation_id: string
          unit_price: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          line_total?: number
          position?: number
          quantity?: number
          quotation_id: string
          unit_price: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          line_total?: number
          position?: number
          quantity?: number
          quotation_id?: string
          unit_price?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_items_workspace_id_quotation_id_fkey"
            columns: ["workspace_id", "quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      quotations: {
        Row: {
          pay_token: string | null
          paid_at: string | null
          payment_reference: string | null
          contact_id: string
          created_at: string
          created_by: string | null
          currency: string
          deal_id: string | null
          discount_amount: number
          discount_type: string | null
          discount_value: number
          id: string
          issue_date: string
          notes: string | null
          number: number
          sent_at: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_name: string
          tax_rate: number
          title: string
          total: number
          updated_at: string
          valid_until: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          pay_token?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          contact_id: string
          created_at?: string
          created_by?: string | null
          currency?: string
          deal_id?: string | null
          discount_amount?: number
          discount_type?: string | null
          discount_value?: number
          id?: string
          issue_date?: string
          notes?: string | null
          number?: number
          sent_at?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_name?: string
          tax_rate?: number
          title: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          workspace_id: string
        }
        Update: {
          pay_token?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          contact_id?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          deal_id?: string | null
          discount_amount?: number
          discount_type?: string | null
          discount_value?: number
          id?: string
          issue_date?: string
          notes?: string | null
          number?: number
          sent_at?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_name?: string
          tax_rate?: number
          title?: string
          total?: number
          updated_at?: string
          valid_until?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotations_workspace_id_contact_id_fkey"
            columns: ["workspace_id", "contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "quotations_workspace_id_deal_id_fkey"
            columns: ["workspace_id", "deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      client_forms: {
        Row: { ask_email: boolean; created_at: string; enabled: boolean; intro: string | null; slug: string; updated_at: string; workspace_id: string }
        Insert: { ask_email?: boolean; created_at?: string; enabled?: boolean; intro?: string | null; slug: string; updated_at?: string; workspace_id: string }
        Update: { ask_email?: boolean; created_at?: string; enabled?: boolean; intro?: string | null; slug?: string; updated_at?: string; workspace_id?: string }
        Relationships: []
      }
      workspace_billing: {
        Row: {
          billing_period: string | null
          cancelled: boolean
          gift: boolean
          plan: string
          paid_until: string | null
          paystack_customer_code: string | null
          paystack_email_token: string | null
          paystack_subscription_code: string | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          billing_period?: string | null
          cancelled?: boolean
          gift?: boolean
          plan?: string
          paid_until?: string | null
          paystack_customer_code?: string | null
          paystack_email_token?: string | null
          paystack_subscription_code?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          billing_period?: string | null
          cancelled?: boolean
          gift?: boolean
          plan?: string
          paid_until?: string | null
          paystack_customer_code?: string | null
          paystack_email_token?: string | null
          paystack_subscription_code?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_billing_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: string
          token_hash: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role: string
          token_hash: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: string
          token_hash?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          address: string | null
          business_type: string
          created_at: string
          created_by: string | null
          currency: string
          email: string | null
          id: string
          logo_path: string | null
          name: string
          phone: string | null
          stage_names: Json
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          business_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          email?: string | null
          id?: string
          logo_path?: string | null
          name: string
          phone?: string | null
          stage_names?: Json
          timezone?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          business_type?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          email?: string | null
          id?: string
          logo_path?: string | null
          name?: string
          phone?: string | null
          stage_names?: Json
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: { Args: { invitation_token: string }; Returns: string }
      change_member_role: {
        Args: {
          new_role: string
          target_user_id: string
          target_workspace_id: string
        }
        Returns: undefined
      }
      claim_due_summaries: { Args: Record<PropertyKey, never>; Returns: Json[] }
      claim_summary_test: {
        Args: { target_user_id: string; target_workspace_id: string }
        Returns: Json
      }
      complete_follow_up: {
        Args: {
          next_due_on?: string
          outcome_note?: string
          target_follow_up_id: string
        }
        Returns: string
      }
      create_invitation: {
        Args: {
          invitee_email: string
          invitee_role?: string
          target_workspace_id: string
        }
        Returns: {
          invitation_id: string
          invitation_token: string
        }[]
      }
      create_workspace: {
        Args: {
          workspace_currency?: string
          workspace_name: string
          workspace_timezone?: string
        }
        Returns: string
      }
      deal_open_pipeline_total: {
        Args: { target_workspace_id: string }
        Returns: {
          currency: string
          deal_count: number
          total_value: string
        }[]
      }
      account_blockers: {
        Args: never
        Returns: {
          name: string
          workspace_id: string
        }[]
      }
      delete_my_account: { Args: { confirm_email: string }; Returns: undefined }
      delete_workspace: {
        Args: { confirm_name: string; target_workspace_id: string }
        Returns: undefined
      }
      deal_stage_totals: {
        Args: { target_workspace_id: string }
        Returns: {
          currency: string
          deal_count: number
          stage: string
          total_value: string
        }[]
      }
      get_invitation: {
        Args: { invitation_token: string }
        Returns: {
          email: string
          invited_by_name: string
          role: string
          status: string
          workspace_name: string
        }[]
      }
      release_summary: {
        Args: { target_user_id: string; target_workspace_id: string }
        Returns: undefined
      }
      remove_member: {
        Args: { target_user_id: string; target_workspace_id: string }
        Returns: undefined
      }
      revoke_invitation: {
        Args: { target_invitation_id: string }
        Returns: undefined
      }
      undo_complete_follow_up: {
        Args: { next_follow_up_id?: string; target_follow_up_id: string }
        Returns: undefined
      }
      workspace_member_list: {
        Args: { target_workspace_id: string }
        Returns: {
          email: string
          full_name: string
          joined_at: string
          role: string
          user_id: string
        }[]
      }
      client_form_page: {
        Args: { form_slug: string }
        Returns: { ask_email: boolean; business: string; intro: string | null }[]
      }
      submit_client_form: {
        Args: { email?: string; form_slug: string; full_name: string; need?: string; phone: string }
        Returns: undefined
      }
      quotation_pay_link: {
        Args: { target_quotation_id: string }
        Returns: string
      }
      forget_sign_in: {
        Args: { attempt: string; signed_in: boolean }
        Returns: undefined
      }
      plan_renews: {
        Args: { target_workspace_id: string }
        Returns: boolean
      }
      start_sign_in: {
        Args: { ip: string; pair: string }
        Returns: {
          attempt: string
          wait_seconds: number
        }[]
      }
      quotation_pay_page: {
        Args: { token: string }
        Returns: Json
      }
      team_results: {
        Args: { period: string; target_workspace_id: string }
        Returns: Json
      }
      workspace_figures: {
        Args: { target_workspace_id: string }
        Returns: Json
      }
      workspace_report: {
        Args: { period: string; target_workspace_id: string }
        Returns: Json
      }
      workspace_plan: {
        Args: { target_workspace_id: string }
        Returns: {
          billing_period: string | null
          cancelled: boolean
          gift: boolean
          tier: string
          client_limit: number | null
          clients: number
          member_limit: number
          paid: boolean
          paid_until: string | null
          people: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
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
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
