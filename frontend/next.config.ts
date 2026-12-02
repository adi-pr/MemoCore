import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Copies only the files the server needs into .next/standalone, for a
  // small Docker image (see Dockerfile).
  output: "standalone",
}

export default nextConfig
