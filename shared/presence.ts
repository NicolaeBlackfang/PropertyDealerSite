/** A user counts as online while a heartbeat arrived inside this window. */
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

/** How often the browser sends a heartbeat while a user is signed in. */
export const HEARTBEAT_INTERVAL_MS = 30 * 1000;

/** How many days of per-user activity logs are kept. */
export const USER_LOG_RETENTION_DAYS = 15;
