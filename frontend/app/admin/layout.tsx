import { AdminShell } from "@/components/admin/AdminShell";
import { countUnreadForAdmin } from "@backend/server/messages";
import { readSession } from "@backend/server/auth";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = readSession();
  if (!session) return <>{children}</>;
  const unreadCount = countUnreadForAdmin();
  return (
    <AdminShell email={session.email} unreadCount={unreadCount}>
      {children}
    </AdminShell>
  );
}
