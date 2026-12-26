import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { TeacherDashboardClient } from "@/components/TeacherDashboardClient";

export const dynamic = "force-dynamic";

export default async function TeacherPage() {
  const [user, settings] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
  ]);

  if (!user || user.role !== "teacher") {
    redirect("/login?role=teacher");
  }

  return (
    <>
      <SiteHeader settings={settings} user={user} activePath="teacher" />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-4 sm:py-8">
        <TeacherDashboardClient teacher={user} initialSettings={settings} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
