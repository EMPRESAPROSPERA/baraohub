/**
 * Utility to send quotation notifications to n8n webhook
 * Fire-and-forget pattern: failures don't block the main action
 */

export type NotificationEvent = 'approved' | 'rejected';

export interface QuotationNotificationPayload {
  quotation_id: string;
  event: NotificationEvent;
  client_name: string;
  client_phone?: string;
  client_email?: string;
  total_value: number;
  status: string;
  lost_reason?: string | null;
  lost_notes?: string | null;
  items?: Array<{
    product_name: string;
    quantity: number;
    unit_price: number;
  }>;
}

/**
 * Send quotation notification to n8n webhook
 * Fire-and-forget: errors are logged but don't throw
 */
export async function notifyN8nQuotation(payload: QuotationNotificationPayload): Promise<void> {
  try {
    // Get webhook URL from environment
    const webhookUrl = import.meta.env.VITE_N8N_QUOTATION_WEBHOOK_URL;

    if (!webhookUrl) {
      console.warn(
        '[notifyN8nQuotation] ⚠️ VITE_N8N_QUOTATION_WEBHOOK_URL not configured. Skipping notification.'
      );
      return;
    }

    console.log(
      `[notifyN8nQuotation] 📤 Sending ${payload.event} notification for quotation ${payload.quotation_id}`
    );

    // Fire-and-forget: don't await, don't throw
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.warn(
        `[notifyN8nQuotation] ⚠️ Webhook returned status ${response.status}: ${response.statusText}`
      );
      return;
    }

    console.log('[notifyN8nQuotation] ✅ Notification sent successfully');
  } catch (error) {
    // Log error but don't throw — fire-and-forget pattern
    console.error('[notifyN8nQuotation] ❌ Error sending notification:', error);
  }
}

/**
 * Fire notification in background (truly fire-and-forget)
 * Does not return promise, cannot be awaited
 */
export function notifyN8nQuotationAsync(payload: QuotationNotificationPayload): void {
  // Use setTimeout to ensure it runs after current execution
  setTimeout(() => {
    notifyN8nQuotation(payload).catch(console.error);
  }, 0);
}
