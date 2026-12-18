import { safeText } from "../../shared/text";
import type { DeleteRequest } from "../../shared/types";
import { uid } from "./ids";
import { FILES, readJson, updateJson } from "./store";

function loadRequests(): DeleteRequest[] {
  const rows = readJson<DeleteRequest[]>(FILES.deleteRequests, []);
  return Array.isArray(rows) ? rows : [];
}

export async function requestAccountDeletion(userId: string, email: string, note = "") {
  const id = safeText(userId, 80);
  const cleanEmail = safeText(email, 200).toLowerCase();
  if (!id || !cleanEmail) return null;
  const request: DeleteRequest = {
    id: uid("del"),
    userId: id,
    email: cleanEmail,
    createdAt: new Date().toISOString(),
    status: "pending",
    note: safeText(note, 500),
  };
  await updateJson<DeleteRequest[]>(FILES.deleteRequests, [], (current) => {
    const list = (Array.isArray(current) ? current : []).filter((row) => row.userId !== id);
    list.unshift(request);
    return list;
  });
  return request;
}

export function listDeleteRequests(): DeleteRequest[] {
  return loadRequests().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function updateDeleteRequestStatus(id: string, status: "completed" | "rejected") {
  const cleanId = safeText(id, 80);
  if (!cleanId) return false;
  let changed = false;
  await updateJson<DeleteRequest[]>(FILES.deleteRequests, [], (current) =>
    (Array.isArray(current) ? current : []).map((row) => {
      if (row.id !== cleanId) return row;
      changed = true;
      return { ...row, status, note: `Updated ${new Date().toISOString()}` };
    })
  );
  return changed;
}
