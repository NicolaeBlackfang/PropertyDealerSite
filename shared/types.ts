export type Lang = "en" | "bn";

export type PropertyImage = { id?: string; url: string; thumbUrl?: string; alt?: string; file?: string };
export type PropertyMedia = { id?: string; url: string; file?: string; label?: string; thumbUrl?: string };
export type PropertyDetail = { label: string; value: string };
export type Property = {
  id: number;
  slug: string;
  title: string;
  type: "apartment" | "house" | "plot" | "commercial" | string;
  purpose: "sale" | "rent" | string;
  price: number;
  currency?: string;
  location: string;
  areaSqft?: number | null;
  areaUnit?: "sqft" | "katha" | "shotang" | string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  description?: string;
  details?: PropertyDetail[];
  mapEmbedUrl?: string;
  videoUrl?: string;
  videos?: PropertyMedia[];
  floorPlans?: PropertyImage[];
  status: "available" | "sold" | "rented" | "hidden" | string;
  featured?: boolean;
  images?: PropertyImage[] | string[];
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
};
export type InquiryMessage = {
  id: string;
  authorRole: "customer" | "admin";
  authorName: string;
  body: string;
  createdAt: string;
};
export type Inquiry = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  message: string;
  propertySlug?: string | null;
  status: "new" | "contacted" | "closed" | string;
  createdAt: string;
  updatedAt?: string;
  messages?: InquiryMessage[];
  unreadForAdmin?: number;
  unreadForCustomer?: number;
  lastMessageAt?: string;
  /** Set when the admin deletes the inquiry. The customer can still read it for a retention window. */
  adminDeletedAt?: string | null;
  consentAt?: string;
  meta?: { userAgent?: string | null; userId?: string | null };
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  createdAt: string;
  verifiedAt: string;
  lastLoginAt?: string;
  /** Set when the account owner accepted the privacy policy at signup. */
  privacyConsentAt?: string;
  /** Set when a password is reset or changed so older sessions stop working. */
  passwordChangedAt?: string;
};

export type PublicUser = Pick<User, "id" | "name" | "email" | "phone" | "createdAt">;

export type PendingSignup = {
  email: string;
  name: string;
  phone?: string;
  passwordHash: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: string;
  lastSentAt: number;
  privacyConsentAt?: string;
};

export type PendingPasswordReset = {
  email: string;
  userId: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: string;
  lastSentAt: number;
};

export type UserSession = {
  sub: string;
  email: string;
  csrf: string;
  exp: number;
  /** Matches the user's passwordChangedAt timestamp; older sessions are rejected. */
  ver?: number;
};

/** Latest heartbeat for a signed-in user. Absent record means offline. */
export type PresenceRecord = {
  userId: string;
  lastSeenAt: string;
};

/** One entry in a user's 15-day activity log. No IP address is stored. */
export type UserActivityEntry = {
  ts: string;
  event: string;
  details: Record<string, unknown>;
};
export type DeleteRequest = {
  id: string;
  userId: string;
  email: string;
  createdAt: string;
  status: "pending" | "completed" | "rejected";
  note?: string;
};

export type SavedSearchFilters = {
  purpose?: string;
  type?: string;
  location?: string;
  min?: number;
  max?: number;
  hasMap?: boolean;
  sort?: string;
};

export type SavedSearch = {
  id: string;
  userId: string;
  name: string;
  filters: SavedSearchFilters;
  createdAt: string;
  updatedAt?: string;
  lastNotifiedAt?: string;
  notifiedPropertySlugs?: string[];
};

export type NotificationChannel = "email" | "whatsapp" | "webhook";
export type Notification = {
  id: string;
  type: string;
  channel: NotificationChannel;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
  status: "queued" | "sent" | "failed";
  error?: string;
  meta?: Record<string, string>;
};

export type Settings = {
  siteName: string;
  siteUrl: string;
  tagline: string;
  heroTitle: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  logoUrl: string;
  googleMapsEmbedUrl: string;
  aboutText: string;
  privacyText: string;
  termsText: string;
  services: { title: string; description: string }[];
};
