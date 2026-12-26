import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getPortalSettings } from "@/lib/settings";
import { settingsUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPortalSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया लॉगिन करें।" }, { status: 401 });
    }
    if (user.role !== "teacher") {
      return NextResponse.json(
        { error: "केवल शिक्षक सेटिंग्स बदल सकते हैं।" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "अमान्य सेटिंग्स।" },
        { status: 400 }
      );
    }

    const {
      school_name,
      portal_title,
      teacher_name,
      teacher_whatsapp,
      announcement_text,
    } = parsed.data;
    const sql = getDb();

    const updated = await sql`
      UPDATE portal_settings
      SET
        school_name = ${school_name},
        portal_title = ${portal_title},
        teacher_name = ${teacher_name},
        teacher_whatsapp = ${teacher_whatsapp},
        announcement_text = ${announcement_text || ""},
        updated_at = NOW()
      WHERE id = 1
      RETURNING school_name, portal_title, teacher_name, teacher_whatsapp, announcement_text
    `;

    return NextResponse.json({ settings: updated[0] });
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json(
      { error: "सेटिंग्स सेव नहीं हो सकीं।" },
      { status: 500 }
    );
  }
}
