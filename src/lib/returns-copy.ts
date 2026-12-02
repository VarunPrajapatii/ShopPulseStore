/**
 * Customer-facing copy for return eligibility blocks and order lifecycle states.
 *
 * The tracking hub and return APIs provide machine codes and state flags; this
 * module converts them into stable customer copy without guessing eligibility.
 */

import type { HubOrder } from '@/lib/returns-types';

const SHIPMENT_IN_TRANSIT_COPY =
  'This order has already shipped and can no longer be cancelled. You can refuse the parcel when it arrives, or accept it and start a return after delivery.';

export const RETURN_BLOCK_CODE_COPY: Record<string, string> = {
  NOT_DELIVERED:
    'Return or report a problem will be available once your order is delivered.',
  POLICY_DISALLOWS:
    'This item does not qualify for a return, exchange, or replacement.',
  WINDOW_CLOSED: 'The return window for this item has closed.',
  CHAIN_DISABLED: 'An exchange is not available for this item.',
  FULLY_RETURNED: 'All units of this item already have a return request.',
  NOT_ELIGIBLE: 'No return option is available for this item right now.',
};

export function getReturnBlockCopy(
  code: string | null | undefined
): string | null {
  if (!code) return null;
  return RETURN_BLOCK_CODE_COPY[code] ?? RETURN_BLOCK_CODE_COPY.NOT_ELIGIBLE;
}

export function getOrderStateMessage(order: HubOrder): string | null {
  if (order.orderStatus === 'CANCELLATION_PENDING') {
    return order.cancellationDelayed
      ? 'Your cancellation is taking longer than usual to confirm with the courier. It has been flagged for the store to review. If you paid online, your refund starts after confirmation.'
      : 'Cancellation requested. We are waiting for the courier to confirm it. If you paid online, your refund starts after confirmation.';
  }

  if (order.orderStatus === 'CANCELLED') {
    switch (order.cancellationRefund?.status) {
      case 'PROCESSING':
        return 'Order cancelled. Your refund is being processed to your original payment method.';
      case 'COMPLETED':
        return 'Order cancelled. Your refund has been sent to your original payment method.';
      case 'RETRYING':
        return 'Order cancelled. Your refund hit a delay and is being retried automatically.';
      case 'MANUAL_NEEDED':
        return "Order cancelled. We couldn't send your refund automatically. Please contact the store to arrange it.";
      case 'NOT_APPLICABLE':
        return 'Order cancelled. No payment was collected, so no refund is needed.';
      default:
        return null;
    }
  }

  if (order.orderStatus === 'EXPIRED') {
    return 'Payment was not completed, so this order was closed. You can place a new order anytime.';
  }

  if (order.orderStatus === 'RETURN_IN_TRANSIT') {
    return 'Your parcel is on its way back to the seller. If you paid online, the refund starts once the seller receives it.';
  }

  if (order.orderStatus === 'RETURNED') {
    return 'The parcel is back with the seller. Any online payment is being refunded.';
  }

  if (!order.canCancel && order.cancelBlockedReason === 'SHIPMENT_IN_TRANSIT') {
    return SHIPMENT_IN_TRANSIT_COPY;
  }

  return null;
}
