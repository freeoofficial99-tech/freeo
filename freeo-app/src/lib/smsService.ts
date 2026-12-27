// SMS Notification Service - Mock implementation
// In production, replace with Twilio/Firebase/AWS SNS

export interface SMSNotification {
  to: string; // Phone number
  message: string;
  type: 'item_posted' | 'item_requested' | 'request_approved' | 'request_cancelled';
}

/**
 * Send SMS notification (Mock mode - shows alert)
 * In production, integrate with Twilio/Firebase Cloud Messaging
 */
export async function sendSMSNotification(
  phone: string | null,
  message: string,
  type: SMSNotification['type']
): Promise<boolean> {
  if (!phone) {
    console.log('No phone number provided for SMS notification');
    return false;
  }

  // Mock mode - simulate SMS with console log and return success
  console.log('📱 SMS Notification (Mock Mode):');
  console.log('To:', phone);
  console.log('Type:', type);
  console.log('Message:', message);

  // In production, replace with:
  // const twilio = require('twilio');
  // const client = twilio(accountSid, authToken);
  // await client.messages.create({
  //   body: message,
  //   from: process.env.TWILIO_PHONE_NUMBER,
  //   to: phone
  // });

  return true;
}

/**
 * Generate SMS message for item posted
 */
export function generateItemPostedMessage(itemTitle: string): string {
  return `✅ Your item "${itemTitle}" has been posted on Freeo! You'll receive notifications when someone requests it.`;
}

/**
 * Generate SMS message for item requested (notify giver)
 */
export function generateItemRequestedMessage(
  itemTitle: string,
  requesterName: string
): string {
  return `🔔 ${requesterName} requested your item "${itemTitle}" on Freeo. Check the app to review the request!`;
}

/**
 * Generate SMS message for request approved (notify requester)
 */
export function generateRequestApprovedMessage(
  itemTitle: string,
  giverName: string
): string {
  return `🎉 Great news! ${giverName} approved your request for "${itemTitle}". Open Freeo to see pickup details.`;
}

/**
 * Generate SMS message for request cancelled
 */
export function generateRequestCancelledMessage(itemTitle: string): string {
  return `ℹ️ The request for "${itemTitle}" has been cancelled. The item is available again on Freeo.`;
}

/**
 * Show mock SMS notification in browser (for demo mode)
 */
export function showMockSMSNotification(phone: string, message: string): void {
  // Show a toast-like notification in production
  // For now, just log it
  if (typeof window !== 'undefined') {
    console.log(`📱 SMS would be sent to ${phone}:`);
    console.log(message);

    // Optional: Show browser notification if permitted
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Freeo SMS Notification (Demo)', {
        body: message,
        icon: '/favicon.ico',
      });
    }
  }
}
