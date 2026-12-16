import { handleLanguagePost } from "@backend/api/language/handler";

export const runtime = "nodejs";

export async function POST(req: Request) {
  return handleLanguagePost(req);
}
