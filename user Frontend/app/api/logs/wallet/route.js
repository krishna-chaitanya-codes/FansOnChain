/**
 * Wallet Logging API Endpoint
 * Logs wallet-related events on the server side
 */

import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/logs/wallet
 * Logs wallet connection events
 */
export async function POST(request) {
  try {
    const data = await request.json();
    
    // Skip redirect logs (user doesn't want these)
    if (data.type === 'connect_redirect') {
      return NextResponse.json({ success: true, message: 'Log skipped' });
    }
    
    // Log debug steps
    if (data.type === 'debug_step') {
      
      return NextResponse.json({ success: true, message: 'Debug log recorded' });
    }
    
    // Log other wallet events
   

    return NextResponse.json({
      success: true,
      message: 'Log recorded',
    });
  } catch (error) {
    console.error('❌ [WALLET LOG ERROR]', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/logs/wallet
 * Health check
 */
export async function GET(request) {
  return NextResponse.json({
    status: 'ok',
    message: 'Wallet logging endpoint is active',
    timestamp: new Date().toISOString(),
  });
}

