import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignInForm } from "@/components/auth/SignInForm";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";

export const metadata = { title: "Sign in" };

function safeNext(value: unknown) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next.slice(0, 300) : "/account";
}

export default async function SignInPage(props: { searchParams: Promise<{ next?: string }> }) {
  const searchParams = await props.searchParams;
  const user = await getCurrentUser();
  if (user) redirect("/account");
  const settings = loadSettings();
  const lang = await getLang();
  const next = safeNext(searchParams.next);

  return (
    <>
      <SiteHeader settings={settings} user={null} lang={lang} />
      <main id="main">
        <AuthShell
          eyebrow="Welcome back"
          title="Sign in to your account"
          description="Access your inquiries and keep your property conversations together."
          points={[
            "Send inquiries as a verified account holder",
            "See every inquiry you have sent in one place",
            "Faster replies from our local property team",
          ]}
          footerNote="By signing in you agree to our fair-use inquiry policy. Two-step verification is only required when creating a new account."
        >
          <SignInForm next={next} />
        </AuthShell>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
