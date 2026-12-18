import { NextResponse } from "next/server";
import { loadUserInquiries } from "@backend/server/data";
import { getFavorites } from "@backend/server/favorites";
import { readAllUserLogs } from "@backend/server/userLogs";
import { FILES, readJson } from "@backend/server/store";
import { getCurrentUser, getUserById } from "@backend/server/users";
import type { DeleteRequest } from "../../../../shared/types";

export async function handleAccountExport() {
  const publicUser = await getCurrentUser();
  if (!publicUser) return NextResponse.json({ ok: false, error: "Sign in to export your data." }, { status: 401 });
  const user = getUserById(publicUser.id);
  if (!user) return NextResponse.json({ ok: false, error: "Account not found." }, { status: 404 });

  const requests = readJson<DeleteRequest[]>(FILES.deleteRequests, []);
  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      createdAt: user.createdAt,
      privacyConsentAt: user.privacyConsentAt || null,
    },
    inquiries: loadUserInquiries(user.id, user.email),
    favorites: getFavorites(user.id),
    activityLogs: readAllUserLogs(user.id),
    deletionRequests: (Array.isArray(requests) ? requests : []).filter((row) => row.userId === user.id),
  };

  return NextResponse.json(payload, {
    headers: {
      "Content-Disposition": `attachment; filename="account-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}
