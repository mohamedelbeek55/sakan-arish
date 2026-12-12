import type { NextConfig } from "next";
import type { RemotePattern } from "next/dist/shared/lib/image-config";

function getSupabaseHostname(): string | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!supabaseUrl) return null;

  try {
    const { hostname } = new URL(supabaseUrl);
    return hostname || null;
  } catch {
    return null;
  }
}

function getSupabaseRemotePattern(): RemotePattern[] {
  const hostname = getSupabaseHostname();
  if (!hostname) return [];
  return [
    {
      protocol: "https",
      hostname,
      pathname: "/storage/v1/object/public/**",
    },
  ];
}

function buildContentSecurityPolicy(): string {
  const supabaseHost = getSupabaseHostname();
  const supabaseHttps = supabaseHost ? `https://${supabaseHost}` : "https://*.supabase.co";
  const supabaseWss = supabaseHost ? `wss://${supabaseHost}` : "wss://*.supabase.co";
  const isDev = process.env.NODE_ENV === "development";

  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabaseHttps} https://i.ytimg.com`,
    "font-src 'self' data:",
    `connect-src 'self' ${supabaseHttps} ${supabaseWss}`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ];

  return directives.join("; ");
}

const nextConfig: NextConfig = {
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 828, 1200],
    imageSizes: [80, 256, 384],
    remotePatterns: [
      ...getSupabaseRemotePattern(),
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: buildContentSecurityPolicy(),
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  experimental: {
    cpus: 2,
  },
};

export default nextConfig;
