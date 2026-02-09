/**
 * ============================================
 * NEXT.JS CONFIG - PRODUCTION OPTIMIZED
 * ============================================
 * 
 * Performance optimizations:
 * - React strict mode for better development experience
 * - SWC minification for smaller bundles
 * - Compression enabled
 * - Console logs removed in production
 * - Image optimization with modern formats
 */

const nextConfig = {
  /* React Strict Mode - helps identify potential problems */
  reactStrictMode: true,

  /* Dev indicators - Disable all dev indicators */
  devIndicators: {
    buildActivity: false,
    buildActivityPosition: 'bottom-right',
  },

  /* Disable Next.js error overlay in development */
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  /* Compiler optimizations */
  compiler: {
    // Remove console logs in production (logger utility handles dev logging)
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error'], // Keep console.error for production debugging
    } : false,
  },

  /* Enable compression */
  compress: true,

  /* Image optimization */
  images: {
    formats: ['image/avif', 'image/webp'],
  },

  /* API Rewrites to avoid CORS issues */
  async rewrites() {
    return [
      {
        source: '/api/admin/:path*',
        destination: 'https://focapi.fansonchain.live/admin/:path*',
      },
      {
        source: '/api/auth/:path*',
        destination: 'https://focapi.fansonchain.live/auth/:path*',
      },
    ];
  },

  /* Headers configuration for CORS */
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Credentials', value: 'true' },
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Access-Control-Allow-Methods', value: 'GET,DELETE,PATCH,POST,PUT' },
          { key: 'Access-Control-Allow-Headers', value: 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization' },
        ],
      },
    ];
  },
};

export default nextConfig;

