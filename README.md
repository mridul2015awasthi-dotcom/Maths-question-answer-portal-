# गणित प्रश्नोत्तर पोर्टल (Maths Q&A Portal)

**रामाधीन सिंह इंटर कॉलेज, बाबूगंज लखनऊ**  
Teacher: **मृदुल अवस्थी (Mradul Awasthi)**

**Live URL:** https://maths-question-answer-portal.vercel.app

## Features
- **Student Registration & Login** (`/register`, `/login`) — 10-digit Indian mobile number + password (server-side bcrypt hashing + HttpOnly Postgres-backed sessions).
- **Ask 1–2 Questions at Once** (`/student`) — choose chapter/topic, public vs private visibility, type questions, and upload crisp compressed photos from camera or gallery (stored in Vercel Blob).
- **Teacher Dashboard** (`/teacher`) — protected server-side role-based access:
  - KPI overview (Pending, Answered, Total Questions, Registered Students)
  - Filterable questions queue with student contact details, answer text + solution photo upload, WhatsApp notification link back to `/questions/[id]`, and delete (with Blob cleanup)
  - **Students Directory** listing every signed-up student, class, roll number, mobile number, activity, and question counts
  - **Portal Settings** (school name, title, teacher WhatsApp, announcement strip) and Change Password
- **Public Q&A Board** (`/`) & **Shareable Permalinks** (`/questions/[id]`) — searchable and filterable by class, topic, and status without exposing student phone numbers or private questions.

## Stack
- **Framework:** Next.js 15 (App Router, TypeScript, Tailwind CSS)
- **Database:** Neon Serverless PostgreSQL
- **Media Storage:** Vercel Blob
- **Hosting:** Vercel

## Local Development
```bash
npm install
vercel env pull .env.local
TEACHER_INITIAL_PASSWORD="your-password" npm run db:setup
npm run dev
```
