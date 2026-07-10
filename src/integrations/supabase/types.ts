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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      diary_entries: {
        Row: {
          author_id: string
          body: string
          created_at: string
          entry_date: string
          id: string
          location: string | null
          mood: string | null
          photos: Json
          song_provider: string | null
          song_url: string | null
          space_id: string
          status: string
          submitted_at: string | null
          updated_at: string
          weather: string | null
        }
        Insert: {
          author_id: string
          body?: string
          created_at?: string
          entry_date: string
          id?: string
          location?: string | null
          mood?: string | null
          photos?: Json
          song_provider?: string | null
          song_url?: string | null
          space_id: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          weather?: string | null
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          entry_date?: string
          id?: string
          location?: string | null
          mood?: string | null
          photos?: Json
          song_provider?: string | null
          song_url?: string | null
          space_id?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          weather?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "diary_entries_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "memory_spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_spaces: {
        Row: {
          cover_color: string | null
          created_at: string
          created_by: string
          dedication: string | null
          first_page_sealed: boolean | null
          id: string
          invite_code: string
          name: string | null
          paper_style: string | null
          ribbon_color: string | null
          subtitle: string | null
          title: string | null
        }
        Insert: {
          cover_color?: string | null
          created_at?: string
          created_by: string
          dedication?: string | null
          first_page_sealed?: boolean | null
          id?: string
          invite_code: string
          name?: string | null
          paper_style?: string | null
          ribbon_color?: string | null
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          cover_color?: string | null
          created_at?: string
          created_by?: string
          dedication?: string | null
          first_page_sealed?: boolean | null
          id?: string
          invite_code?: string
          name?: string | null
          paper_style?: string | null
          ribbon_color?: string | null
          subtitle?: string | null
          title?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          accent_color: string | null
          ambient_theme: string | null
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          nickname: string | null
        }
        Insert: {
          accent_color?: string | null
          ambient_theme?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          nickname?: string | null
        }
        Update: {
          accent_color?: string | null
          ambient_theme?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          nickname?: string | null
        }
        Relationships: []
      }
      space_members: {
        Row: {
          joined_at: string
          role: string
          space_id: string
          user_id: string
        }
        Insert: {
          joined_at?: string
          role: string
          space_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          role?: string
          space_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_members_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "memory_spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      time_capsule_contents: {
        Row: {
          body: string
          capsule_id: string
          created_at: string
          photos: Json
          song_url: string | null
        }
        Insert: {
          body?: string
          capsule_id: string
          created_at?: string
          photos?: Json
          song_url?: string | null
        }
        Update: {
          body?: string
          capsule_id?: string
          created_at?: string
          photos?: Json
          song_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "time_capsule_contents_capsule_id_fkey"
            columns: ["capsule_id"]
            isOneToOne: true
            referencedRelation: "time_capsules"
            referencedColumns: ["id"]
          },
        ]
      }
      time_capsules: {
        Row: {
          author_id: string
          cover_note: string
          created_at: string
          id: string
          opened_at: string | null
          space_id: string
          title: string
          unlock_date: string
          wax_color: string
        }
        Insert: {
          author_id: string
          cover_note?: string
          created_at?: string
          id?: string
          opened_at?: string | null
          space_id: string
          title?: string
          unlock_date: string
          wax_color?: string
        }
        Update: {
          author_id?: string
          cover_note?: string
          created_at?: string
          id?: string
          opened_at?: string | null
          space_id?: string
          title?: string
          unlock_date?: string
          wax_color?: string
        }
        Relationships: [
          {
            foreignKeyName: "time_capsules_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "memory_spaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_space_member: {
        Args: { _space: string; _user: string }
        Returns: boolean
      }
      join_space_by_code: { Args: { _code: string }; Returns: string }
      open_time_capsule: { Args: { _capsule: string }; Returns: undefined }
      space_member_count: { Args: { _space: string }; Returns: number }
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
    Enums: {},
  },
} as const
