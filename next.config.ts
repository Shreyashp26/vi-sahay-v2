import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Small self-contained server for the Docker image.
  output: "standalone",
};

export default nextConfig;
