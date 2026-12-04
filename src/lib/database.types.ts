// Generated from the Supabase schema (supabase gen types typescript), trimmed to what the app uses.
// Regenerate after changing a migration.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      asset_categories: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          max_loan_days: number;
          name: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          max_loan_days?: number;
          name: string;
          updated_at?: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          max_loan_days?: number;
          name?: string;
        };
        Relationships: [];
      };
      assets: {
        Row: {
          category_id: string;
          code: string;
          condition: string;
          created_at: string;
          id: string;
          location_id: string;
          name: string;
          notes: string | null;
          serial_number: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          category_id: string;
          code: string;
          condition?: string;
          id?: string;
          location_id: string;
          name: string;
          notes?: string | null;
          serial_number?: string | null;
          status?: string;
        };
        Update: {
          category_id?: string;
          code?: string;
          condition?: string;
          location_id?: string;
          name?: string;
          notes?: string | null;
          serial_number?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assets_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "asset_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assets_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      loan_events: {
        Row: {
          actor_id: string | null;
          created_at: string;
          from_status: string | null;
          id: string;
          loan_id: string;
          note: string | null;
          to_status: string;
        };
        Insert: {
          actor_id?: string | null;
          from_status?: string | null;
          loan_id: string;
          note?: string | null;
          to_status: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "loan_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "loan_events_loan_id_fkey";
            columns: ["loan_id"];
            isOneToOne: false;
            referencedRelation: "loans";
            referencedColumns: ["id"];
          },
        ];
      };
      loan_items: {
        Row: {
          asset_id: string;
          condition_in: string | null;
          condition_out: string | null;
          id: string;
          loan_id: string;
        };
        Insert: {
          asset_id: string;
          condition_in?: string | null;
          condition_out?: string | null;
          loan_id: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "loan_items_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "loan_items_loan_id_fkey";
            columns: ["loan_id"];
            isOneToOne: false;
            referencedRelation: "loans";
            referencedColumns: ["id"];
          },
        ];
      };
      loans: {
        Row: {
          borrower_id: string;
          code: string;
          created_at: string;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          due_date: string;
          handed_over_at: string | null;
          handed_over_by: string | null;
          id: string;
          purpose: string;
          received_by: string | null;
          return_note: string | null;
          returned_at: string | null;
          start_date: string;
          status: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "loans_borrower_id_fkey";
            columns: ["borrower_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          updated_at: string;
        };
        Insert: {
          code: string;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          name?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          department: string | null;
          email: string;
          employee_no: string | null;
          full_name: string;
          id: string;
          is_active: boolean;
          role: string;
          updated_at: string;
        };
        Insert: never;
        Update: {
          department?: string | null;
          employee_no?: string | null;
          full_name?: string;
          is_active?: boolean;
          role?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      loans_overview: {
        Row: {
          borrower_department: string | null;
          borrower_id: string;
          borrower_name: string;
          code: string;
          created_at: string;
          days_late: number;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          due_date: string;
          handed_over_at: string | null;
          handed_over_by: string | null;
          id: string;
          is_overdue: boolean;
          item_count: number;
          purpose: string;
          received_by: string | null;
          return_note: string | null;
          returned_at: string | null;
          returned_late: boolean;
          start_date: string;
          status: string;
          updated_at: string;
        };
        Relationships: Rel[];
      };
    };
    Functions: {
      approve_loan: { Args: { p_loan_id: string; p_note?: string }; Returns: undefined };
      asset_bookings: {
        Args: { p_asset_id: string };
        Returns: { due_date: string; loan_code: string; start_date: string; status: string }[];
      };
      cancel_loan: { Args: { p_loan_id: string; p_note?: string }; Returns: undefined };
      create_loan: {
        Args: { p_asset_ids: string[]; p_due_date: string; p_purpose: string; p_start_date: string };
        Returns: string;
      };
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string };
      hand_over_loan: { Args: { p_loan_id: string; p_note?: string }; Returns: undefined };
      reject_loan: { Args: { p_loan_id: string; p_note: string }; Returns: undefined };
      report_top_assets: {
        Args: { p_from: string | null; p_limit?: number; p_to: string | null };
        Returns: { asset_id: string; category_name: string; code: string; loan_count: number; name: string }[];
      };
      return_loan: { Args: { p_items: Json; p_loan_id: string; p_note?: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof (PublicSchema["Tables"] & PublicSchema["Views"])> =
  (PublicSchema["Tables"] & PublicSchema["Views"])[T] extends { Row: infer R } ? R : never;
