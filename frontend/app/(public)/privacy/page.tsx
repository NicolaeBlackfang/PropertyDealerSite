import { LegalPage } from "@/components/site/LegalPage";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";
import { getCurrentUser } from "@backend/server/users";

export const metadata = { title: "Privacy policy" };

export default async function PrivacyPage() {
  const settings = loadSettings();
  const user = await getCurrentUser();
  const lang = await getLang();
  return (
    <LegalPage
      title="Privacy policy"
      intro="How this website handles the information you share with us."
      text={settings.privacyText}
      settings={settings}
      user={user}
      lang={lang}
      otherHref="/terms"
      otherLabel="Terms of use"
    />
  );
}
