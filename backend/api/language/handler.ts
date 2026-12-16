import { NextResponse } from "next/server";
import { isLang, LANG_COOKIE } from "../../../shared/i18n";

export async function handleLanguagePost(req: Request) {
  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  if (!isLang(body?.lang)) {
    return NextResponse.json({ ok: false, error: "Unsupported language." }, { status: 422 });
  }

  const response = NextResponse.json({ ok: true, lang: body.lang });
  response.cookies.set(LANG_COOKIE, body.lang, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
