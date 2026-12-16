import { handleMeGet } from "@backend/api/auth/me/handler";

export const runtime = "nodejs";

export async function GET() {
  return handleMeGet();
}
