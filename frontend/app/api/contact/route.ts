import { handleContactPost } from "@backend/api/contact/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleContactPost(req);
}
