import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_ROUTES } from '@/lib/api/routes';

/**
 * Next.js API Route Proxy for Content Media (Images/Videos)
 * This proxy adds the x-image-token header and forwards the request to the backend
 * The img/video src uses this proxy URL, so backend security can block direct access
 * 
 * Security: Checks referer to prevent opening in new tab
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const contentId = searchParams.get('contentId');
    const type = searchParams.get('type') || 'media'; // 'media' or 'thumbnail'
    
    if (!contentId) {
      return NextResponse.json(
        { error: 'Content ID is required' },
        { status: 400 }
      );
    }
    
    // 🔒 SECURITY: Check referer to prevent opening in new tab
    const referer = request.headers.get('referer');
    const origin = request.headers.get('origin') || request.nextUrl.origin;
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_FRONTEND_URL 
      || 'https://fansonchain.live',
      // || 'http://localhost:3001',
      // 'http://localhost:3001',
      // 'http://localhost:3000',
      // 'http://127.0.0.1:3001',
      // 'http://127.0.0.1:3000',
      origin,
    ].filter(Boolean);

    // Allow requests from same origin or allowed origins (less strict for development)
    const isAllowedOrigin = !referer || allowedOrigins.some(allowed => referer.startsWith(allowed));
    
    // Block if opened in new tab (sec-fetch-dest will be 'document')
    const secFetchDest = request.headers.get('sec-fetch-dest');
    const secFetchMode = request.headers.get('sec-fetch-mode');
    const isDirectNavigation = secFetchDest === 'document' || secFetchMode === 'navigate';
    
    // Only block if it's clearly a direct navigation AND not from allowed origin
    if (isDirectNavigation && !isAllowedOrigin) {
      return NextResponse.json(
        { error: 'Direct navigation not allowed' },
        { status: 403 }
      );
    }
    
    // Get auth token from cookie (set by frontend)
    // Try multiple cookie names and also check Authorization header as fallback
    const cookieStore = await cookies();
    const authToken = cookieStore.get('accessToken')?.value ||
                      cookieStore.get('auth_token')?.value || 
                      cookieStore.get('token')?.value ||
                      request.headers.get('authorization')?.replace('Bearer ', '') ||
                      null;
    
    if (!authToken) {
      const allCookies = cookieStore.getAll();
      console.error('[ContentMedia API] No auth token found. Available cookies:', 
        allCookies.map(c => c.name)
      );
      return NextResponse.json(
        { error: 'Authentication required', details: 'No token found in cookies or headers' },
        { status: 401 }
      );
    }

    // Step 1: Get the content media token from backend
    const tokenUrl = API_ROUTES.CONTENT.MEDIA_TOKEN(contentId, type);
    

    const tokenResponse = await fetch(tokenUrl, {
      headers: { 'Authorization': `Bearer ${authToken}` },
      cache: 'no-store',
    });
    

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText || 'Unknown error' };
      }
      
      // Extract error message from nested structures (backend may return error.message or error.error.message)
      const errorMessage = errorData?.message || 
                          errorData?.error?.message || 
                          errorData?.details ||
                          errorData?.error ||
                          errorText || 
                          'Unknown error';
      
      console.error('[ContentMedia API] Token request failed:', {
        status: tokenResponse.status,
        statusText: tokenResponse.statusText,
        error: errorData,
        extractedMessage: errorMessage,
        url: tokenUrl,
      });
      
      if (tokenResponse.status === 404) {
        return NextResponse.json(
          { error: 'Content media not found', details: errorMessage },
          { status: 404 }
        );
      }
      if (tokenResponse.status === 403) {
        return NextResponse.json(
          { error: 'Access denied. You may need to purchase this content.', details: errorMessage },
          { status: 403 }
        );
      }
      if (tokenResponse.status === 400) {
        // Check if this is a Cloudflare Stream signing error
        const isCloudflareError = errorMessage.includes('signed URL') || 
                                 errorMessage.includes('stream token') ||
                                 errorMessage.includes('sign token') ||
                                 errorMessage.includes('DECODER routines');
        
        return NextResponse.json(
          { 
            error: 'Bad request', 
            details: errorMessage,
            ...(isCloudflareError && { 
              hint: 'This appears to be a Cloudflare Stream configuration issue. Please check backend Cloudflare Stream credentials and token signing configuration.'
            })
          },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to get token', details: errorMessage },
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

    // Step 2: Fetch the actual media with token (for non-Cloudflare Stream media)
    const mediaUrl = API_ROUTES.CONTENT.MEDIA(contentId, type);
    const mediaResponse = await fetch(mediaUrl, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'x-image-token': token,
        // Forward referer to backend for security checks
        'referer': referer || origin,
      },
      cache: 'no-store',
    });

    if (!mediaResponse.ok) {
      const errorText = await mediaResponse.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch {
        errorData = { message: errorText || 'Unknown error' };
      }
      
      console.error('[ContentMedia API] Media request failed:', {
        status: mediaResponse.status,
        statusText: mediaResponse.statusText,
        error: errorData,
        url: mediaUrl,
      });
      
      // Check if backend is telling us to use signed URLs (Cloudflare Stream)
      if (mediaResponse.status === 400 && 
          (errorData.message?.includes('Cloudflare Stream') || 
           errorData.details?.includes('Cloudflare Stream') ||
           errorData.message?.includes('signed URLs') ||
           errorData.details?.includes('signed URLs'))) {
        // The token endpoint should have returned a signed URL, but it didn't
        // This might be a backend issue, but we'll return a helpful error
        return NextResponse.json(
          { 
            error: 'Bad request', 
            details: errorData.message || errorData.details || 'Cloudflare Stream videos must be accessed via signed URLs. The token endpoint should return a signed URL.'
          },
          { status: 400 }
        );
      }
      
      if (mediaResponse.status === 403) {
        return NextResponse.json(
          { error: 'Access denied. Token may be expired or invalid.', details: errorData.message },
          { status: 403 }
        );
      }
      if (mediaResponse.status === 400) {
        return NextResponse.json(
          { error: 'Bad request', details: errorData.message || errorData.details || 'Invalid request parameters' },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: 'Failed to fetch media', details: errorData.message || errorData.details || `Backend returned ${mediaResponse.status}` },
        { status: mediaResponse.status }
      );
    }

    const contentType = mediaResponse.headers.get('content-type') || '';
    
    // Check if it's HLS manifest (Cloudflare Stream)
    if (contentType.includes('application/vnd.apple.mpegurl') || contentType.includes('application/x-mpegURL')) {
      const manifestContent = await mediaResponse.text();
      
      // Extract thumbnail URL from backend response header if available
      const thumbnailUrl = mediaResponse.headers.get('x-thumbnail-url');
      
      // Return HLS manifest directly - frontend can use this as video source
      const responseHeaders = {
        'Content-Type': 'application/vnd.apple.mpegurl',
        'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
      };
      
      // Forward thumbnail URL header if present
      if (thumbnailUrl) {
        responseHeaders['X-Thumbnail-Url'] = thumbnailUrl;
      }
      
      return new NextResponse(manifestContent, {
        status: 200,
        headers: responseHeaders,
      });
    }
    
    // Check if it's JSON (legacy - should not happen with new implementation)
    if (contentType.includes('application/json')) {
      const cloudflareData = await mediaResponse.json();
      
      // Return Cloudflare URLs as JSON (fallback)
      return NextResponse.json(cloudflareData, {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        },
      });
    }

    // Get the media blob
    const blob = await mediaResponse.blob();
    
    // Determine content type from response
    // const contentType = mediaResponse.headers.get('content-type') || 'application/octet-stream';
    
    // Return the media with security headers
    return new NextResponse(blob, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        // Security headers
        'Cache-Control': 'private, no-cache, no-store, must-revalidate, max-age=0',
        'Pragma': 'no-cache',
        'Expires': '0',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN',
        // Prevent opening in new tab - backend will block if referer is missing/invalid
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        // For video/audio files
        'Accept-Ranges': 'bytes',
      },
    });
  } catch (error) {
    console.error('[ContentMedia API] Error:', error);
    
    // Provide more specific error messages
    if (error.code === 'ECONNREFUSED' || error.message?.includes('fetch failed')) {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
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

