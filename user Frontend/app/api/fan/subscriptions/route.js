import { NextResponse } from "next/server";
import { BASE_API_URL, API_ROUTES } from "@/lib/api/routes";

/**
 * API Route: GET /api/fan/subscriptions
 * Fetches subscriptions tab data
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const creatorId = searchParams.get("creatorId");
    const page = searchParams.get("page") || "1";
    const pageSize = searchParams.get("pageSize") || "20";

    // Fetch subscribed creators
    const subscriptionsResponse = await fetch(API_ROUTES.SUBSCRIPTION.SUBSCRIBED_CREATORS, {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    // Fetch feed (creator-specific or general)
    let feedResponse;
    let feedData = { items: [] }; // Default empty feed
    
    try {
      if (creatorId) {
        feedResponse = await fetch(
          `${API_ROUTES.FAN.SUBSCRIBED_CREATOR_FEED(creatorId)}?page=${page}&pageSize=${pageSize}`,
          {
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
          }
        );
        
        // Handle 404 gracefully - endpoint might not exist, use creator feed instead
        if (feedResponse.status === 404) {
          console.warn(`Subscription feed endpoint not found for creator ${creatorId}, falling back to creator feed`);
          // Fallback to creator feed endpoint
          feedResponse = await fetch(
            `${API_ROUTES.FAN.FEED_CREATOR(creatorId)}?page=${page}&pageSize=${pageSize}`,
            {
              headers: {
                "Content-Type": "application/json",
              },
              cache: "no-store",
            }
          );
        }
        
        if (feedResponse.ok) {
          feedData = await feedResponse.json();
        }
      } else {
        feedResponse = await fetch(
          `${API_ROUTES.FAN.FEED}?page=${page}&pageSize=${pageSize}`,
          {
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
          }
        );
        
        if (feedResponse.ok) {
          feedData = await feedResponse.json();
        }
      }
    } catch (feedError) {
      console.error("Error fetching feed:", feedError);
      // Continue with empty feed instead of failing
      feedData = { items: [] };
    }

    // Fetch following
    const followingResponse = await fetch(API_ROUTES.FOLLOW.FOLLOWING, {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    // Fetch upcoming renewals
    const renewalsResponse = await fetch(API_ROUTES.FAN.UPCOMING_RENEWALS, {
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    const subscriptionsData = await subscriptionsResponse.json();
    const followingData = await followingResponse.json();
    const renewalsData = await renewalsResponse.json();

    return NextResponse.json({
      success: true,
      data: {
        subscriptions: subscriptionsData || [],
        feed: feedData || { items: [] },
        following: followingData || [],
        renewals: renewalsData || [],
      },
    });
  } catch (error) {
    console.error("Error fetching subscriptions data:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to fetch subscriptions data",
      },
      { status: 500 }
    );
  }
}
