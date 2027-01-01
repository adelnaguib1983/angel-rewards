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
      academic_stages: {
        Row: {
          church_id: string | null
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "academic_stages_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_logs: {
        Row: {
          activity: string
          admin_note: string | null
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            columns: ["church_id", "activity"]
            isOneToOne: false
            referencedRelation: "activity_settings"
            referencedColumns: ["church_id", "key"]
          },
          {
            foreignKeyName: "activity_logs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_settings: {
        Row: {
          church_id: string
          emoji: string
          key: string
          label: string
          points: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          church_id?: string
          emoji: string
          key: string
          label: string
          points?: number
          sort?: number
        }
        Update: {
          church_id?: string
          emoji?: string
          key?: string
          label?: string
          points?: number
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "activity_settings_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_permissions: {
        Row: {
          can_view_contacts: boolean
          church_id: string | null
          is_owner: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_view_contacts?: boolean
          church_id?: string | null
          is_owner?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          can_view_contacts?: boolean
          church_id?: string | null
          is_owner?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_permissions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      announcement_signups: {
        Row: {
          announcement_id: string
          church_id: string | null
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          church_id?: string | null
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          church_id?: string | null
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
          {
            foreignKeyName: "announcement_signups_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          body: string
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
          created_at?: string
          created_by?: string
          event_date?: string | null
          id?: string
          image_url?: string | null
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          church_id: string | null
          created_at: string
          description: string | null
          emoji: string
          id: string
          name: string
          threshold: number
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name: string
          threshold?: number
        }
        Update: {
          church_id?: string | null
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          name?: string
          threshold?: number
        }
        Relationships: [
          {
            foreignKeyName: "badges_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      churches: {
        Row: {
          admin_id: string | null
          code: string
          created_at: string
          id: string
          is_main: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          admin_id?: string | null
          code: string
          created_at?: string
          id?: string
          is_main?: boolean
          name: string
        }
        Update: {
          admin_id?: string | null
          code?: string
          created_at?: string
          id?: string
          is_main?: boolean
          name?: string
        }
        Relationships: []
      }
      contact_access_log: {
        Row: {
          admin_id: string
          church_id: string | null
          created_at: string
          id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          church_id?: string | null
          created_at?: string
          id?: string
          member_id: string
        }
        Update: {
          admin_id?: string
          church_id?: string | null
          created_at?: string
          id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_access_log_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_attendance: {
        Row: {
          attendance_date: string
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "daily_attendance_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          points?: number
          reading_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_readings_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          church_id: string | null
          created_at: string
          id: string
          parent_id: string | null
          read_at: string | null
          recipient_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body?: string
          church_id?: string | null
          created_at?: string
          id?: string
          parent_id?: string | null
          read_at?: string | null
          recipient_id: string
          sender_id?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          church_id?: string | null
          created_at?: string
          id?: string
          parent_id?: string | null
          read_at?: string | null
          recipient_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "direct_messages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      gifts: {
        Row: {
          active: boolean
          audience: string
          church_id: string | null
          cost: number
          created_at: string
          description: string | null
          emoji: string
          id: string
          image_url: string | null
          name: string
          stock: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          audience?: string
          church_id?: string | null
          cost?: number
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          image_url?: string | null
          name: string
          stock?: number
        }
        Update: {
          active?: boolean
          audience?: string
          church_id?: string | null
          cost?: number
          created_at?: string
          description?: string | null
          emoji?: string
          id?: string
          image_url?: string | null
          name?: string
          stock?: number
        }
        Relationships: [
          {
            foreignKeyName: "gifts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      member_notifications: {
        Row: {
          announcement_id: string | null
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "member_notifications_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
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
      message_reactions: {
        Row: {
          church_id: string | null
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id?: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          church_id: string | null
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
          church_id?: string | null
          created_at?: string
          id?: string
          kind: string
          message: string
          read?: boolean
          ref_id?: string | null
        }
        Update: {
          actor_id?: string | null
          church_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          message?: string
          read?: boolean
          ref_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      point_adjustments: {
        Row: {
          admin_id: string | null
          amount: number
          church_id: string | null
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
          church_id?: string | null
          created_at?: string
          id?: string
          log_id?: string | null
          reason: string
          user_id: string
        }
        Update: {
          admin_id?: string | null
          amount?: number
          church_id?: string | null
          created_at?: string
          id?: string
          log_id?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "point_adjustments_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_comments: {
        Row: {
          body: string
          church_id: string | null
          created_at: string
          id: string
          prep_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          church_id?: string | null
          created_at?: string
          id?: string
          prep_id: string
          user_id?: string
        }
        Update: {
          body?: string
          church_id?: string | null
          created_at?: string
          id?: string
          prep_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_comments_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prep_comments_prep_id_fkey"
            columns: ["prep_id"]
            isOneToOne: false
            referencedRelation: "servant_preparations"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_reactions: {
        Row: {
          church_id: string | null
          created_at: string
          emoji: string
          prep_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          emoji: string
          prep_id: string
          user_id?: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          emoji?: string
          prep_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_reactions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prep_reactions_prep_id_fkey"
            columns: ["prep_id"]
            isOneToOne: false
            referencedRelation: "servant_preparations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          academic_year: string | null
          account_type: string
          address: string | null
          avatar: string
          birth_date: string | null
          church_id: string | null
          class_name: string | null
          confession_father: string | null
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
          church_id?: string | null
          class_name?: string | null
          confession_father?: string | null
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
          church_id?: string | null
          class_name?: string | null
          confession_father?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          phone2?: string | null
          photo_url?: string | null
          staff_notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          church_id: string | null
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          church_id?: string | null
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          church_id?: string | null
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_answers: {
        Row: {
          choice: number
          church_id: string | null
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
          church_id?: string | null
          correct: boolean
          created_at?: string
          id?: string
          question_id: string
          quiz_id: string
          user_id: string
        }
        Update: {
          choice?: number
          church_id?: string | null
          correct?: boolean
          created_at?: string
          id?: string
          question_id?: string
          quiz_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_answers_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_attempts: {
        Row: {
          church_id: string | null
          created_at: string
          id: string
          max_score: number
          quiz_id: string
          score: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          id?: string
          max_score: number
          quiz_id: string
          score: number
          user_id: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          max_score?: number
          quiz_id?: string
          score?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_question_opens: {
        Row: {
          church_id: string | null
          opened_at: string
          question_id: string
          quiz_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          opened_at?: string
          question_id: string
          quiz_id: string
          user_id: string
        }
        Update: {
          church_id?: string | null
          opened_at?: string
          question_id?: string
          quiz_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_question_opens_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_question_opens_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "quiz_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quiz_question_opens_quiz_id_fkey"
            columns: ["quiz_id"]
            isOneToOne: false
            referencedRelation: "quizzes"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_questions: {
        Row: {
          church_id: string | null
          correct: number
          id: string
          image_url: string | null
          options: string[]
          points: number
          question: string
          quiz_id: string
          sort: number
          time_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          correct: number
          id?: string
          image_url?: string | null
          options: string[]
          points?: number
          question: string
          quiz_id: string
          sort?: number
          time_seconds?: number | null
        }
        Update: {
          church_id?: string | null
          correct?: number
          id?: string
          image_url?: string | null
          options?: string[]
          points?: number
          question?: string
          quiz_id?: string
          sort?: number
          time_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          audience: string
          church_id: string | null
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
          audience?: string
          church_id?: string | null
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
          audience?: string
          church_id?: string | null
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
        Relationships: [
          {
            foreignKeyName: "quizzes_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_completions: {
        Row: {
          church_id: string | null
          created_at: string
          id: string
          reading_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          id?: string
          reading_id: string
          user_id: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          reading_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reading_completions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "redemptions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          church_id: string | null
          created_at: string
          id: string
          servant_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          id?: string
          servant_id?: string
          week_start?: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          servant_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "servant_attendance_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      servant_mentees: {
        Row: {
          church_id: string | null
          created_at: string | null
          id: string
          mentee_id: string
          servant_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string | null
          id?: string
          mentee_id: string
          servant_id: string
        }
        Update: {
          church_id?: string | null
          created_at?: string | null
          id?: string
          mentee_id?: string
          servant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "servant_mentees_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "servant_preparations_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "service_month_items_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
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
          church_id: string | null
          created_at: string
          id: string
          program_month: number
          program_year: number
          service_date: string
          week_no: number
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          id?: string
          program_month: number
          program_year: number
          service_date: string
          week_no: number
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          program_month?: number
          program_year?: number
          service_date?: string
          week_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "service_month_weeks_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      service_years: {
        Row: {
          church_id: string | null
          created_at: string
          end_date: string
          id: string
          is_current: boolean
          label: string | null
          start_date: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          created_at?: string
          end_date: string
          id?: string
          is_current?: boolean
          label?: string | null
          start_date: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          end_date?: string
          id?: string
          is_current?: boolean
          label?: string | null
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_years_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      spiritual_daily_logs: {
        Row: {
          activity_type: string
          church_id: string | null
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
          church_id?: string | null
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
          church_id?: string | null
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
            foreignKeyName: "spiritual_daily_logs_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spiritual_daily_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suggestion_comments: {
        Row: {
          body: string | null
          church_id: string | null
          created_at: string
          id: string
          media_kind: string | null
          media_url: string | null
          suggestion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          church_id?: string | null
          created_at?: string
          id?: string
          media_kind?: string | null
          media_url?: string | null
          suggestion_id: string
          user_id?: string
        }
        Update: {
          body?: string | null
          church_id?: string | null
          created_at?: string
          id?: string
          media_kind?: string | null
          media_url?: string | null
          suggestion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suggestion_comments_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestion_comments_suggestion_id_fkey"
            columns: ["suggestion_id"]
            isOneToOne: false
            referencedRelation: "suggestions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suggestion_comments_user_id_fkey"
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
          church_id: string | null
          created_at: string
          id: string
          images: string[]
          origin: string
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
          church_id?: string | null
          created_at?: string
          id?: string
          images?: string[]
          origin?: string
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
          church_id?: string | null
          created_at?: string
          id?: string
          images?: string[]
          origin?: string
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
            foreignKeyName: "suggestions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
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
          {
            foreignKeyName: "suggestions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          church_id: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          church_id?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      visitations: {
        Row: {
          church_id: string | null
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
          church_id?: string | null
          created_at?: string
          id?: string
          member_id: string
          method?: string
          note?: string
          servant_id?: string
          week_start?: string
        }
        Update: {
          church_id?: string | null
          created_at?: string
          id?: string
          member_id?: string
          method?: string
          note?: string
          servant_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "visitations_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
      }
      wheel_questions: {
        Row: {
          church_id: string | null
          correct: number
          created_at: string
          created_by: string | null
          id: string
          options: string[]
          question: string
          sector: string
          source: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          church_id?: string | null
          correct?: number
          created_at?: string
          created_by?: string | null
          id?: string
          options: string[]
          question: string
          sector?: string
          source?: string
          stage: string
        }
        Update: {
          church_id?: string | null
          correct?: number
          created_at?: string
          created_by?: string | null
          id?: string
          options?: string[]
          question?: string
          sector?: string
          source?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "wheel_questions_church_id_fkey"
            columns: ["church_id"]
            isOneToOne: false
            referencedRelation: "churches"
            referencedColumns: ["id"]
          },
        ]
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
      admin_account_info: {
        Args: { _member: string }
        Returns: {
          academic_year: string
          address: string
          birth_date: string
          class_name: string
          confession_father: string
          created_at: string
          email: string
          last_sign_in_at: string
          phone: string
          phone2: string
          status: string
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
      admin_redemption_history: {
        Args: Record<PropertyKey, never>
        Returns: {
          admin_note: string
          balance_after: number
          balance_before: number
          cost: number
          created_at: string
          gift_emoji: string
          gift_id: string
          gift_name: string
          id: string
          status: string
          user_gift_times: number
          user_id: string
          user_times: number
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
      admin_set_confession_father: {
        Args: { _father: string; _member: string }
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
      can_read_message_media: { Args: { _path: string }; Returns: boolean }
      can_read_suggestion: { Args: { _sid: string }; Returns: boolean }
      can_see_audience: {
        Args: { _aud: string; _uid: string }
        Returns: boolean
      }
      can_view_contacts: { Args: { _uid: string }; Returns: boolean }
      check_church_code: { Args: { _code: string }; Returns: string }
      claim_service_month_item: {
        Args: { _item_id: string; _servant_id: string }
        Returns: undefined
      }
      complete_reading: { Args: { _reading: string }; Returns: number }
      ensure_service_month: {
        Args: { _month: number; _year: number }
        Returns: undefined
      }
      export_backup: { Args: Record<PropertyKey, never>; Returns: Json }
      file_church_ok: { Args: { _name: string }; Returns: boolean }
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
      list_message_contacts: {
        Args: { _type?: string }
        Returns: {
          account_type: string
          avatar: string
          full_name: string
          id: string
          photo_url: string
        }[]
      }
      mark_messages_read: { Args: { _from: string }; Returns: number }
      mark_servant_attendance: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      member_points_history: { Args: { _uid: string }; Returns: Json }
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
      my_church_id: { Args: Record<PropertyKey, never>; Returns: string }
      my_contact: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          birth_date: string
          confession_father: string
          phone: string
        }[]
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_type: string
          avatar: string
          full_name: string
          last_at: string
          last_body: string
          other_id: string
          photo_url: string
          unread: number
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
      notify_servants_daily: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      notify_today_birthdays: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      open_quiz_question: { Args: { _question: string }; Returns: Json }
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
      people_photos: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          photo_url: string
        }[]
      }
      person_points_details: {
        Args: { _month: number; _type: string; _uid: string; _year: number }
        Returns: {
          code: string
          d: string
          points: number
          src: string
          wk: number
        }[]
      }
      points_of: { Args: { _uid: string }; Returns: number }
      points_year_board: {
        Args: { _type: string; _year: number }
        Returns: {
          avatar: string
          full_name: string
          id: string
          months: number[]
          photo_url: string
          total: number
        }[]
      }
      promote_academic_years: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      push_hook_post: { Args: { _body: Json }; Returns: undefined }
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
      quiz_prev_done: {
        Args: { _question: string; _uid: string }
        Returns: boolean
      }
      quiz_q_done: {
        Args: { _question: string; _uid: string }
        Returns: boolean
      }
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
          expired: boolean
          id: string
          image_url: string
          is_correct: boolean
          locked: boolean
          my_choice: number
          opened_at: string
          options: string[]
          points: number
          question: string
          server_now: string
          time_seconds: number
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
      register_push_subscription: {
        Args: { _auth: string; _endpoint: string; _p256dh: string }
        Returns: undefined
      }
      seed_church: { Args: { _cid: string }; Returns: undefined }
      servant_balance_of: { Args: { _uid: string }; Returns: number }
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
      servant_month_preps: {
        Args: { _month: number; _year: number }
        Returns: {
          audio_url: string
          avatar: string
          comments: Json
          feedback: string
          feedback_audio_url: string
          feedback_by_name: string
          full_name: string
          id: string
          images: string[]
          notes: string
          photo_url: string
          reactions: Json
          updated_at: string
          user_id: string
          video_url: string
          week_start: string
        }[]
      }
      servant_points_board: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar: string
          full_name: string
          id: string
          photo_url: string
          total: number
        }[]
      }
      servant_points_months: {
        Args: { _uid: string; _year: number }
        Returns: {
          m: number
          points: number
        }[]
      }
      servant_prep_months: {
        Args: { _year: number }
        Returns: {
          m: number
          n: number
        }[]
      }
      servant_report_absence_alert: {
        Args: { _message: string }
        Returns: undefined
      }
      servant_service_points: { Args: { _uid: string }; Returns: number }
      servant_submit_quiz: {
        Args: {
          _audience?: string
          _closes_at: string
          _opens_at: string
          _questions: Json
          _source?: string
          _title: string
        }
        Returns: string
      }
      servant_wallet: { Args: Record<PropertyKey, never>; Returns: Json }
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
      staff_get_person: {
        Args: { _id: string }
        Returns: {
          academic_year: string
          address: string
          birth_date: string
          confession_father: string
          full_name: string
          phone: string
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
          _confession_father?: string
          _id: string
          _name: string
          _phone: string
          _year: string
        }
        Returns: undefined
      }
      submit_quiz: { Args: { _answers: Json; _quiz: string }; Returns: Json }
      tenantize: { Args: Record<PropertyKey, never>; Returns: number }
      unread_messages_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      update_my_contact: {
        Args: {
          _academic_year: string
          _address: string
          _birth_date: string
          _confession_father?: string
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
          confession_father: string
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
