import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "अमान्य जानकारी।";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { name, class_name, roll_no, phone, email, password } = parsed.data;
    const normalizedEmail = email ? email.toLowerCase() : null;
    const sql = getDb();

    const existingPhone = await sql`
      SELECT id FROM users WHERE phone = ${phone} LIMIT 1
    `;
    if (existingPhone.length > 0) {
      return NextResponse.json(
        {
          error:
            "यह मोबाइल नंबर पहले से पंजीकृत है। कृपया 'लॉगिन करें' टैब से साइन इन करें।",
        },
        { status: 409 }
      );
    }

    if (normalizedEmail) {
      const existingEmail = await sql`
        SELECT id FROM users WHERE email = ${normalizedEmail} LIMIT 1
      `;
      if (existingEmail.length > 0) {
        return NextResponse.json(
          { error: "यह ईमेल पहले से पंजीकृत है।" },
          { status: 409 }
        );
      }
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const inserted = await sql`
      INSERT INTO users (role, name, class_name, roll_no, phone, email, password_hash)
      VALUES (
        'student',
        ${name},
        ${class_name},
        ${roll_no || null},
        ${phone},
        ${normalizedEmail},
        ${passwordHash}
      )
      RETURNING id, role, name, class_name, roll_no, phone, email, created_at, last_seen_at
    `;

    const user = inserted[0] as Record<string, unknown>;
    const { token, expiresAt } = await createSession(String(user.id));
    await setSessionCookie(token, expiresAt);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "खाता बनाने में समस्या आई। कृपया पुनः प्रयास करें।" },
      { status: 500 }
    );
  }
}
