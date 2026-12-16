import { cookies } from "next/headers";
import { isLang, LANG_COOKIE } from "../../shared/i18n";
import type { Lang } from "../../shared/types";

export function getLang(): Lang {
  const value = cookies().get(LANG_COOKIE)?.value;
  return isLang(value) ? value : "en";
}
