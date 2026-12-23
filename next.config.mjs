const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const localSupabase = supabaseUrl !== null && ["localhost", "127.0.0.1"].includes(supabaseUrl.hostname);

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets `npm run dev` work when opened through a GitHub Codespaces address.
  allowedDevOrigins: ["*.app.github.dev"],
  images: {
    qualities: [75, 90],
    // Must match PICTURE_WIDTHS in lib/picture.ts.
    imageSizes: [320, 480],
    deviceSizes: [640, 800, 960, 1120, 1280, 1440, 1600, 1920, 2240, 2560, 3200, 3840],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.supabase.co" },
      ...(supabaseUrl ? [new URL("/storage/v1/object/public/**", supabaseUrl)] : []),
    ],
    // Only for a Supabase copy running on your own computer.
    dangerouslyAllowLocalIP: localSupabase,
  },
};

export default nextConfig;
