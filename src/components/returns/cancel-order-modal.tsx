'use client';

/**
 * CancelOrderModal — cancel an order with a reason.
 *
 * Decision (locked): reasons are PLACEHOLDER UI for now; the seller will wire
 * real seller-configured reasons in the backend later. The reason `code`s below
 * are stable placeholders so the submit shape is already correct.
 *
 * On open we fetch the cancel preview to show the exact refund legs and whether
 * cancellation is instant or needs seller confirmation. Cancel is only ever
 * reachable when the hub reported `order.canCancel` — we never re-derive it.
 */

import { Dialog, Transition } from '@headlessui/react';
import { Fragment, useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import IconButton from '@/components/ui/icon-button';
import Currency from '@/components/ui/currency';
import {
  cancelOrderByCustomer,
  getCancelPreview,
  ReturnsApiError,
} from '@/lib/returns-api';
import type { CancelPreviewResponse } from '@/lib/returns-types';

const SHIPMENT_IN_TRANSIT_COPY =
  'This order has already shipped and can no longer be cancelled. You can refuse the parcel when it arrives, or accept it and start a return after delivery.';

const PREVIEW_BLOCKED_MESSAGES: Record<string, string> = {
  SHIPMENT_IN_TRANSIT: SHIPMENT_IN_TRANSIT_COPY,
  ALREADY_DELIVERED:
    'This order has been delivered and can no longer be cancelled. You can start a return or report a product problem if one is available.',
  ALREADY_CANCELLED: 'This order has already been cancelled.',
  BOOKING_IN_PROGRESS:
    'Your shipment is still being booked. Please wait a minute and try again.',
};

const POST_CANCEL_ERROR_MESSAGES: Record<string, string> = {
  SHIPMENT_IN_TRANSIT: SHIPMENT_IN_TRANSIT_COPY,
  ALREADY_DELIVERED:
    'This order has been delivered and can no longer be cancelled. You can start a return or report a product problem if one is available.',
  ALREADY_CANCELLED: 'This order has already been cancelled.',
  BOOKING_IN_PROGRESS:
    'Your shipment is still being booked. Please wait a minute and try again.',
  CANCEL_FAILED:
    "We couldn't cancel the order. Please try again. If the parcel is with the courier, you can refuse it at delivery or return it after delivery.",
  REFUND_OVERRIDE_NOT_SUPPORTED:
    'Cancellation refunds return to the original payment method. Choosing a different destination is not available.',
};

const CANCEL_UNAVAILABLE_COPY =
  'This order can no longer be cancelled. Check the delivery details for the next available action.';

// PLACEHOLDER reasons — replace with seller-configured list when backend lands.

const PLACEHOLDER_REASONS: Array<{ code: string; label: string }> = [
  { code: 'ORDERED_BY_MISTAKE', label: 'Ordered by mistake' },
  { code: 'BETTER_PRICE_ELSEWHERE', label: 'Found a better price elsewhere' },
  { code: 'DELIVERY_TOO_SLOW', label: 'Item won’t arrive in time' },
  {
    code: 'CHANGE_ORDER_DETAILS',
    label: 'Need to change address or order details',
  },
  { code: 'OTHER', label: 'Other reason' },
];

interface CancelOrderModalProps {
  orderId: string;
  open: boolean;
  onClose: () => void;
  onCancelled: () => void;
}

const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  orderId,
  open,
  onClose,
  onCancelled,
}) => {
  const [preview, setPreview] = useState<CancelPreviewResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [previewAttempt, setPreviewAttempt] = useState(0);
  const [reasonCode, setReasonCode] = useState<string | null>(null);
  const [reasonText, setReasonText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setPreview(null);
      setPreviewFailed(false);
      setReasonCode(null);
      setReasonText('');
      setSubmitting(false);
      return;
    }
    const controller = new AbortController();
    setPreview(null);
    setPreviewFailed(false);
    setLoadingPreview(true);
    getCancelPreview(orderId, controller.signal)
      .then(setPreview)
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPreview(null);
        setPreviewFailed(true);
      })
      .finally(() => setLoadingPreview(false));
    return () => controller.abort();
  }, [open, orderId, previewAttempt]);

  const handleConfirm = async () => {
    if (
      loadingPreview ||
      previewFailed ||
      !preview ||
      preview.canCancel === false
    ) {
      return;
    }
    if (!reasonCode) {
      toast.error('Please select a reason.');
      return;
    }
    if (reasonCode === 'OTHER' && reasonText.trim().length === 0) {
      toast.error('Please tell us the reason.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await cancelOrderByCustomer(
        orderId,
        reasonCode,
        reasonText.trim() || undefined
      );
      toast.success(
        res.status === 'CANCELLED'
          ? 'Your order has been cancelled.'
          : 'Cancellation requested. We’ll confirm shortly.'
      );
      onClose();
      onCancelled();
    } catch (err) {
      const code = err instanceof ReturnsApiError ? err.code : 'UNKNOWN';
      toast.error(
        code === 'ILLEGAL_STATE'
          ? CANCEL_UNAVAILABLE_COPY
          : (POST_CANCEL_ERROR_MESSAGES[code] ??
            POST_CANCEL_ERROR_MESSAGES.CANCEL_FAILED)
      );
    } finally {
      setSubmitting(false);
    }
  };

  const blocked = preview?.canCancel === false;
  const previewUnavailable = previewFailed && !loadingPreview;
  const pendingConfirmation =
    preview?.canCancel === true &&
    preview.cancelMode === 'PENDING_CONFIRMATION';

  return (
    <Transition show={open} appear as={Fragment}>
      <Dialog as="div" className="relative z-20" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-2xl bg-white p-6 text-left align-middle shadow-2xl transition-all">
                <div className="absolute right-4 top-4">
                  <IconButton onClick={onClose} icon={<X size={15} />} />
                </div>

                <Dialog.Title className="text-lg font-semibold text-foreground">
                  Cancel this order?
                </Dialog.Title>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tell us why you’re cancelling. This can’t be undone.
                </p>

                {loadingPreview ? (
                  <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Checking refund
                    details…
                  </div>
                ) : (
                  preview &&
                  preview.refundsRequired.length > 0 && (
                    <div className="mt-4 rounded-xl bg-muted/60 p-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Refund on cancellation
                      </p>
                      <ul className="mt-2 space-y-1">
                        {preview.refundsRequired.map((leg, i) => (
                          <li
                            key={i}
                            className="flex items-center justify-between text-sm"
                          >
                            <span className="text-muted-foreground">
                              {leg.sourceLabel}
                            </span>
                            <Currency
                              amount={leg.amountInr}
                              className="text-sm"
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                )}

                {previewUnavailable && (
                  <div
                    role="alert"
                    className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
                  >
                    <p>
                      We couldn't check whether this order can still be cancelled. Please try again.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPreviewAttempt((attempt) => attempt + 1)}
                      className="mt-2 font-semibold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {pendingConfirmation && (
                  <div className="mt-4 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
                    The courier must confirm this cancellation. If you paid online, your refund starts after confirmation.
                  </div>
                )}

                {blocked ? (
                  <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                    {PREVIEW_BLOCKED_MESSAGES[
                      preview?.blockedReason ?? 'UNKNOWN'
                    ] ?? CANCEL_UNAVAILABLE_COPY}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    {PLACEHOLDER_REASONS.map((reason) => (
                      <label
                        key={reason.code}
                        className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 text-sm transition hover:border-primary"
                      >
                        <input
                          type="radio"
                          name="cancel-reason"
                          value={reason.code}
                          checked={reasonCode === reason.code}
                          onChange={() => setReasonCode(reason.code)}
                          className="h-4 w-4 accent-primary"
                        />
                        <span className="text-foreground">{reason.label}</span>
                      </label>
                    ))}

                    {reasonCode === 'OTHER' && (
                      <textarea
                        value={reasonText}
                        onChange={(e) =>
                          setReasonText(e.target.value.slice(0, 500))
                        }
                        rows={3}
                        placeholder="Tell us a bit more…"
                        className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-primary"
                      />
                    )}
                  </div>
                )}

                <div className="mt-5 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Keep order
                  </button>
                  {!blocked && (
                    <button
                      type="button"
                      disabled={
                        submitting ||
                        loadingPreview ||
                        previewFailed ||
                        !preview ||
                        !reasonCode
                      }
                      onClick={handleConfirm}
                      className="flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {submitting && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      Cancel order
                    </button>
                  )}
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
};

export default CancelOrderModal;
