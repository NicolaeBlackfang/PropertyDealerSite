import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "Forgot password" };
export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage() {
  if (await getCurrentUser()) redirect("/account");
  const settings = loadSettings();
  const lang = await getLang();

  return (
    <>
      <SiteHeader settings={settings} user={null} lang={lang} />
      <main id="main">
        <AuthShell
          eyebrow="Account recovery"
          title="Reset your password"
          description="Enter your account email and we’ll prepare a one-time code to set a new password."
          points={[
            "Codes expire after 10 minutes",
            "Five attempts are allowed per request",
            "Resetting signs out other sessions",
          ]}
          footerNote="If the email is not registered, we show the same confirmation to protect account privacy."
        >
          <ForgotPasswordForm />
        </AuthShell>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
