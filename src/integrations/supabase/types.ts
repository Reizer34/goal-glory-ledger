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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      career_history_events: {
        Row: {
          career_id: string
          club: string | null
          created_at: string
          description: string | null
          id: string
          title: string
          year: number
        }
        ComputedFields: never
        Insert: {
          career_id: string
          club?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title: string
          year: number
        }
        Update: {
          career_id?: string
          club?: string | null
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "career_history_events_career_id_fkey"
            columns: ["career_id"]
            isOneToOne: false
            referencedRelation: "careers"
            referencedColumns: ["id"]
          },
        ]
      }
      career_seasons: {
        Row: {
          age: number | null
          assists: number
          career_id: string
          club: string | null
          copa_america_goals: number
          created_at: string
          goals: number
          id: string
          label: string | null
          matches: number
          nt_assists: number
          nt_goals: number
          nt_matches: number
          season_number: number
          trophies: NonNullable<Json>
          world_cup_goals: number
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          assists?: number
          career_id: string
          club?: string | null
          copa_america_goals?: number
          created_at?: string
          goals?: number
          id?: string
          label?: string | null
          matches?: number
          nt_assists?: number
          nt_goals?: number
          nt_matches?: number
          season_number: number
          trophies?: NonNullable<Json>
          world_cup_goals?: number
        }
        Update: {
          age?: number | null
          assists?: number
          career_id?: string
          club?: string | null
          copa_america_goals?: number
          created_at?: string
          goals?: number
          id?: string
          label?: string | null
          matches?: number
          nt_assists?: number
          nt_goals?: number
          nt_matches?: number
          season_number?: number
          trophies?: NonNullable<Json>
          world_cup_goals?: number
        }
        Relationships: [
          {
            foreignKeyName: "career_seasons_career_id_fkey"
            columns: ["career_id"]
            isOneToOne: false
            referencedRelation: "careers"
            referencedColumns: ["id"]
          },
        ]
      }
      careers: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          nationality: string | null
          owner_id: string
          player_name: string | null
          prologue: string | null
          retired_year: number | null
          updated_at: string
          world_year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          nationality?: string | null
          owner_id?: string
          player_name?: string | null
          prologue?: string | null
          retired_year?: number | null
          updated_at?: string
          world_year?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          nationality?: string | null
          owner_id?: string
          player_name?: string | null
          prologue?: string | null
          retired_year?: number | null
          updated_at?: string
          world_year?: number | null
        }
        Relationships: []
      }
      player_seasons: {
        Row: {
          assists: number
          created_at: string
          goals: number
          id: string
          matches: number
          notes: string | null
          player_id: string
          season: string
          team: string | null
        }
        ComputedFields: never
        Insert: {
          assists?: number
          created_at?: string
          goals?: number
          id?: string
          matches?: number
          notes?: string | null
          player_id: string
          season: string
          team?: string | null
        }
        Update: {
          assists?: number
          created_at?: string
          goals?: number
          id?: string
          matches?: number
          notes?: string | null
          player_id?: string
          season?: string
          team?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_seasons_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      player_titles: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string | null
          player_id: string
          season: string
          team: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          name?: string | null
          player_id: string
          season: string
          team?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string | null
          player_id?: string
          season?: string
          team?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_titles_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          birth_year: number | null
          created_at: string
          current_club: string | null
          full_name: string | null
          id: string
          name: string
          nationality: string | null
          owner_id: string
          photo_url: string | null
          position: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          birth_year?: number | null
          created_at?: string
          current_club?: string | null
          full_name?: string | null
          id?: string
          name: string
          nationality?: string | null
          owner_id?: string
          photo_url?: string | null
          position?: string | null
          updated_at?: string
        }
        Update: {
          birth_year?: number | null
          created_at?: string
          current_club?: string | null
          full_name?: string | null
          id?: string
          name?: string
          nationality?: string | null
          owner_id?: string
          photo_url?: string | null
          position?: string | null
          updated_at?: string
        }
        Relationships: []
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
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
