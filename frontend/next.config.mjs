/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // This site uses plain <img> tags. Disabling the optimizer removes an
  // unnecessary remote-URL/image-decoding attack surface.
  images: { unoptimized: true },
  poweredByHeader: false,
  // Set NEXT_DIST_DIR to build without touching the dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  experimental: {
    externalDir: true,
  },
};

export default nextConfig;
