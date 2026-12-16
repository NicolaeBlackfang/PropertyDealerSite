import { handleUnreadGet } from "@backend/api/inquiries/unread/handler";

export const runtime = "nodejs";

export async function GET() {
  return handleUnreadGet();
}
