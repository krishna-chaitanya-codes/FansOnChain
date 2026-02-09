import { NextResponse } from "next/server";
import { BASE_API_URL, API_ROUTES } from "@/lib/api/routes";

/**
 * API Route: GET /api/fan/discover
 * Fetches discover tab data (trending content and feed)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";
    const pageSize = searchParams.get("pageSize") || "20";

    // Fetch trending content
    const trendingResponse = await fetch(`${API_ROUTES.FAN.TRENDING_CONTENT}`, {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store", // Always fetch fresh data for discover
    });

    // Fetch feed
    const feedResponse = await fetch(
      `${API_ROUTES.FAN.FEED}?page=${page}&pageSize=${pageSize}`,
      {
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const trendingData = await trendingResponse.json();
    const feedData = await feedResponse.json();

    return NextResponse.json({
      success: true,
      data: {
        trending: trendingData || [],
        feed: feedData || { items: [] },
      },
    });
  } catch (error) {
    console.error("Error fetching discover data:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch discover data",
      },
      { status: 500 }
    );
  }
}

