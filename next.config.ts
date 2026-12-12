import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The route copies these files into the sandbox, so they must ship with the function.
  outputFileTracingIncludes: { "/api/explain": ["./agent/*.ts"] },
};

export default nextConfig;
