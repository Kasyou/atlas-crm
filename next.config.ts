import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep dev and production caches separate so `next build` never corrupts
  // a running `next dev` session (and vice versa) on Windows.
  distDir: process.env.NODE_ENV === "development" ? ".next-dev" : ".next",
  devIndicators: false,
};

export default nextConfig;
