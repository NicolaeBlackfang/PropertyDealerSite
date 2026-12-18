import { requireAdmin } from "@backend/server/auth";
import { loadSettings } from "@backend/server/data";
import { SettingsTabs } from "@/components/admin/SettingsTabs";

export default async function AdminSettingsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const admin = await requireAdmin();
  const settings = loadSettings();
  return (
    <main className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Configuration</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-slate-900">Site settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage branding, contact details, and page content.</p>
      </div>
      {searchParams.saved ? <p className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">Settings saved.</p> : null}
      <SettingsTabs settings={settings} csrf={admin.csrf} />
    </main>
  );
}
