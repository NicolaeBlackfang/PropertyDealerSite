import { NextResponse } from "next/server";
import { audit } from "@backend/server/audit";
import { requestAccountDeletion } from "@backend/server/privacy";
import { safeText } from "../../../../shared/text";
import { getCurrentUser } from "@backend/server/users";

export async function handleDeleteRequest(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in to request deletion." }, { status: 401 });

  let note = "";
  try {
    const body = await req.json();
    note = safeText(body?.note, 500);
  } catch {}

  const request = await requestAccountDeletion(user.id, user.email, note);
  if (!request) return NextResponse.json({ ok: false, error: "Could not submit the request." }, { status: 422 });
  audit("account.delete_requested", { userId: user.id, requestId: request.id });
  return NextResponse.json({ ok: true, requestId: request.id });
}
