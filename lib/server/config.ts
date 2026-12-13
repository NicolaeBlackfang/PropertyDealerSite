import path from "path";

export const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, "data");
export const UPLOADS_DIR = path.join(ROOT, "public", "uploads");
export const PORT = Number(process.env.PORT || 3000);
export const ADMIN_PATH = "/" + String(process.env.ADMIN_PATH || "admin").replace(/^\/+|\/+$/g, "");
export const SESSION_SECRET = process.env.SESSION_SECRET || "dev-session-secret-change-me";
export const ADMIN_EMAIL = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
export const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || "").trim();
export const ADMIN_PASSWORD_HASH = String(process.env.ADMIN_PASSWORD_HASH || "").trim();
export const NODE_ENV = process.env.NODE_ENV || "development";
