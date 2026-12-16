import { handleFavoritesGet, handleFavoritesPost } from "@backend/api/favorites/handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return handleFavoritesGet();
}

export async function POST(req: Request) {
  return handleFavoritesPost(req);
}
