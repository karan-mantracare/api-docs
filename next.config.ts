import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  basePath: "/api-docs",
  assetPrefix: "/api-docs",
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["pg"],
};

export default nextConfig;
