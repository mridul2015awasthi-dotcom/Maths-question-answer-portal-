import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import {
  DEFAULT_PORTAL_TITLE,
  DEFAULT_SCHOOL_NAME,
  DEFAULT_TEACHER_NAME,
  DEFAULT_TEACHER_PHONE,
} from "../src/lib/constants";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is missing. Run `vercel env pull` first.");
  }

  const sql = neon(url);
  console.log("Applying PostgreSQL schema...");

  await sql`CREATE EXTENSION IF NOT EXISTS pgcrypto;`;

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
      name TEXT NOT NULL,
      class_name TEXT,
      roll_no TEXT,
      phone TEXT NOT NULL UNIQUE,
      email TEXT UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS questions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      batch_id UUID,
      class_name TEXT,
      subject_topic TEXT NOT NULL DEFAULT 'अन्य (Other)',
      question_text TEXT NOT NULL DEFAULT '',
      question_image_url TEXT,
      answer_text TEXT NOT NULL DEFAULT '',
      answer_image_url TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'answered')),
      visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'private')),
      answered_by UUID REFERENCES users(id) ON DELETE SET NULL,
      answered_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_questions_status_created ON questions(status, created_at DESC);
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_questions_student_created ON questions(student_id, created_at DESC);
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_questions_visibility_created ON questions(visibility, created_at DESC);
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS student_hidden_questions (
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, question_id)
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS portal_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      school_name TEXT NOT NULL,
      portal_title TEXT NOT NULL,
      teacher_name TEXT NOT NULL,
      teacher_whatsapp TEXT NOT NULL,
      announcement_text TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    INSERT INTO portal_settings (id, school_name, portal_title, teacher_name, teacher_whatsapp, announcement_text)
    VALUES (
      1,
      ${DEFAULT_SCHOOL_NAME},
      ${DEFAULT_PORTAL_TITLE},
      ${DEFAULT_TEACHER_NAME},
      ${DEFAULT_TEACHER_PHONE},
      'स्वागत है! अपना खाता बनाकर गणित के प्रश्न फोटो सहित पूछें और मृदुल सर के विस्तृत हल प्राप्त करें।'
    )
    ON CONFLICT (id) DO NOTHING;
  `;

  const teacherPhone = process.env.TEACHER_PHONE || DEFAULT_TEACHER_PHONE;
  const teacherPassword = process.env.TEACHER_INITIAL_PASSWORD;

  const existingTeachers = await sql`
    SELECT id FROM users WHERE role = 'teacher' OR phone = ${teacherPhone} LIMIT 1
  `;

  if (existingTeachers.length === 0) {
    if (!teacherPassword) {
      throw new Error(
        "TEACHER_INITIAL_PASSWORD is required to seed the teacher account."
      );
    }
    const passwordHash = await bcrypt.hash(teacherPassword, 10);
    await sql`
      INSERT INTO users (role, name, class_name, phone, password_hash)
      VALUES ('teacher', ${DEFAULT_TEACHER_NAME}, 'शिक्षक', ${teacherPhone}, ${passwordHash})
      ON CONFLICT (phone) DO NOTHING;
    `;
    console.log(`Seeded teacher account (phone: ${teacherPhone}).`);
  } else {
    console.log("Teacher account already exists — skipping seed.");
  }

  console.log("Database setup complete!");
}

main().catch((err) => {
  console.error("Database setup failed:", err);
  process.exit(1);
});
