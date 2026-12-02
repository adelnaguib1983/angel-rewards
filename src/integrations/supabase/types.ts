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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          activity: string
          admin_note: string | null
          created_at: string
          id: string
          month: number
          points: number
          status: string
          user_id: string
          verse: string | null
          week: number
          year: number
        }
        ComputedFields: never
        Insert: {
          activity: string
          admin_note?: string | null
          created_at?: string
          id?: string
          month: number
          points?: number
          status?: string
          user_id: string
          verse?: string | null
          week: number
          year: number
        }
        Update: {
          activity?: string
          admin_note?: string | null
          created_at?: string
          id?: string
          month?: number
          points?: number
          status?: string
          user_id?: string
          verse?: string | null
          week?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "activity_logs_activity_fkey"
            columns: ["activity"]
            isOneToOne: false
            referencedRelation: "activity_settings"
            referencedColumns: ["key"]
          },
        ]
      }
      activity_settings: {
        Row: {
          emoji: string
          key: string
          label: string
          points: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          emoji: string
          key: string
          label: string
          points?: number
          sort?: number
        }
        Update: {
          emoji?: string
          key?: string
          label?: string
          points?: number
          sort?: number
        }
        Relationships: []
      }
      admin_permissions: {
        Row: {
          can_view_contacts: boolean
          is_owner: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_view_contacts?: boolean
          is_owner?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          can_view_contacts?: boolean
          is_owner?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      announcement_signups: {
        Row: {
          announcement_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcement_signups_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string
          created_at: string
          created_by: string
          event_date: string | null
          id: string
          image_url: string | null
          published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by: string
          event_date?: string | null
          id?: string
          image_url?: string | null
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          event_date?: string | null
          id?: string
          image_url?: string | null
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      badges: {
        Row: {
          created_at: string
          description: string | null
          emoji: string
          id: string
          name: string
          threshold: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name: string
          threshold?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name?: string
          threshold?: number
        }
        Relationships: []
      }
      contact_access_log: {
        Row: {
          admin_id: string
          created_at: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          created_at?: string
          id?: string
          member_id: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: string
          member_id?: string
        }
        Relationships: []
      }
      daily_attendance: {
        Row: {
          attendance_date: string
          created_at: string
          id: string
          notes: string | null
          person_id: string
          recorded_by: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attendance_date?: string
          created_at?: string
          id?: string
          notes?: string | null
          person_id: string
          recorded_by?: string
          status: string
          updated_at?: string
        }
        Update: {
          attendance_date?: string
          created_at?: string
          id?: string
          notes?: string | null
          person_id?: string
          recorded_by?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_attendance_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_readings: {
        Row: {
          book_name: string
          book_nr: number
          chapter: number
          created_at: string
          created_by: string
          id: string
          points: number
          reading_date: string
        }
        ComputedFields: never
        Insert: {
          book_name: string
          book_nr: number
          chapter: number
          created_at?: string
          created_by?: string
          id?: string
          points?: number
          reading_date: string
        }
        Update: {
          book_name?: string
          book_nr?: number
          chapter?: number
          created_at?: string
          created_by?: string
          id?: string
          points?: number
          reading_date?: string
        }
        Relationships: []
      }
      gifts: {
        Row: {
          active: boolean
          cost: number
          created_at: string
          description: string | null
          emoji: string
          id: string
          name: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cost?: number
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name: string
          stock?: number
        }
        Update: {
          active?: boolean
          cost?: number
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name?: string
          stock?: number
        }
        Relationships: []
      }
      member_notifications: {
        Row: {
          announcement_id: string | null
          created_at: string
          id: string
          kind: string
          message: string
          quiz_id: string | null
          read: boolean
          ref_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message: string
          quiz_id?: string | null
          read?: boolean
          ref_id?: string | null
          user_id: string
        }
        Update: {
          announcement_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          quiz_id?: string | null
          read?: boolean
          ref_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_notifications_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "announcements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "member_notifications_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kind: string
          message: string
          read: boolean
          ref_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind: string
          message: string
          read?: boolean
          ref_id?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          read?: boolean
          ref_id?: string | null
        }
        Relationships: []
      }
      point_adjustments: {
        Row: {
          admin_id: string | null
          amount: number
          created_at: string
          id: string
          log_id: string | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          amount: number
          created_at?: string
          id?: string
          log_id?: string | null
          reason: string
          user_id: string
        }
        Update: {
          admin_id?: string | null
          amount?: number
          created_at?: string
          id?: string
          log_id?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          academic_year: string | null
          account_type: string
          address: string | null
          avatar: string
          birth_date: string | null
          class_name: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          phone2: string | null
          photo_url: string | null
          staff_notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          academic_year?: string | null
          account_type?: string
          address?: string | null
          avatar?: string
          birth_date?: string | null
          class_name?: string | null
          created_at?: string
          full_name?: string
          id: string
          phone?: string | null
          phone2?: string | null
          photo_url?: string | null
          staff_notes?: string | null
          status?: string
        }
        Update: {
          academic_year?: string | null
          account_type?: string
          address?: string | null
          avatar?: string
          birth_date?: string | null
          class_name?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          phone2?: string | null
          photo_url?: string | null
          staff_notes?: string | null
          status?: string
        }
        Relationships: []
      }
      quiz_answers: {
        Row: {
          choice: number
          correct: boolean
          created_at: string
          id: string
          question_id: string
          quiz_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          choice: number
          correct: boolean
          created_at?: string
          id?: string
          question_id: string
          quiz_id: string
          user_id: string
        }
        Update: {
          choice?: number
          correct?: boolean
          created_at?: string
          id?: string
          question_id?: string
          quiz_id?: string
          user_id?: string
        }
        Relationships: []
      }
      quiz_attempts: {
        Row: {
          created_at: string
          id: string
          max_score: number
          quiz_id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_score: number
          quiz_id: string
          score: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          max_score?: number
          quiz_id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          correct: number
          id: string
          image_url: string | null
          options: string[]
          points: number
          question: string
          quiz_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          correct: number
          id?: string
          image_url?: string | null
          options: string[]
          points?: number
          question: string
          quiz_id: string
          sort?: number
        }
        Update: {
          correct?: number
          id?: string
          image_url?: string | null
          options?: string[]
          points?: number
          question?: string
          quiz_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quizzes: {
        Row: {
          closes_at: string | null
          created_at: string
          created_by: string
          id: string
          image_url: string | null
          is_closed: boolean | null
          is_open: boolean
          opens_at: string | null
          published: boolean
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          closes_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          image_url?: string | null
          is_closed?: boolean | null
          is_open?: boolean
          opens_at?: string | null
          published?: boolean
          status?: string
          title: string
        }
        Update: {
          closes_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          image_url?: string | null
          is_closed?: boolean | null
          is_open?: boolean
          opens_at?: string | null
          published?: boolean
          status?: string
          title?: string
        }
        Relationships: []
      }
      reading_completions: {
        Row: {
          created_at: string
          id: string
          reading_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reading_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reading_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_completions_reading_id_fkey"
            columns: ["reading_id"]
            isOneToOne: false
            referencedRelation: "daily_readings"
            referencedColumns: ["id"]
          },
        ]
      }
      redemptions: {
        Row: {
          admin_note: string | null
          cost: number
          created_at: string
          gift_id: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          cost: number
          created_at?: string
          gift_id: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          cost?: number
          created_at?: string
          gift_id?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redemptions_gift_id_fkey"
            columns: ["gift_id"]
            isOneToOne: false
            referencedRelation: "gifts"
            referencedColumns: ["id"]
          },
        ]
      }
      servant_attendance: {
        Row: {
          created_at: string
          id: string
          servant_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          servant_id?: string
          week_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          servant_id?: string
          week_start?: string
        }
        Relationships: []
      }
      servant_mentees: {
        Row: {
          created_at: string | null
          id: string
          mentee_id: string
          servant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          mentee_id: string
          servant_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          mentee_id?: string
          servant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "servant_mentees_mentee_id_fkey"
            columns: ["mentee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "servant_mentees_servant_id_fkey"
            columns: ["servant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      servant_preparations: {
        Row: {
          audio_url: string | null
          created_at: string
          feedback: string | null
          feedback_audio_url: string | null
          feedback_by: string | null
          id: string
          images: string[]
          notes: string
          updated_at: string
          user_id: string
          video_url: string | null
          week_start: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          created_at?: string
          feedback?: string | null
          feedback_audio_url?: string | null
          feedback_by?: string | null
          id?: string
          images?: string[]
          notes?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
          week_start?: string
        }
        Update: {
          audio_url?: string | null
          created_at?: string
          feedback?: string | null
          feedback_audio_url?: string | null
          feedback_by?: string | null
          id?: string
          images?: string[]
          notes?: string
          updated_at?: string
          user_id?: string
          video_url?: string | null
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "servant_preparations_feedback_by_fkey"
            columns: ["feedback_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_month_items: {
        Row: {
          assigned_servant_id: string | null
          created_at: string
          created_by: string | null
          id: string
          notes: string
          slot_key: string
          title: string
          week_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_servant_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string
          slot_key: string
          title: string
          week_id: string
        }
        Update: {
          assigned_servant_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string
          slot_key?: string
          title?: string
          week_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_month_items_assigned_servant_id_fkey"
            columns: ["assigned_servant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_month_items_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_month_items_week_id_fkey"
            columns: ["week_id"]
            isOneToOne: false
            referencedRelation: "service_month_weeks"
            referencedColumns: ["id"]
          },
        ]
      }
      service_month_weeks: {
        Row: {
          created_at: string
          id: string
          program_month: number
          program_year: number
          service_date: string
          week_no: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          program_month: number
          program_year: number
          service_date: string
          week_no: number
        }
        Update: {
          created_at?: string
          id?: string
          program_month?: number
          program_year?: number
          service_date?: string
          week_no?: number
        }
        Relationships: []
      }
      service_years: {
        Row: {
          created_at: string
          end_date: string
          id: string
          is_current: boolean
          label: string | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          is_current?: boolean
          label?: string | null
          start_date: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          is_current?: boolean
          label?: string | null
          start_date?: string
        }
        Relationships: []
      }
      spiritual_daily_logs: {
        Row: {
          activity_type: string
          created_at: string
          day: number
          id: string
          month: number
          notes: string | null
          points: number
          user_id: string
          year: number
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string
          day: number
          id?: string
          month: number
          notes?: string | null
          points?: number
          user_id: string
          year: number
        }
        Update: {
          activity_type?: string
          created_at?: string
          day?: number
          id?: string
          month?: number
          notes?: string | null
          points?: number
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "spiritual_daily_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestions: {
        Row: {
          audio_url: string | null
          body: string
          created_at: string
          id: string
          images: string[]
          replied_at: string | null
          reply: string | null
          reply_by: string | null
          status: string
          target_type: string
          target_user_id: string | null
          user_id: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          body: string
          created_at?: string
          id?: string
          images?: string[]
          replied_at?: string | null
          reply?: string | null
          reply_by?: string | null
          status?: string
          target_type?: string
          target_user_id?: string | null
          user_id?: string
          video_url?: string | null
        }
        Update: {
          audio_url?: string | null
          body?: string
          created_at?: string
          id?: string
          images?: string[]
          replied_at?: string | null
          reply?: string | null
          reply_by?: string | null
          status?: string
          target_type?: string
          target_user_id?: string | null
          user_id?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suggestions_reply_by_fkey"
            columns: ["reply_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestions_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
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
      visitations: {
        Row: {
          created_at: string
          id: string
          member_id: string
          method: string
          note: string
          servant_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          method?: string
          note?: string
          servant_id?: string
          week_start?: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          method?: string
          note?: string
          servant_id?: string
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_service_month_item: {
        Args: { _month: number; _title: string; _week: number; _year: number }
        Returns: string
      }
      admin_absence: {
        Args: { _offset?: number }
        Returns: {
          academic_year: string
          full_name: string
          id: string
          visited: boolean
        }[]
      }
      admin_absence_by_type: {
        Args: { _offset?: number; _type?: string }
        Returns: {
          academic_year: string
          full_name: string
          id: string
          visited: boolean
        }[]
      }
      admin_add_servant: {
        Args: {
          _address: string
          _birth: string
          _name: string
          _phone: string
        }
        Returns: string
      }
      admin_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          academic_year: string
          avatar: string
          balance: number
          class_name: string
          created_at: string
          full_name: string
          id: string
          is_registered: boolean
          points: number
          status: string
        }[]
      }
      admin_notify_absent: { Args: { _year: string }; Returns: number }
      admin_prep_status: {
        Args: { _offset?: number }
        Returns: {
          full_name: string
          images: string[]
          notes: string
          submitted: boolean
          submitted_at: string
          user_id: string
          visits: number
        }[]
      }
      admin_promote_academic_years: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_quiz_results: {
        Args: { _quiz: string }
        Returns: {
          academic_year: string
          created_at: string
          full_name: string
          max_score: number
          score: number
        }[]
      }
      admin_remove_member: { Args: { _member: string }; Returns: undefined }
      admin_review_log: {
        Args: {
          _log_id: string
          _points: number
          _reason: string
          _status: string
        }
        Returns: undefined
      }
      admin_review_quiz: {
        Args: { _approve: boolean; _note?: string; _quiz: string }
        Returns: undefined
      }
      admin_servant_attendance: {
        Args: { _offset?: number }
        Returns: {
          attended: boolean
          attended_at: string
          full_name: string
          user_id: string
        }[]
      }
      admin_servants: {
        Args: Record<PropertyKey, never>
        Returns: {
          birth_date: string
          created_at: string
          full_name: string
          id: string
          is_registered: boolean
          status: string
        }[]
      }
      admin_service_year_leaderboard: {
        Args: { _service_year: string }
        Returns: {
          academic_year: string
          full_name: string
          id: string
          points: number
          quizzes: number
        }[]
      }
      admin_set_account_type: {
        Args: { _member: string; _type: string }
        Returns: undefined
      }
      admin_set_redemption: {
        Args: { _id: string; _note: string; _status: string }
        Returns: undefined
      }
      admin_signups: {
        Args: { _ann: string }
        Returns: {
          academic_year: string
          created_at: string
          full_name: string
          user_id: string
        }[]
      }
      admin_start_service_year: {
        Args: { _end_date: string; _label: string; _start_date: string }
        Returns: string
      }
      admin_visit_report: {
        Args: { _offset?: number }
        Returns: {
          academic_year: string
          created_at: string
          member: string
          method: string
          note: string
          servant: string
        }[]
      }
      answer_question: {
        Args: { _choice: number; _question: string }
        Returns: Json
      }
      archive_and_promote_service_year: {
        Args: { _end_date: string; _new_year_name: string; _start_date: string }
        Returns: undefined
      }
      balance_of: { Args: { _uid: string }; Returns: number }
      birthdays: {
        Args: { _month: number }
        Returns: {
          academic_year: string
          avatar: string
          day: number
          full_name: string
          id: string
          photo_url: string
        }[]
      }
      can_view_contacts: { Args: { _uid: string }; Returns: boolean }
      claim_service_month_item: {
        Args: { _item_id: string; _servant_id: string }
        Returns: undefined
      }
      complete_reading: { Args: { _reading: string }; Returns: number }
      ensure_service_month: {
        Args: { _month: number; _year: number }
        Returns: undefined
      }
      get_attendance_stats: {
        Args: { _academic_year?: string; _date: string }
        Returns: Json
      }
      get_daily_absent_list: {
        Args: { _academic_year?: string; _account_type?: string; _date: string }
        Returns: {
          academic_year: string
          account_type: string
          avatar: string
          full_name: string
          notes: string
          person_id: string
          phone: string
          photo_url: string
        }[]
      }
      get_daily_attendance: {
        Args: { _academic_year?: string; _account_type: string; _date: string }
        Returns: {
          academic_year: string
          attendance_status: string
          full_name: string
          person_id: string
        }[]
      }
      get_my_unread_count: { Args: Record<PropertyKey, never>; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _uid: string }; Returns: boolean }
      is_current_week: {
        Args: { _m: number; _w: number; _y: number }
        Returns: boolean
      }
      is_owner: { Args: { _uid: string }; Returns: boolean }
      is_servant: { Args: { _uid: string }; Returns: boolean }
      leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          full_name: string
          id: string
          points: number
        }[]
      }
      leaderboard_years: {
        Args: Record<PropertyKey, never>
        Returns: {
          academic_year: string
          avatar: string
          full_name: string
          id: string
          photo_url: string
          points: number
        }[]
      }
      mark_servant_attendance: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      member_visit_history: {
        Args: { _member: string }
        Returns: {
          created_at: string
          method: string
          note: string
          servant: string
          week_start: string
        }[]
      }
      my_contact: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          birth_date: string
          phone: string
        }[]
      }
      my_deductions: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          created_at: string
          reason: string
        }[]
      }
      my_permissions: { Args: Record<PropertyKey, never>; Returns: Json }
      my_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      notify_missing_preparations: {
        Args: { _offset?: number }
        Returns: number
      }
      owner_list_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          can_view_contacts: boolean
          full_name: string
          is_admin: boolean
          is_owner: boolean
          user_id: string
        }[]
      }
      owner_set_staff: {
        Args: { _can_view: boolean; _is_admin: boolean; _user: string }
        Returns: undefined
      }
      points_of: { Args: { _uid: string }; Returns: number }
      promote_academic_years: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      quiz_league: {
        Args: Record<PropertyKey, never>
        Returns: {
          academic_year: string
          avatar: string
          full_name: string
          id: string
          photo_url: string
          points: number
          quizzes: number
        }[]
      }
      quiz_open: { Args: { _quiz: string }; Returns: boolean }
      quiz_questions_for: {
        Args: { _quiz: string }
        Returns: {
          id: string
          options: string[]
          points: number
          question: string
        }[]
      }
      quiz_questions_v2: {
        Args: { _quiz: string }
        Returns: {
          correct: number
          id: string
          image_url: string
          is_correct: boolean
          my_choice: number
          options: string[]
          points: number
          question: string
        }[]
      }
      record_daily_attendance: {
        Args: {
          _date: string
          _notes?: string
          _person_id: string
          _status: string
        }
        Returns: undefined
      }
      redeem_gift: { Args: { _gift_id: string }; Returns: undefined }
      register_church_fast: {
        Args: {
          _day_of_fast: number
          _fast_id: string
          _fast_name: string
          _points: number
        }
        Returns: undefined
      }
      servant_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          academic_year: string
          active_this_week: boolean
          avatar: string
          full_name: string
          id: string
          photo_url: string
          visited: boolean
        }[]
      }
      servant_report_absence_alert: {
        Args: { _message: string }
        Returns: undefined
      }
      servant_submit_quiz: {
        Args: {
          _closes_at: string
          _opens_at: string
          _questions: Json
          _source?: string
          _title: string
        }
        Returns: string
      }
      servant_week_preps: {
        Args: { _week?: string }
        Returns: {
          audio_url: string
          avatar: string
          full_name: string
          images: string[]
          notes: string
          updated_at: string
          user_id: string
          video_url: string
        }[]
      }
      service_month_data: {
        Args: { _month: number; _year: number }
        Returns: {
          assigned_servant_id: string
          item_id: string
          notes: string
          servant_name: string
          service_date: string
          slot_key: string
          title: string
          week_no: number
        }[]
      }
      service_year_points: {
        Args: { _service_year?: string; _uid: string }
        Returns: number
      }
      set_quiz_manual_open: {
        Args: { _open: boolean; _quiz: string }
        Returns: undefined
      }
      signup_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          announcement_id: string
          n: number
        }[]
      }
      spin_wheel_reward: { Args: { _points?: number }; Returns: number }
      staff_add_member: {
        Args: {
          _address: string
          _birth: string
          _name: string
          _phone: string
          _year: string
        }
        Returns: string
      }
      staff_get_extra: {
        Args: { _id: string }
        Returns: {
          phone2: string
          staff_notes: string
        }[]
      }
      staff_set_extra: {
        Args: { _id: string; _notes: string; _phone2: string }
        Returns: undefined
      }
      staff_update_person: {
        Args: {
          _address: string
          _birth: string
          _id: string
          _name: string
          _phone: string
          _year: string
        }
        Returns: undefined
      }
      submit_quiz: { Args: { _answers: Json; _quiz: string }; Returns: Json }
      update_my_contact: {
        Args: {
          _academic_year: string
          _address: string
          _birth_date: string
          _name: string
          _phone: string
        }
        Returns: undefined
      }
      update_my_photo: { Args: { _photo: string }; Returns: undefined }
      update_my_profile: {
        Args: { _avatar: string; _class: string; _name: string }
        Returns: undefined
      }
      update_quiz_schedule: {
        Args: { _closes_at: string; _opens_at: string; _quiz: string }
        Returns: undefined
      }
      view_contact: {
        Args: { _member: string }
        Returns: {
          address: string
          birth_date: string
          phone: string
        }[]
      }
      visit_archive: {
        Args: Record<PropertyKey, never>
        Returns: {
          academic_year: string
          created_at: string
          id: string
          member: string
          member_id: string
          method: string
          note: string
          servant: string
        }[]
      }
      week_start: { Args: { _offset?: number }; Returns: string }
      weekly_leaderboard: {
        Args: { _offset?: number }
        Returns: {
          activities: number
          avatar: string
          full_name: string
          id: string
          points: number
          rank: number
        }[]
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
