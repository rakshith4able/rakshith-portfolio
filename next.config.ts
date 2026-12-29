import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Builds plain files into ./out, which Cloudflare serves. No server needed.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
