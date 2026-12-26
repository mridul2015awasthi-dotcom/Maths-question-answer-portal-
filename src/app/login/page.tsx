import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const [user, settings, params] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
    searchParams,
  ]);

  if (user) {
    redirect(user.role === "teacher" ? "/teacher" : "/student");
  }

  const initialRole = params.role === "teacher" ? "teacher" : "student";

  return (
    <>
      <SiteHeader settings={settings} user={null} activePath="auth" />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-3 py-8 sm:px-4 sm:py-12">
        <LoginForm initialRole={initialRole} />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
