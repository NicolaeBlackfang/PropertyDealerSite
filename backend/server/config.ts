import path from "path";

const CWD = process.cwd();
export const REPO_ROOT = path.basename(CWD) === "frontend" ? path.resolve(CWD, "..") : CWD;
export const FRONTEND_ROOT = path.join(REPO_ROOT, "frontend");
export const ROOT = REPO_ROOT;
export const DATA_DIR = path.join(REPO_ROOT, "backend", "data");
export const UPLOADS_DIR = path.join(FRONTEND_ROOT, "public", "uploads");
export const PORT = Number(process.env.PORT || 3000);
export const ADMIN_PATH = "/" + String(process.env.ADMIN_PATH || "admin").replace(/^\/+|\/+$/g, "");
export const SESSION_SECRET = process.env.SESSION_SECRET || "dev-session-secret-change-me";
export const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
export const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || "").trim();
export const ADMIN_PASSWORD_HASH = String(process.env.ADMIN_PASSWORD_HASH || "").trim();
export const NODE_ENV = process.env.NODE_ENV || "development";
export const NOTIFICATION_WEBHOOK_URL = String(process.env.NOTIFICATION_WEBHOOK_URL || "").trim();
