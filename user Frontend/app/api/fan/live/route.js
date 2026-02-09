import { NextResponse } from "next/server";

/**
 * API Route: GET /api/fan/live
 * Fetches live tab data (live now events and upcoming streams)
 * 
 * TODO: Replace with actual API endpoints when available
 */
export async function GET(request) {
  try {
    // TODO: Replace with actual API calls
    // const liveNowResponse = await fetch(`${BASE_API_URL}/live/now`);
    // const upcomingResponse = await fetch(`${BASE_API_URL}/live/upcoming`);

    // Placeholder data structure
    const liveNowEvents = [];
    const upcomingStreams = [];

    return NextResponse.json({
      success: true,
      data: {
        liveNow: liveNowEvents,
        upcoming: upcomingStreams,
      },
    });
  } catch (error) {
    console.error("Error fetching live data:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch live data",
      },
      { status: 500 }
    );
  }
}

