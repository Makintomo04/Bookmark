import { withSentryConfig } from '@sentry/nextjs/config';

// What a full Content-Security-Policy would allow. Report-Only: browsers log what it would block and block
// nothing. It can't be enforced as it stands, since script-src leaves out the inline scripts on every page
// (Next's own, UploadThing's and next-themes'), which need a nonce or hashes first (BOO-110).
const reportOnlyPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  // React style attributes, next/image and the toast and dialog libraries all write inline styles.
  "style-src 'self' 'unsafe-inline'",
  // Any https host: a librarian's author photo can be on any of them (components/authors/AuthorPhoto.tsx).
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  // Uploads go from the browser straight to UploadThing's storage; errors go to Sentry (lib/sentry.ts).
  "connect-src 'self' https://uploadthing.com https://*.amazonaws.com https://*.sentry.io",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // No X-Powered-By: Next.js.
  poweredByHeader: false,
  // packages/shared ships TypeScript source, so Next compiles it like the app's own files.
  transpilePackages: ['@bookmark/shared'],
  // Always defined, even when unset, so Next writes it into the code and builds without a DSN drop the
  // Sentry SDK entirely (lib/reportError.ts, instrumentation.ts, instrumentation-client.ts).
  env: { NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN ?? '' },
  // Lets a second dev server use its own build folder (see scripts/dev-isolated.mjs).
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Only the end-to-end tests' build sets this (playwright.config.ts). CI type-checks the same commit in its
  // own job, and nothing built this way is deployed.
  typescript: { ignoreBuildErrors: process.env.SKIP_TYPE_CHECK === '1' },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'utfs.io' },
      { protocol: 'https', hostname: 'images-na.ssl-images-amazon.com' },
      { protocol: 'https', hostname: 'images3.penguinrandomhouse.com' },
      { protocol: 'https', hostname: 'images1.penguinrandomhouse.com' },
      { protocol: 'https', hostname: 'covers.openlibrary.org' },
      // Covers on books found through Hardcover, the search fallback (lib/hardcover.ts).
      { protocol: 'https', hostname: 'assets.hardcover.app' },
      // Avatars from Google and GitHub sign-ins, kept as the profile picture until the reader changes it.
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
    ],
  },
  // Buddy reads were renamed reading circles: old links (shared invites, notifications, bookmarks) keep working.
  async redirects() {
    return [
      { source: '/buddy-reads', destination: '/circles', permanent: true },
      { source: '/buddy-reads/:path*', destination: '/circles/:path*', permanent: true },
      // Notifications moved onto the feed page as a tab.
      { source: '/notifications', destination: '/feed?tab=notifications', permanent: true },
    ];
  },
  async headers() {
    return [
      // `next dev` only: lets the mobile app's web build (`expo start --web`, port 8081) call the API from
      // the browser. The phone apps don't need CORS, so production sends none.
      ...(process.env.NODE_ENV === 'development'
        ? [{
            source: '/api/:path*',
            headers: [
              { key: 'Access-Control-Allow-Origin', value: process.env.MOBILE_WEB_ORIGIN || 'http://localhost:8081' },
              { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PATCH, PUT, DELETE, OPTIONS' },
              { key: 'Access-Control-Allow-Headers', value: 'authorization, content-type, x-time-zone, x-client' },
            ],
          }]
        : []),
      // Same-origin framing only (clickjacking). X-Frame-Options for older browsers.
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // Device features the site never asks for. Sharing and copying (navigator.share, clipboard) stay on.
          { key: 'Permissions-Policy', value: 'accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()' },
          // Not in `next dev`, which runs on eval and a websocket the policy has no reason to allow.
          ...(process.env.NODE_ENV === 'production'
            ? [{ key: 'Content-Security-Policy-Report-Only', value: reportOnlyPolicy }]
            : []),
        ],
      },
    ];
  },
};

// Error monitoring (BOO-54, docs/ops/error-monitoring.md). Wraps server routes and pages so their errors
// reach Sentry, tags the build with the git commit as its release, and, when SENTRY_AUTH_TOKEN is set (on
// Vercel), uploads source maps and then deletes them from the deploy so they're never public.
// Production builds only (`next build` sets NODE_ENV before reading this file): under `next dev` the
// wrapper kept triggering Fast Refresh rebuilds, which slowed the e2e suite enough to time out, and there's
// no DSN in development anyway. instrumentation.ts still loads. withSentryConfig changes the object it's
// given, so it only ever sees a copy. The export stays an object: tests read it (shareImages.test.ts).
const sentryOptions = {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  widenClientFileUpload: true,
  sourcemaps: {
    disable: !process.env.SENTRY_AUTH_TOKEN,
    deleteSourcemapsAfterUpload: true,
  },
  // No session replay (it would record what readers type), so leave its code out of the bundle.
  bundleSizeOptimizations: { excludeReplayIframe: true, excludeReplayShadowDom: true, excludeReplayWorker: true },
  telemetry: false,
};

export default process.env.NODE_ENV === 'production' ? withSentryConfig({ ...nextConfig }, sentryOptions) : nextConfig;
