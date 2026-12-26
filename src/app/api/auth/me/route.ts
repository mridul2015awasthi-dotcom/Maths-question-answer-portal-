import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "कृपया पहले लॉगिन करें।" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "अमान्य जानकारी।" },
        { status: 400 }
      );
    }

    const { name, class_name, roll_no, email } = parsed.data;
    const normalizedEmail = email ? email.toLowerCase() : null;
    const sql = getDb();

    if (normalizedEmail) {
      const clash = await sql`
        SELECT id FROM users WHERE LOWER(email) = ${normalizedEmail} AND id <> ${user.id} LIMIT 1
      `;
      if (clash.length > 0) {
        return NextResponse.json(
          { error: "यह ईमेल किसी अन्य खाते से जुड़ा है।" },
          { status: 409 }
        );
      }
    }

    const updated = await sql`
      UPDATE users
      SET
        name = ${name},
        class_name = ${user.role === "teacher" ? user.class_name : class_name || user.class_name},
        roll_no = ${user.role === "teacher" ? null : roll_no || null},
        email = ${normalizedEmail},
        last_seen_at = NOW()
      WHERE id = ${user.id}
      RETURNING id, role, name, class_name, roll_no, phone, email, created_at, last_seen_at
    `;

    return NextResponse.json({ user: updated[0] });
  } catch (err) {
    console.error("Profile update error:", err);
    return NextResponse.json(
      { error: "प्रोफ़ाइल अपडेट नहीं हो सकी।" },
      { status: 500 }
    );
  }
}
