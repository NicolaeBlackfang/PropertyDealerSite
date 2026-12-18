import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AuthShell } from "@/components/auth/AuthShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "Set a new password" };
export const dynamic = "force-dynamic";

function cleanEmail(value: unknown) {
  return typeof value === "string" ? value.trim().slice(0, 200) : "";
}

function cleanCode(value: unknown) {
  return typeof value === "string" ? value.replace(/\D/g, "").slice(0, 6) : "";
}

export default async function ResetPasswordPage(props: { searchParams: Promise<{ email?: string; code?: string }> }) {
  const searchParams = await props.searchParams;
  if (await getCurrentUser()) redirect("/account");
  const settings = loadSettings();
  const lang = await getLang();

  return (
    <>
      <SiteHeader settings={settings} user={null} lang={lang} />
      <main id="main">
        <AuthShell
          eyebrow="Account recovery"
          title="Choose a new password"
          description="Enter the code prepared for your email, then choose a strong new password."
          points={[
            "Use at least 8 characters",
            "Include a letter and a number",
            "Other sessions will be signed out",
          ]}
          footerNote="Never share your reset code. Our team will not ask you for it."
        >
          <ResetPasswordForm initialEmail={cleanEmail(searchParams.email)} initialCode={cleanCode(searchParams.code)} />
        </AuthShell>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
