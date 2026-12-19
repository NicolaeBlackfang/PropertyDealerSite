import { handleSavedSearchDelete, handleSavedSearchPost, handleSavedSearchesGet } from "@backend/api/saved-searches/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return handleSavedSearchesGet();
}

export async function POST(req: Request) {
  return handleSavedSearchPost(req);
}

export async function DELETE(req: Request) {
  return handleSavedSearchDelete(req);
}
