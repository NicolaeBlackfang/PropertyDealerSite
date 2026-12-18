"use client";

import { useState } from "react";

type TabKey = "dealing" | "settings";

export function AccountTabs({
  initialTab = "dealing",
  labels,
  dealing,
  settings,
}: {
  initialTab?: TabKey;
  labels: {
    dealing: string;
    settings: string;
    dealingHint: string;
    settingsHint: string;
  };
  dealing: React.ReactNode;
  settings: React.ReactNode;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const tabs: { key: TabKey; label: string; hint: string; icon: React.ReactNode }[] = [
    {
      key: "dealing",
      label: labels.dealing,
      hint: labels.dealingHint,
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      ),
    },
    {
      key: "settings",
      label: labels.settings,
      hint: labels.settingsHint,
      icon: (
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="m19.4 15 .9-.5-1-1.8-1.1.2a7.6 7.6 0 0 0-1.5-.9L16.5 10h-2l-.2 1.8c-.5.2-1 .4-1.5.9l-1.1-.2-1 1.8.9.5a7.6 7.6 0 0 0 0 1.8l-.9.5 1 1.8 1.1-.2c.5.4 1 .7 1.5.9l.2 1.8h2l.2-1.8c.5-.2 1-.5 1.5-.9l1.1.2 1-1.8-.9-.5a7.6 7.6 0 0 0 0-1.8Z" />
        </svg>
      ),
    },
  ];

  return (
    <section className="border-t border-slate-200 bg-slate-50">
      <div className="container-page py-10 md:py-12">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow">My space</p>
            <h2 className="section-title mt-2 !text-2xl md:!text-3xl">Manage your account</h2>
          </div>
          <div role="tablist" aria-label="Account sections" className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm sm:flex">
            {tabs.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`account-panel-${item.key}`}
                  onClick={() => setTab(item.key)}
                  className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition sm:min-w-[190px] ${
                    active ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span className={active ? "text-teal-300" : "text-slate-400"}>{item.icon}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.label}</span>
                    <span className={`hidden truncate text-[11px] sm:block ${active ? "text-slate-400" : "text-slate-400"}`}>{item.hint}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div id={`account-panel-${tab}`} role="tabpanel" className="animate-[fadeIn_.2s_ease]">
          {tab === "dealing" ? dealing : settings}
        </div>
      </div>
    </section>
  );
}
