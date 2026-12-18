"use client";

import { clearNotificationsAction, deleteNotificationAction } from "@/app/admin/actions";

export function ClearNotificationsButton() {
  return (
    <form
      action={clearNotificationsAction}
      onSubmit={(event) => {
        if (!window.confirm("Clear all notification records? This cannot be undone.")) event.preventDefault();
      }}
    >
      <button type="submit" className="btn-outline !px-3 !py-1.5 !text-xs">Clear all</button>
    </form>
  );
}

export function DeleteNotificationButton({ id }: { id: string }) {
  return (
    <form
      action={deleteNotificationAction}
      onSubmit={(event) => {
        if (!window.confirm("Delete this notification record?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 hover:text-rose-700">
        Delete
      </button>
    </form>
  );
}
