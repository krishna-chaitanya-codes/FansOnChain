import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_ROUTES } from '@/lib/api/routes';

/**
 * Next.js API Route Proxy for DASH Stream
 * Proxies DASH manifest requests to backend, hiding Cloudflare URLs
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
      console.error('[DASH Stream API] No auth token found. Available cookies:', 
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
    
    // Extract base URL from API_ROUTES
    const mediaUrl = API_ROUTES.CONTENT.MEDIA(contentId, 'media');
    const baseUrl = mediaUrl.split('/content/')[0];
    const backendUrl = `${baseUrl}/content/${contentId}/stream/dash`;
    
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
    
    // Get the manifest content as blob
    const manifestBlob = await response.blob();
    
    // Return the manifest with appropriate headers
    return new NextResponse(manifestBlob, {
      status: 200,
      headers: {
        'Content-Type': 'application/dash+xml',
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
      },
    });
  } catch (error) {
    console.error('[DASH Stream API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load DASH stream' },
      { status: 500 }
    );
  }
}

