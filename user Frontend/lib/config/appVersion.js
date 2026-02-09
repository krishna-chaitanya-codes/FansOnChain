/**
 * App version helpers
 * Uses NEXT_PUBLIC_ env vars so it works in client components.
 */

export const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || '0.1.0';

// Keep the formatting in one place so changing the label later is easy.
export const APP_VERSION_LABEL = `BETA v${APP_VERSION}`;


