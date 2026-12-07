export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      alert_acks: {
        Row: {
          acked_at: string;
          alert_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          acked_at?: string;
          alert_id: string;
          user_id: string;
        };
        Update: {
          acked_at?: string;
          alert_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'alert_acks_alert_id_fkey';
            columns: ['alert_id'];
            isOneToOne: false;
            referencedRelation: 'alerts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'alert_acks_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      alerts: {
        Row: {
          audience_roles: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids: string[] | null;
          body: string;
          competition_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          schedule_item_id: string | null;
          send_push: boolean;
          severity: Database['public']['Enums']['alert_severity'];
          title: string;
        };
        ComputedFields: never;
        Insert: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          body?: string;
          competition_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          schedule_item_id?: string | null;
          send_push?: boolean;
          severity?: Database['public']['Enums']['alert_severity'];
          title: string;
        };
        Update: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          body?: string;
          competition_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          schedule_item_id?: string | null;
          send_push?: boolean;
          severity?: Database['public']['Enums']['alert_severity'];
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'alerts_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'alerts_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'alerts_schedule_item_id_fkey';
            columns: ['schedule_item_id'];
            isOneToOne: false;
            referencedRelation: 'schedule_items';
            referencedColumns: ['id'];
          },
        ];
      };
      competitions: {
        Row: {
          created_at: string;
          created_by: string | null;
          ends_on: string | null;
          id: string;
          name: string;
          starts_on: string | null;
          timezone: string;
          venue_address: string | null;
          venue_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          ends_on?: string | null;
          id?: string;
          name: string;
          starts_on?: string | null;
          timezone?: string;
          venue_address?: string | null;
          venue_name?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          ends_on?: string | null;
          id?: string;
          name?: string;
          starts_on?: string | null;
          timezone?: string;
          venue_address?: string | null;
          venue_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'competitions_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      info_pages: {
        Row: {
          audience_roles: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids: string[] | null;
          body: string;
          category: Database['public']['Enums']['info_category'];
          competition_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          pinned: boolean;
          sort_order: number;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          body?: string;
          category: Database['public']['Enums']['info_category'];
          competition_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          pinned?: boolean;
          sort_order?: number;
          title: string;
          updated_at?: string;
        };
        Update: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          body?: string;
          category?: Database['public']['Enums']['info_category'];
          competition_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          pinned?: boolean;
          sort_order?: number;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'info_pages_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'info_pages_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      invitations: {
        Row: {
          accepted_at: string | null;
          competition_id: string;
          created_at: string;
          email: string;
          emailed_at: string | null;
          id: string;
          invited_by: string | null;
          role: Database['public']['Enums']['member_role'];
          team_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          competition_id: string;
          created_at?: string;
          email: string;
          emailed_at?: string | null;
          id?: string;
          invited_by?: string | null;
          role: Database['public']['Enums']['member_role'];
          team_id?: string | null;
        };
        Update: {
          accepted_at?: string | null;
          competition_id?: string;
          created_at?: string;
          email?: string;
          emailed_at?: string | null;
          id?: string;
          invited_by?: string | null;
          role?: Database['public']['Enums']['member_role'];
          team_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'invitations_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invitations_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invitations_team_id_competition_id_fkey';
            columns: ['team_id', 'competition_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id', 'competition_id'];
          },
        ];
      };
      invite_codes: {
        Row: {
          code: string;
          competition_id: string;
          created_at: string;
          role: Database['public']['Enums']['member_role'];
          team_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          competition_id: string;
          created_at?: string;
          role: Database['public']['Enums']['member_role'];
          team_id?: string | null;
        };
        Update: {
          code?: string;
          competition_id?: string;
          created_at?: string;
          role?: Database['public']['Enums']['member_role'];
          team_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'invite_codes_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invite_codes_team_id_competition_id_fkey';
            columns: ['team_id', 'competition_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id', 'competition_id'];
          },
        ];
      };
      memberships: {
        Row: {
          competition_id: string;
          created_at: string;
          role: Database['public']['Enums']['member_role'];
          team_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          competition_id: string;
          created_at?: string;
          role: Database['public']['Enums']['member_role'];
          team_id?: string | null;
          user_id: string;
        };
        Update: {
          competition_id?: string;
          created_at?: string;
          role?: Database['public']['Enums']['member_role'];
          team_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'memberships_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'memberships_team_id_competition_id_fkey';
            columns: ['team_id', 'competition_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id', 'competition_id'];
          },
          {
            foreignKeyName: 'memberships_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          discord_handle: string | null;
          full_name: string;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          discord_handle?: string | null;
          full_name?: string;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          discord_handle?: string | null;
          full_name?: string;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          platform: string;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          platform: string;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          platform?: string;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      schedule_changes: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          competition_id: string;
          id: string;
          new_ends_at: string | null;
          new_location: string | null;
          new_starts_at: string;
          old_ends_at: string | null;
          old_location: string | null;
          old_starts_at: string;
          reason: string | null;
          schedule_item_id: string;
        };
        ComputedFields: never;
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          competition_id: string;
          id?: string;
          new_ends_at?: string | null;
          new_location?: string | null;
          new_starts_at: string;
          old_ends_at?: string | null;
          old_location?: string | null;
          old_starts_at: string;
          reason?: string | null;
          schedule_item_id: string;
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          competition_id?: string;
          id?: string;
          new_ends_at?: string | null;
          new_location?: string | null;
          new_starts_at?: string;
          old_ends_at?: string | null;
          old_location?: string | null;
          old_starts_at?: string;
          reason?: string | null;
          schedule_item_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'schedule_changes_changed_by_fkey';
            columns: ['changed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'schedule_changes_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'schedule_changes_schedule_item_id_fkey';
            columns: ['schedule_item_id'];
            isOneToOne: false;
            referencedRelation: 'schedule_items';
            referencedColumns: ['id'];
          },
        ];
      };
      schedule_items: {
        Row: {
          audience_roles: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids: string[] | null;
          competition_id: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          ends_at: string | null;
          id: string;
          location: string | null;
          starts_at: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          competition_id: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          location?: string | null;
          starts_at: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          audience_roles?: Database['public']['Enums']['member_role'][] | null;
          audience_team_ids?: string[] | null;
          competition_id?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          ends_at?: string | null;
          id?: string;
          location?: string | null;
          starts_at?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'schedule_items_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'schedule_items_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      team_liaisons: {
        Row: {
          competition_id: string;
          team_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          competition_id: string;
          team_id: string;
          user_id: string;
        };
        Update: {
          competition_id?: string;
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'team_liaisons_competition_id_user_id_fkey';
            columns: ['competition_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'memberships';
            referencedColumns: ['competition_id', 'user_id'];
          },
          {
            foreignKeyName: 'team_liaisons_team_id_competition_id_fkey';
            columns: ['team_id', 'competition_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id', 'competition_id'];
          },
        ];
      };
      teams: {
        Row: {
          competition_id: string;
          created_at: string;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          competition_id: string;
          created_at?: string;
          id?: string;
          name: string;
        };
        Update: {
          competition_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_competition_id_fkey';
            columns: ['competition_id'];
            isOneToOne: false;
            referencedRelation: 'competitions';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      alert_push_tokens: {
        Args: { p_alert_id: string };
        Returns: {
          token: string;
        }[];
      };
      alert_recipients: {
        Args: { p_alert_id: string };
        Returns: {
          user_id: string;
        }[];
      };
      can_invite: {
        Args: { comp: string; p_role: Database['public']['Enums']['member_role']; p_team: string };
        Returns: boolean;
      };
      can_see: {
        Args: {
          comp: string;
          roles: Database['public']['Enums']['member_role'][];
          team_ids: string[];
        };
        Returns: boolean;
      };
      can_view_profile: { Args: { target: string }; Returns: boolean };
      claim_invitations: { Args: Record<PropertyKey, never>; Returns: number };
      create_competition: {
        Args: {
          p_ends_on?: string;
          p_name: string;
          p_starts_on?: string;
          p_timezone?: string;
          p_venue_address?: string;
          p_venue_name?: string;
        };
        Returns: string;
      };
      create_invitations: {
        Args: {
          p_competition_id: string;
          p_emails: string[];
          p_role: Database['public']['Enums']['member_role'];
          p_team_id?: string;
        };
        Returns: {
          email: string;
          invitation_id: string;
          status: string;
        }[];
      };
      generate_invite_code: { Args: Record<PropertyKey, never>; Returns: string };
      is_director: { Args: { comp: string }; Returns: boolean };
      is_member: { Args: { comp: string }; Returns: boolean };
      is_staff: { Args: { comp: string }; Returns: boolean };
      join_with_code: { Args: { p_code: string }; Returns: string };
      my_role: { Args: { comp: string }; Returns: Database['public']['Enums']['member_role'] };
      my_team: { Args: { comp: string }; Returns: string };
      register_push_token: { Args: { p_platform: string; p_token: string }; Returns: undefined };
      reschedule_item: {
        Args: {
          p_alert_severity?: Database['public']['Enums']['alert_severity'];
          p_ends_at?: string;
          p_item_id: string;
          p_location?: string;
          p_reason?: string;
          p_starts_at: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      alert_severity: 'info' | 'important' | 'urgent';
      info_category: 'directions' | 'day_of_workflow' | 'mixer' | 'after_party' | 'faq' | 'other';
      member_role: 'director' | 'board' | 'liaison' | 'production' | 'captain' | 'dancer';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      alert_severity: ['info', 'important', 'urgent'],
      info_category: ['directions', 'day_of_workflow', 'mixer', 'after_party', 'faq', 'other'],
      member_role: ['director', 'board', 'liaison', 'production', 'captain', 'dancer'],
    },
  },
} as const;
