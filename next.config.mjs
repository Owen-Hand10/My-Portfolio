/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets `npm run dev` work when opened through a GitHub Codespaces address.
  allowedDevOrigins: ["*.app.github.dev"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
