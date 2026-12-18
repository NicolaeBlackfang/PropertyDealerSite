import { LegalPage } from "@/components/site/LegalPage";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "Terms of use" };

export default async function TermsPage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  return (
    <LegalPage
      title="Terms of use"
      intro="The rules for using this property listing website."
      text={settings.termsText}
      settings={settings}
      user={user}
      lang={lang}
      otherHref="/privacy"
      otherLabel="Privacy policy"
    />
  );
}
