export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '14.18';
  };
  public: {
    Tables: {
      page_views: {
        Row: {
          id: string;
          page_path: string;
          user_id: string | null;
          viewed_at: string;
          visitor_id: string;
          visitor_session_id: string;
        };
        Insert: {
          id?: string;
          page_path: string;
          user_id?: string | null;
          viewed_at?: string;
          visitor_id: string;
          visitor_session_id: string;
        };
        Update: {
          id?: string;
          page_path?: string;
          user_id?: string | null;
          viewed_at?: string;
          visitor_id?: string;
          visitor_session_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'page_views_visitor_session_id_fkey';
            columns: ['visitor_session_id'];
            isOneToOne: false;
            referencedRelation: 'visitor_sessions';
            referencedColumns: ['id'];
          }
        ];
      };
      practice_sessions: {
        Row: {
          accuracy: number;
          client_session_id: string;
          completed_at: string;
          correct_chars: number | null;
          created_at: string;
          elapsed_seconds: number;
          error_count: number;
          id: string;
          lesson_id: number;
          lesson_title: string;
          level_number: number | null;
          raw_wpm: number;
          total_keystrokes: number | null;
          user_id: string;
          wpm: number;
          xp_earned: number;
        };
        Insert: {
          accuracy: number;
          client_session_id: string;
          completed_at: string;
          correct_chars?: number | null;
          created_at?: string;
          elapsed_seconds: number;
          error_count: number;
          id?: string;
          lesson_id: number;
          lesson_title: string;
          level_number?: number | null;
          raw_wpm: number;
          total_keystrokes?: number | null;
          user_id: string;
          wpm: number;
          xp_earned?: number;
        };
        Update: {
          accuracy?: number;
          client_session_id?: string;
          completed_at?: string;
          correct_chars?: number | null;
          created_at?: string;
          elapsed_seconds?: number;
          error_count?: number;
          id?: string;
          lesson_id?: number;
          lesson_title?: string;
          level_number?: number | null;
          raw_wpm?: number;
          total_keystrokes?: number | null;
          user_id?: string;
          wpm?: number;
          xp_earned?: number;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string;
          id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          role: string;
          user_id: string;
        };
        Insert: {
          assigned_at?: string;
          role?: string;
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          analytics_opt_out: boolean;
          color_coded_keys: boolean;
          dyslexic_font: boolean;
          font_family: string;
          font_size: string;
          hand_opacity: number;
          high_contrast: boolean;
          keyboard_style: string;
          show_finger_guide_line: boolean;
          show_hands: boolean;
          show_live_hud: boolean;
          skin_tone: string;
          sound_enabled: boolean;
          sound_profile: string;
          sound_volume: number;
          stop_on_error: boolean;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          analytics_opt_out?: boolean;
          color_coded_keys?: boolean;
          dyslexic_font?: boolean;
          font_family?: string;
          font_size?: string;
          hand_opacity?: number;
          high_contrast?: boolean;
          keyboard_style?: string;
          show_finger_guide_line?: boolean;
          show_hands?: boolean;
          show_live_hud?: boolean;
          skin_tone?: string;
          sound_enabled?: boolean;
          sound_profile?: string;
          sound_volume?: number;
          stop_on_error?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          analytics_opt_out?: boolean;
          color_coded_keys?: boolean;
          dyslexic_font?: boolean;
          font_family?: string;
          font_size?: string;
          hand_opacity?: number;
          high_contrast?: boolean;
          keyboard_style?: string;
          show_finger_guide_line?: boolean;
          show_hands?: boolean;
          show_live_hud?: boolean;
          skin_tone?: string;
          sound_enabled?: boolean;
          sound_profile?: string;
          sound_volume?: number;
          stop_on_error?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      visitor_sessions: {
        Row: {
          active_seconds: number;
          client_visit_id: string;
          entry_page: string;
          id: string;
          is_authenticated: boolean;
          last_activity_at: string;
          last_page: string;
          started_at: string;
          user_id: string | null;
          visitor_id: string;
        };
        Insert: {
          active_seconds?: number;
          client_visit_id: string;
          entry_page: string;
          id?: string;
          is_authenticated?: boolean;
          last_activity_at?: string;
          last_page: string;
          started_at?: string;
          user_id?: string | null;
          visitor_id: string;
        };
        Update: {
          active_seconds?: number;
          client_visit_id?: string;
          entry_page?: string;
          id?: string;
          is_authenticated?: boolean;
          last_activity_at?: string;
          last_page?: string;
          started_at?: string;
          user_id?: string | null;
          visitor_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
