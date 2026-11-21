/** @type {import('next').NextConfig} */
const backendUrl = (process.env.API_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:3001").replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  distDir: process.env.PLT_BUILD_OUTPUT || ".next",
  async rewrites() {
    return [{ source: "/api/:path*", destination: backendUrl + "/api/:path*" }];
  },
};

export default nextConfig;
