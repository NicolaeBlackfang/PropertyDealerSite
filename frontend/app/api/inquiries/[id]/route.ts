import { handleInquiryPost } from "@backend/api/inquiries/id/handler";

export const runtime = "nodejs";

export async function POST(req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  return handleInquiryPost(req, { params });
}
