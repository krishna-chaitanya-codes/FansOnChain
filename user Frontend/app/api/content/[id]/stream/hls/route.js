import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_ROUTES } from '@/lib/api/routes';

/**
 * Next.js API Route Proxy for HLS Stream
 * Proxies HLS manifest requests to backend, hiding Cloudflare URLs
 */
export async function GET(request, { params }) {
  try {
    // In Next.js 13+ App Router, params is a Promise
    const resolvedParams = await params;
    const { id: contentId } = resolvedParams || {};
    
    if (!contentId) {
      return NextResponse.json(
        { error: 'Content ID is required' },
        { status: 400 }
      );
    }
    
    // Get auth token from cookie (try multiple cookie names and Authorization header)
    const cookieStore = await cookies();
    const authToken = cookieStore.get('accessToken')?.value ||
                      cookieStore.get('auth_token')?.value || 
                      cookieStore.get('token')?.value ||
                      request.headers.get('authorization')?.replace('Bearer ', '') ||
                      null;
    
    if (!authToken) {
      const allCookies = cookieStore.getAll();
      console.error('[HLS Stream API] No auth token found. Available cookies:', 
        allCookies.map(c => c.name)
      );
      return NextResponse.json(
        { error: 'Unauthorized', details: 'No token found in cookies or headers' },
        { status: 401 }
      );
    }
    
    // Get referer for security
    const referer = request.headers.get('referer');
    const origin = request.headers.get('origin') || request.nextUrl.origin;
    
    // Extract base URL from API_ROUTES and construct backend URL
    const mediaUrl = API_ROUTES.CONTENT.MEDIA(contentId, 'media');
    const baseUrl = mediaUrl.split('/content/')[0];
    
    // Get variant parameter from query string if present
    const { searchParams } = new URL(request.url);
    const variant = searchParams.get('variant');
    
    // Construct backend URL with variant parameter if present
    let backendUrl = `${baseUrl}/content/${contentId}/stream/hls`;
    if (variant) {
      backendUrl += `?variant=${encodeURIComponent(variant)}`;
    }
    
    const response = await fetch(backendUrl, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
        'referer': referer || origin,
      },
      cache: 'no-store',
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      return new NextResponse(errorText, {
        status: response.status,
        headers: {
          'Content-Type': 'text/plain',
        },
      });
    }
    
    // Get the manifest content
    const manifestContent = await response.text();
    
    // Extract thumbnail URL from backend response header if available
    const thumbnailUrl = response.headers.get('x-thumbnail-url');
    
    // Return the manifest with appropriate headers
    const headers = {
      'Content-Type': 'application/vnd.apple.mpegurl',
      'Cache-Control': 'private, no-cache, no-store, must-revalidate',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
    };
    
    // Forward thumbnail URL header if present
    if (thumbnailUrl) {
      headers['X-Thumbnail-Url'] = thumbnailUrl;
    }
    
    return new NextResponse(manifestContent, {
      status: 200,
      headers: headers,
    });
  } catch (error) {
    console.error('[HLS Stream API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load HLS stream' },
      { status: 500 }
    );
  }
}

