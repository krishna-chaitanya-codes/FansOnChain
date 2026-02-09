/**
 * Helius Webhook Endpoint
 * 
 * Receives webhook notifications from Helius when transactions occur
 * on monitored wallet addresses.
 * 
 * Setup Instructions:
 * 1. Go to Helius Dashboard: https://dashboard.helius.dev/
 * 2. Create a new webhook
 * 3. Set webhook URL to: https://yourdomain.com/api/webhooks/helius
 * 4. Add wallet addresses to monitor (creator, admin, agent wallets)
 * 5. Set webhook type to "TRANSACTION"
 * 
 * Webhook Payload Structure:
 * {
 *   "webhookId": "...",
 *   "type": "TRANSACTION",
 *   "data": [{
 *     "signature": "...",
 *     "type": "TRANSFER",
 *     "source": "...",
 *     "destination": "...",
 *     "amount": 8002168,
 *     "mint": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
 *     ...
 *   }]
 * }
 */

import { NextResponse } from 'next/server';
import { BASE_API_URL } from '@/lib/api/routes';

export const dynamic = 'force-dynamic';

/**
 * POST /api/webhooks/helius
 * Receives webhook from Helius when transaction occurs
 */
export async function POST(request) {
  try {
    const payload = await request.json();
    
    // Verify webhook is from Helius (optional - add signature verification)
    // For now, we'll trust the webhook source
    
    if (payload.type !== 'TRANSACTION') {
      return NextResponse.json({ 
        success: true, 
        message: 'Webhook received but not a transaction type' 
      });
    }

    if (!payload.data || payload.data.length === 0) {
      return NextResponse.json({ 
        success: true, 
        message: 'No transaction data' 
      });
    }

    // Process each transaction in the webhook
    const results = [];
    
    for (const txData of payload.data) {
      try {
        const signature = txData.signature;
        const txType = txData.type; // TRANSFER, SWAP, etc.
        
        // Forward transaction to backend for processing
        // Backend will verify transaction and process payment split
        const backendResponse = await fetch(`${BASE_API_URL}/transactions/webhook`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            // Add webhook secret header if needed
            // 'X-Webhook-Secret': process.env.HELIUS_WEBHOOK_SECRET,
          },
          body: JSON.stringify({
            signature: signature,
            type: txType,
            source: txData.source,
            destination: txData.destination,
            amount: txData.amount,
            mint: txData.mint,
            timestamp: txData.timestamp || Date.now(),
            slot: txData.slot,
            // Include full transaction data for backend processing
            transactionData: txData,
          }),
        });

        if (!backendResponse.ok) {
          const errorText = await backendResponse.text();
          results.push({
            signature,
            success: false,
            error: errorText,
          });
          continue;
        }

        const backendResult = await backendResponse.json();
        
        results.push({
          signature,
          success: true,
          result: backendResult,
        });

      } catch (txError) {
        results.push({
          signature: txData.signature,
          success: false,
          error: txError.message,
        });
      }
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      results: results,
    });

  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to process webhook',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/webhooks/helius
 * Health check endpoint for webhook
 */
export async function GET(request) {
  return NextResponse.json({
    status: 'ok',
    message: 'Helius webhook endpoint is active',
    timestamp: new Date().toISOString(),
  });
}


