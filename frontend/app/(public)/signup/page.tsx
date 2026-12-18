import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { loadSettings } from "@backend/server/data";
import { getCurrentUser } from "@backend/server/users";
import { getLang } from "@backend/server/language";

export const metadata = { title: "Create account" };

function safeNext(value: unknown) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next.slice(0, 300) : "/account";
}

export default async function SignUpPage(props: { searchParams: Promise<{ next?: string }> }) {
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
          eyebrow="Create account"
          title="Start your property search"
          description="Create a free account to send inquiries and track your conversations with our team."
          points={[
            "Two-step email verification keeps accounts genuine",
            "One place for all your property inquiries",
            "No fees, no listings spam — just a better conversation",
          ]}
          footerNote="We will only use your details to respond to your inquiries. You can request account removal at any time."
        >
          <SignUpForm next={next} />
        </AuthShell>
      </main>
      <SiteFooter settings={settings} lang={lang} />
    </>
  );
}
