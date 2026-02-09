/**
 * Wallet Debug Logger
 * Sends step-by-step debug logs to server (excluding redirect logs)
 */

export async function logWalletStep(step, data) {
  // Skip redirect logs (user doesn't want these)
  if (data?.type === 'connect_redirect') {
    return;
  }

  try {
    await fetch('/api/logs/wallet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'debug_step',
        step: step,
        timestamp: new Date().toISOString(),
        ...data,
      }),
    }).catch(() => {});
  } catch (error) {
    // Silent fail - don't break the flow
  }
}

