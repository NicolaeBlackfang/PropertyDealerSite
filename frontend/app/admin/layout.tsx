import { AdminShell } from "@/components/admin/AdminShell";
import { countUnreadForAdmin } from "@backend/server/messages";
import { readSession } from "@backend/server/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) return <>{children}</>;
  const unreadCount = countUnreadForAdmin();
  return (
    <AdminShell email={session.email} csrf={session.csrf} unreadCount={unreadCount}>
      {children}
    </AdminShell>
  );
}
