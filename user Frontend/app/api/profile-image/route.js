import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_ROUTES } from '@/lib/api/routes';

/**
 * Next.js API Route Proxy for Profile Images
 * This proxy adds the x-image-token header and forwards the request to the backend
 * The img src uses this proxy URL, so backend security can block direct access
 * 
 * Security: Checks referer to prevent opening in new tab
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId'); // Optional - if not provided, backend will use JWT token's userId
    
    // 🔒 SECURITY: Check referer to prevent opening in new tab
    const referer = request.headers.get('referer');
    const origin = request.headers.get('origin') || request.nextUrl.origin;
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_FRONTEND_URL 
      || 'https://fansonchain.live',
      // || 'http://localhost:3001',
      // 'http://localhost:3001',
      // 'http://localhost:3002',
      origin,
    ].filter(Boolean);

    // Block if no referer or referer doesn't match allowed origins
    if (!referer || !allowedOrigins.some(allowed => referer.startsWith(allowed))) {
      return NextResponse.json(
        { error: 'Direct access not allowed' },
        { status: 403 }
      );
    }

    // Block if opened in new tab (sec-fetch-dest will be 'document')
    const secFetchDest = request.headers.get('sec-fetch-dest');
    const secFetchMode = request.headers.get('sec-fetch-mode');
    if (secFetchDest === 'document' || secFetchMode === 'navigate') {
      return NextResponse.json(
        { error: 'Direct navigation not allowed' },
        { status: 403 }
      );
    }
    
    // Get auth token from cookie (set by frontend)
    // Since img tags can't send headers, we use httpOnly cookies for security
    const cookieStore = await cookies();
    const authToken = cookieStore.get('accessToken')?.value ||
                      cookieStore.get('auth_token')?.value || 
                      cookieStore.get('token')?.value ||
                      null;
    
    if (!authToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Get the image token from backend
    // Use the same route format as defined in API_ROUTES
    const tokenUrl = API_ROUTES.USER.PROFILE_IMAGE_TOKEN(userId);

    const tokenResponse = await fetch(tokenUrl, {
      headers: { 'Authorization': `Bearer ${authToken}` },
      cache: 'no-store',
    });

    if (!tokenResponse.ok) {
      if (tokenResponse.status === 404) {
        return NextResponse.json(
          { error: 'Profile image not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to get token' },
        { status: tokenResponse.status }
      );
    }

    const tokenData = await tokenResponse.json();
    const { token } = tokenData?.data || tokenData;

    if (!token) {
      return NextResponse.json(
        { error: 'No token received' },
        { status: 500 }
      );
    }

    // Fetch the actual image with token
    // Use the same route format as defined in API_ROUTES
    const imageUrl = API_ROUTES.USER.PROFILE_IMAGE(userId);

    const imageResponse = await fetch(imageUrl, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'x-image-token': token,
        // Forward referer to backend for security checks
        'referer': referer || origin,
      },
      cache: 'no-store',
    });

    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch image' },
        { status: imageResponse.status }
      );
    }

    // Get the image blob
    const blob = await imageResponse.blob();
    
    // Return the image with security headers
    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type': imageResponse.headers.get('content-type') || 'image/jpeg',
        // Security headers
        'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        // Prevent opening in new tab - backend will block if referer is missing/invalid
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    });
  } catch (error) {
    console.error('[ProfileImage API] Error:', error);
    
    // Provide more specific error messages
    if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
      return NextResponse.json(
        { 
          error: 'Backend server connection failed',
          message: `Unable to connect to backend at ${baseUrl}. Please ensure the backend server is running.`
        },
        { status: 503 }
      );
    }
    
    return NextResponse.json(
      { error: 'Internal server error', message: error.message },
      { status: 500 }
    );
  }
}

