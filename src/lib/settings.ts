import { getDb } from "./db";
import {
  DEFAULT_PORTAL_TITLE,
  DEFAULT_SCHOOL_NAME,
  DEFAULT_TEACHER_NAME,
  DEFAULT_TEACHER_PHONE,
} from "./constants";
import type { PortalSettings } from "./types";

export async function getPortalSettings(): Promise<PortalSettings> {
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT school_name, portal_title, teacher_name, teacher_whatsapp, announcement_text
      FROM portal_settings
      WHERE id = 1
      LIMIT 1
    `;
    if (rows.length > 0) {
      const r = rows[0] as Record<string, unknown>;
      return {
        school_name: String(r.school_name || DEFAULT_SCHOOL_NAME),
        portal_title: String(r.portal_title || DEFAULT_PORTAL_TITLE),
        teacher_name: String(r.teacher_name || DEFAULT_TEACHER_NAME),
        teacher_whatsapp: String(r.teacher_whatsapp || DEFAULT_TEACHER_PHONE),
        announcement_text: String(r.announcement_text || ""),
      };
    }
  } catch {
    // Fallback to defaults if DB temporarily unavailable during static build
  }
  return {
    school_name: DEFAULT_SCHOOL_NAME,
    portal_title: DEFAULT_PORTAL_TITLE,
    teacher_name: DEFAULT_TEACHER_NAME,
    teacher_whatsapp: DEFAULT_TEACHER_PHONE,
    announcement_text: "",
  };
}
