export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instanciate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      assignment_auctions: {
        Row: {
          attachment_urls: string[] | null
          budget_max: number
          budget_min: number
          created_at: string
          description: string
          difficulty_level: string
          expires_at: string
          id: string
          preferred_age_max: number | null
          preferred_age_min: number | null
          preferred_city: string | null
          preferred_major: string | null
          preferred_university: string | null
          requester_id: string
          status: string
          subject: string
          title: string
          updated_at: string
        }
        Insert: {
          attachment_urls?: string[] | null
          budget_max?: number
          budget_min?: number
          created_at?: string
          description: string
          difficulty_level: string
          expires_at: string
          id?: string
          preferred_age_max?: number | null
          preferred_age_min?: number | null
          preferred_city?: string | null
          preferred_major?: string | null
          preferred_university?: string | null
          requester_id: string
          status?: string
          subject: string
          title: string
          updated_at?: string
        }
        Update: {
          attachment_urls?: string[] | null
          budget_max?: number
          budget_min?: number
          created_at?: string
          description?: string
          difficulty_level?: string
          expires_at?: string
          id?: string
          preferred_age_max?: number | null
          preferred_age_min?: number | null
          preferred_city?: string | null
          preferred_major?: string | null
          preferred_university?: string | null
          requester_id?: string
          status?: string
          subject?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      assignment_bids: {
        Row: {
          auction_id: string
          bidder_id: string
          created_at: string
          id: string
          message: string | null
          proposed_amount: number
          status: string
        }
        Insert: {
          auction_id: string
          bidder_id: string
          created_at?: string
          id?: string
          message?: string | null
          proposed_amount: number
          status?: string
        }
        Update: {
          auction_id?: string
          bidder_id?: string
          created_at?: string
          id?: string
          message?: string | null
          proposed_amount?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignment_bids_auction_id_fkey"
            columns: ["auction_id"]
            isOneToOne: false
            referencedRelation: "assignment_auctions"
            referencedColumns: ["id"]
          },
        ]
      }
      escrow_payments: {
        Row: {
          amount_held: number
          amount_released: number | null
          created_at: string
          id: string
          release_reason: string | null
          status: string
          transaction_id: string
          updated_at: string
        }
        Insert: {
          amount_held: number
          amount_released?: number | null
          created_at?: string
          id?: string
          release_reason?: string | null
          status?: string
          transaction_id: string
          updated_at?: string
        }
        Update: {
          amount_held?: number
          amount_released?: number | null
          created_at?: string
          id?: string
          release_reason?: string | null
          status?: string
          transaction_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escrow_payments_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string
          file_url: string | null
          id: string
          read_at: string | null
          sender_id: string
          session_id: string
        }
        Insert: {
          content: string
          created_at?: string
          file_url?: string | null
          id?: string
          read_at?: string | null
          sender_id: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          file_url?: string | null
          id?: string
          read_at?: string | null
          sender_id?: string
          session_id?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          midtrans_order_id: string
          midtrans_transaction_id: string | null
          paid_at: string | null
          payee_id: string
          payer_id: string
          payment_method: string | null
          payment_status: string
          platform_fee: number
          refunded_at: string | null
          released_at: string | null
          session_id: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          midtrans_order_id: string
          midtrans_transaction_id?: string | null
          paid_at?: string | null
          payee_id: string
          payer_id: string
          payment_method?: string | null
          payment_status?: string
          platform_fee?: number
          refunded_at?: string | null
          released_at?: string | null
          session_id: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          midtrans_order_id?: string
          midtrans_transaction_id?: string | null
          paid_at?: string | null
          payee_id?: string
          payer_id?: string
          payment_method?: string | null
          payment_status?: string
          platform_fee?: number
          refunded_at?: string | null
          released_at?: string | null
          session_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "study_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          available_hours: Json | null
          avatar_url: string | null
          bio: string | null
          created_at: string
          email: string
          expertise_areas: string[] | null
          full_name: string
          gender: Database["public"]["Enums"]["gender_type"] | null
          id: string
          is_verified: boolean | null
          location_address: string | null
          location_lat: number | null
          location_lng: number | null
          major: string
          payment_account_name: string | null
          payment_account_number: string | null
          payment_account_type: string | null
          preferred_meeting_type:
            | Database["public"]["Enums"]["meeting_type"]
            | null
          pricing_amount: number | null
          pricing_type: string | null
          university: string
          updated_at: string
          user_id: string
          year_of_study: number | null
        }
        Insert: {
          age?: number | null
          available_hours?: Json | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email: string
          expertise_areas?: string[] | null
          full_name: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          is_verified?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          major: string
          payment_account_name?: string | null
          payment_account_number?: string | null
          payment_account_type?: string | null
          preferred_meeting_type?:
            | Database["public"]["Enums"]["meeting_type"]
            | null
          pricing_amount?: number | null
          pricing_type?: string | null
          university: string
          updated_at?: string
          user_id: string
          year_of_study?: number | null
        }
        Update: {
          age?: number | null
          available_hours?: Json | null
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          email?: string
          expertise_areas?: string[] | null
          full_name?: string
          gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          is_verified?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          major?: string
          payment_account_name?: string | null
          payment_account_number?: string | null
          payment_account_type?: string | null
          preferred_meeting_type?:
            | Database["public"]["Enums"]["meeting_type"]
            | null
          pricing_amount?: number | null
          pricing_type?: string | null
          university?: string
          updated_at?: string
          user_id?: string
          year_of_study?: number | null
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          description: string | null
          id: string
          reason: string
          reported_id: string
          reporter_id: string
          status: Database["public"]["Enums"]["report_status"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          reason: string
          reported_id: string
          reporter_id: string
          status?: Database["public"]["Enums"]["report_status"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          reason?: string
          reported_id?: string
          reporter_id?: string
          status?: Database["public"]["Enums"]["report_status"] | null
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          reviewed_id: string
          reviewer_id: string
          session_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          reviewed_id: string
          reviewer_id: string
          session_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          reviewed_id?: string
          reviewer_id?: string
          session_id?: string
        }
        Relationships: []
      }
      study_locations: {
        Row: {
          address: string
          created_at: string
          id: string
          is_verified: boolean | null
          lat: number
          lng: number
          name: string
          type: string
          university: string | null
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          is_verified?: boolean | null
          lat: number
          lng: number
          name: string
          type: string
          university?: string | null
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          is_verified?: boolean | null
          lat?: number
          lng?: number
          name?: string
          type?: string
          university?: string | null
        }
        Relationships: []
      }
      study_sessions: {
        Row: {
          created_at: string
          description: string | null
          duration_minutes: number | null
          helper_id: string
          id: string
          location_address: string | null
          location_lat: number | null
          location_lng: number | null
          meeting_type: Database["public"]["Enums"]["meeting_type"]
          negotiation_log: Json | null
          price_amount: number | null
          price_type: string | null
          proposed_by: string | null
          requester_id: string
          scheduled_at: string | null
          status: Database["public"]["Enums"]["session_status"] | null
          subject: string
          updated_at: string
          virtual_meeting_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          helper_id: string
          id?: string
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          meeting_type: Database["public"]["Enums"]["meeting_type"]
          negotiation_log?: Json | null
          price_amount?: number | null
          price_type?: string | null
          proposed_by?: string | null
          requester_id: string
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["session_status"] | null
          subject: string
          updated_at?: string
          virtual_meeting_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          helper_id?: string
          id?: string
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          meeting_type?: Database["public"]["Enums"]["meeting_type"]
          negotiation_log?: Json | null
          price_amount?: number | null
          price_type?: string | null
          proposed_by?: string | null
          requester_id?: string
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["session_status"] | null
          subject?: string
          updated_at?: string
          virtual_meeting_url?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      expire_old_auctions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      gender_type: "male" | "female" | "non_binary" | "prefer_not_to_say"
      meeting_type: "in_person" | "virtual" | "both"
      report_status: "pending" | "reviewed" | "resolved"
      session_status: "pending" | "accepted" | "completed" | "cancelled"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      gender_type: ["male", "female", "non_binary", "prefer_not_to_say"],
      meeting_type: ["in_person", "virtual", "both"],
      report_status: ["pending", "reviewed", "resolved"],
      session_status: ["pending", "accepted", "completed", "cancelled"],
    },
  },
} as const
