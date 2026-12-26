import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession, setSessionCookie } from "@/lib/auth";
import { loginSchema, normalizeIndianPhone } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.issues[0]?.message || "अमान्य लॉगिन जानकारी।";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const { identifier, password, role } = parsed.data;
    const isEmail = identifier.includes("@");
    const sql = getDb();

    const rows = isEmail
      ? await sql`
          SELECT id, role, name, class_name, roll_no, phone, email, password_hash, created_at, last_seen_at
          FROM users
          WHERE LOWER(email) = ${identifier.toLowerCase()}
          LIMIT 1
        `
      : await sql`
          SELECT id, role, name, class_name, roll_no, phone, email, password_hash, created_at, last_seen_at
          FROM users
          WHERE phone = ${normalizeIndianPhone(identifier)}
          LIMIT 1
        `;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "यह मोबाइल नंबर / ईमेल पंजीकृत नहीं है।" },
        { status: 401 }
      );
    }

    const userRow = rows[0] as Record<string, unknown>;
    const valid = await bcrypt.compare(password, String(userRow.password_hash));
    if (!valid) {
      return NextResponse.json(
        { error: "गलत पासवर्ड! कृपया सही पासवर्ड दर्ज करें।" },
        { status: 401 }
      );
    }

    if (role && userRow.role !== role) {
      return NextResponse.json(
        {
          error:
            role === "teacher"
              ? "यह खाता शिक्षक खाता नहीं है। कृपया 'छात्र लॉगिन' चुनें।"
              : "यह शिक्षक खाता है। कृपया 'शिक्षक लॉगिन' टैब चुनें।",
        },
        { status: 403 }
      );
    }

    const { token, expiresAt } = await createSession(String(userRow.id));
    await setSessionCookie(token, expiresAt);

    return NextResponse.json({
      user: {
        id: userRow.id,
        role: userRow.role,
        name: userRow.name,
        class_name: userRow.class_name,
        roll_no: userRow.roll_no,
        phone: userRow.phone,
        email: userRow.email,
        created_at: userRow.created_at,
        last_seen_at: userRow.last_seen_at,
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "लॉगिन करने में समस्या आई। कृपया पुनः प्रयास करें।" },
      { status: 500 }
    );
  }
}
