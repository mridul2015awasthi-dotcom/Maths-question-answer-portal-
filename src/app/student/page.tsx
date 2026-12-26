import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { StudentDashboardClient } from "@/components/StudentDashboardClient";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const [user, settings] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
  ]);

  if (!user) {
    redirect("/login?role=student");
  }
  if (user.role === "teacher") {
    redirect("/teacher");
  }

  return (
    <>
      <SiteHeader settings={settings} user={user} activePath="student" />
      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-6 sm:px-4 sm:py-8">
        <StudentDashboardClient initialUser={user} settings={settings} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
