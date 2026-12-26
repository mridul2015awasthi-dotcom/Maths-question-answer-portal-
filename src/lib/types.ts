export type UserRole = "student" | "teacher";

export interface SessionUser {
  id: string;
  role: UserRole;
  name: string;
  class_name: string | null;
  roll_no: string | null;
  phone: string;
  email: string | null;
  created_at: string;
  last_seen_at: string;
}

export interface PortalSettings {
  school_name: string;
  portal_title: string;
  teacher_name: string;
  teacher_whatsapp: string;
  announcement_text: string;
}

export interface QuestionItem {
  id: string;
  student_id: string;
  batch_id: string | null;
  student_name: string;
  student_class: string | null;
  student_roll_no?: string | null;
  student_phone?: string | null;
  subject_topic: string;
  question_text: string;
  question_image_url: string | null;
  answer_text: string;
  answer_image_url: string | null;
  status: "pending" | "answered";
  visibility: "public" | "private";
  answered_by_name?: string | null;
  answered_at: string | null;
  created_at: string;
  updated_at: string;
  is_hidden?: boolean;
}

export interface StudentDirectoryItem {
  id: string;
  name: string;
  class_name: string | null;
  roll_no: string | null;
  phone: string;
  email: string | null;
  created_at: string;
  last_seen_at: string;
  total_questions: number;
  pending_questions: number;
  answered_questions: number;
}

export interface PublicStats {
  total_questions: number;
  answered_questions: number;
  pending_questions: number;
  total_students: number;
}
