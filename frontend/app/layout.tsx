import type { Metadata } from "next";
import "@/styles/globals.css";
import { loadSettings } from "@backend/server/data";
import { getLang } from "@backend/server/language";

export async function generateMetadata(): Promise<Metadata> {
  const s = loadSettings();
  return {
    title: { default: s.siteName, template: `%s | ${s.siteName}` },
    description: s.tagline,
    metadataBase: new URL(s.siteUrl || "http://localhost:3000"),
    applicationName: s.siteName,
    openGraph: {
      type: "website",
      siteName: s.siteName,
      title: s.siteName,
      description: s.tagline,
      images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: s.siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: s.siteName,
      description: s.tagline,
      images: ["/og-image.svg"],
    },
    alternates: { canonical: "/" },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  return (
    <html lang={lang}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("js");' }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
