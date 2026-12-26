import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/settings";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { RegisterForm } from "@/components/RegisterForm";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const [user, settings] = await Promise.all([
    getSessionUser(),
    getPortalSettings(),
  ]);

  if (user) {
    redirect(user.role === "teacher" ? "/teacher" : "/student");
  }

  return (
    <>
      <SiteHeader settings={settings} user={null} activePath="auth" />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-3 py-8 sm:px-4 sm:py-10">
        <RegisterForm />
      </main>
      <SiteFooter settings={settings} />
    </>
  );
}
