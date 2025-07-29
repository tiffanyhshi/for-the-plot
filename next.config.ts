import type { NextConfig } from "next";

/**
 * Security configuration with environment variable support
 *
 * Environment Variables for extending CSP:
 * - NEXT_PUBLIC_ADDITIONAL_SCRIPT_SRC: Analytics, CDNs (e.g., "https://www.googletagmanager.com,https://cdn.example.com")
 * - NEXT_PUBLIC_ADDITIONAL_STYLE_SRC: External CSS (e.g., "https://cdn.jsdelivr.net,https://unpkg.com")
 * - NEXT_PUBLIC_ADDITIONAL_CONNECT_SRC: APIs, analytics (e.g., "https://api.analytics.com,https://api.stripe.com")
 * - NEXT_PUBLIC_ADDITIONAL_IMG_SRC: CDNs, user content (e.g., "https://images.unsplash.com,https://cdn.example.com")
 */
const getSecurityHeaders = () => {
  // Default allowed domains for core functionality
  const defaultDomains = {
    scripts: ["https://accounts.google.com", "https://apis.google.com"],
    styles: ["https://fonts.googleapis.com"],
    fonts: ["https://fonts.gstatic.com"],
    connect: ["https://accounts.google.com", "https://oauth2.googleapis.com"],
    frames: ["https://accounts.google.com"],
  };

  // Parse additional domains from environment variables (comma-separated)
  const additionalScriptSrc =
    process.env.NEXT_PUBLIC_ADDITIONAL_SCRIPT_SRC?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) || [];
  const additionalStyleSrc =
    process.env.NEXT_PUBLIC_ADDITIONAL_STYLE_SRC?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) || [];
  const additionalConnectSrc =
    process.env.NEXT_PUBLIC_ADDITIONAL_CONNECT_SRC?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) || [];
  const additionalImgSrc =
    process.env.NEXT_PUBLIC_ADDITIONAL_IMG_SRC?.split(",")
      .map((s) => s.trim())
      .filter(Boolean) || [];

  // Build CSP directives
  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-eval' 'unsafe-inline' ${[...defaultDomains.scripts, ...additionalScriptSrc].join(" ")}`.trim(),
    `style-src 'self' 'unsafe-inline' ${[...defaultDomains.styles, ...additionalStyleSrc].join(" ")}`.trim(),
    `font-src 'self' ${defaultDomains.fonts.join(" ")}`,
    `img-src 'self' data: https: blob: ${additionalImgSrc.join(" ")}`.trim(),
    `connect-src 'self' ${[...defaultDomains.connect, ...additionalConnectSrc].join(" ")}`.trim(),
    `frame-src 'self' ${defaultDomains.frames.join(" ")}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ];

  return [
    {
      // Apply security headers to all routes
      source: "/(.*)",
      headers: [
        // ClickJacking Protection
        {
          key: "X-Frame-Options",
          value: "DENY",
        },
        // Content Type sniffing protection
        {
          key: "X-Content-Type-Options",
          value: "nosniff",
        },
        // Strict Transport Security (HTTPS enforcement)
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains; preload",
        },
        // Content Security Policy
        {
          key: "Content-Security-Policy",
          value: cspDirectives.join("; "),
        },
        // Additional security headers
        {
          key: "X-XSS-Protection",
          value: "1; mode=block",
        },
        {
          key: "Referrer-Policy",
          value: "strict-origin-when-cross-origin",
        },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
        },
      ],
    },
  ];
};

const nextConfig: NextConfig = {
  async headers() {
    return getSecurityHeaders();
  },
};

export default nextConfig;
