import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_ROUTES } from '@/lib/api/routes';

/**
 * Next.js API Route Proxy for HLS Segments
 * Proxies segment requests to backend, hiding Cloudflare URLs
 */
export async function GET(request, { params }) {
  try {
    // In Next.js 13+ App Router, params is a Promise
    const resolvedParams = await params;
    const { id: contentId } = resolvedParams || {};
    const { searchParams } = new URL(request.url);
    const segmentPath = searchParams.get('path');
    
    if (!contentId) {
      return NextResponse.json(
        { error: 'Content ID is required' },
        { status: 400 }
      );
    }
    
    if (!segmentPath) {
      return NextResponse.json(
        { error: 'Segment path is required' },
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
      console.error('[HLS Segment API] No auth token found. Available cookies:', 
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
    const backendUrl = `${baseUrl}/content/${contentId}/stream/segment?path=${encodeURIComponent(segmentPath)}`;
    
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
    
    // Get the segment content as blob
    const segmentBlob = await response.blob();
    
    // Return the segment with appropriate headers
    return new NextResponse(segmentBlob, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp2t',
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
      },
    });
  } catch (error) {
    console.error('[HLS Segment API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to load video segment' },
      { status: 500 }
    );
  }
}

