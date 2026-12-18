import { requireAdmin } from "@backend/server/auth";
import { loadAdminInquiries, loadSettings } from "@backend/server/data";
import { InquiriesBoard } from "@/components/admin/InquiriesBoard";

export default async function AdminInquiriesPage(
  props: {
    searchParams: Promise<{ open?: string; replied?: string; error?: string; updated?: string; deleted?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const admin = await requireAdmin();
  const settings = loadSettings();
  const inquiries = loadAdminInquiries()
    .map((i: any) => ({ status: "new", ...i }))
    .sort((a: any, b: any) =>
      String(b.lastMessageAt || b.createdAt || "").localeCompare(String(a.lastMessageAt || a.createdAt || "")),
    );
  const newCount = inquiries.filter((i: any) => i.status === "new").length;
  const unreadCount = inquiries.filter((i: any) => (i.unreadForAdmin || 0) > 0).length;
  return (
    <main className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Workspace</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Inquiries</h1>
        <p className="mt-1 text-sm text-slate-500">
          {inquiries.length} conversations · {newCount} new · {unreadCount} with unread replies
        </p>
      </div>
      <InquiriesBoard
        inquiries={inquiries}
        teamName={`${settings.siteName} Team`}
        initialOpen={searchParams.open}
        replied={searchParams.replied}
        statusUpdated={searchParams.updated}
        deleted={searchParams.deleted}
        error={searchParams.error}
        csrf={admin.csrf}
      />
    </main>
  );
}
