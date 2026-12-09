import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  basePath: "/mantracare-integration-portal",
  assetPrefix: "/mantracare-integration-portal",
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["pg"],
};

export default nextConfig;
