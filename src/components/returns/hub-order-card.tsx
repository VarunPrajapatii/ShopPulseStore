'use client';

/**
 * HubOrderCard — the order summary header on the tracking hub.
 *
 * Renders the order identity, status, money breakdown, and shipping address,
 * plus the three primary CTAs. CTA visibility is driven STRICTLY by server
 * truth — Cancel shows only when `order.canCancel`; invoice buttons come from
 * `invoices[]` (a URL is present only when the session holds INVOICE
 * capability). Start-a-return shows only when the caller reports at least one
 * returnable item.
 */

import {
  FileText,
  LockKeyhole,
  Mail,
  MapPin,
  PanelRightOpen,
  XCircle,
} from 'lucide-react';
import StatusBadge from '@/components/returns/status-badge';
import OrderPriceBreakdown from '@/components/returns/order-price-breakdown';
import { getOrderStateMessage } from '@/lib/returns-copy';
import type { HubInvoice, HubOrder } from '@/lib/returns-types';

interface HubOrderCardProps {
  order: HubOrder;
  invoices: HubInvoice[];
  canStartAnyReturn: boolean;
  personalDetailsMasked: boolean;
  onViewDetails: () => void;
  onStartReturn: () => void;
  onCancel: () => void;
  onDownloadInvoice: (invoice: HubInvoice) => void;
  /** Asks the customer to verify so the invoice links get unlocked. */
  onUnlockInvoices: () => void;
  /** Emails the order's tax documents to the contact on file. */
  onInvoiceEmail: () => void;
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const HubOrderCard: React.FC<HubOrderCardProps> = ({
  order,
  invoices,
  canStartAnyReturn,
  personalDetailsMasked,
  onViewDetails,
  onStartReturn,
  onCancel,
  onDownloadInvoice,
  onUnlockInvoices,
  onInvoiceEmail,
}) => {
  const downloadableInvoices = invoices.filter((inv) => inv.url);
  const hasSaleInvoice = invoices.some((inv) => inv.kind === 'ORDER');
  const placedOn = formatDate(order.placedAt);
  const stateMessage = getOrderStateMessage(order);
  const paymentLabel =
    order.paymentState === 'PAY_ON_DELIVERY'
      ? 'Pay on delivery'
      : order.paymentState === 'CONFIRMING'
        ? 'Payment confirming'
        : order.paymentState === 'PAID'
          ? 'Payment confirmed'
          : order.paymentState === 'FAILED'
            ? 'Payment failed'
            : order.paymentState === 'REFUNDED'
              ? 'Payment refunded'
              : 'Payment pending';
  const addr = order.shippingAddress;

  return (
    <section className="rounded-2xl border border-border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            Order
          </p>
          <h1 className="text-lg font-semibold text-foreground">
            #{order.orderNumber ?? order.id.slice(0, 8).toUpperCase()}
          </h1>
          {placedOn && (
            <p className="mt-0.5 text-sm text-muted-foreground">
              Placed on {placedOn}
            </p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            {order.paymentMethod === 'COD' ? 'Cash on delivery' : 'Prepaid'} ·{' '}
            {paymentLabel}
          </p>
          {order.invoiceNumber && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              Invoice {order.invoiceNumber}
            </p>
          )}
        </div>
        <StatusBadge status={order.orderStatus} />
      </div>

      {stateMessage && (
        <div
          role="status"
          className="mt-4 rounded-lg bg-muted/60 p-3 text-sm leading-6 text-muted-foreground"
        >
          {stateMessage}
        </div>
      )}

      <div className="mt-5 border-t border-border pt-4">
        <OrderPriceBreakdown order={order} />
      </div>

      {/* Shipping address */}
      {(addr.line1 || addr.city) && (
        <div className="mt-4 flex gap-2 rounded-xl bg-muted/50 p-3 text-sm">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          <address className="not-italic text-muted-foreground">
            {addr.name && (
              <span className="font-medium text-foreground">{addr.name}</span>
            )}
            {addr.name && <br />}
            {[addr.line1, addr.line2].filter(Boolean).join(', ')}
            {addr.line1 && <br />}
            {[addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
            {addr.phone && (
              <>
                <br />
                {addr.phone}
              </>
            )}
          </address>
        </div>
      )}

      {/* CTAs */}
      <div className="mt-5 flex flex-wrap gap-2">
        {canStartAnyReturn && (
          <button
            type="button"
            onClick={onStartReturn}
            className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground btn-press"
          >
            Return or exchange
          </button>
        )}
        {order.canCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
          >
            <XCircle className="h-4 w-4" />
            Cancel order
          </button>
        )}
        {downloadableInvoices.map((inv) => (
          <button
            key={`${inv.kind}-${inv.label}`}
            type="button"
            onClick={() => onDownloadInvoice(inv)}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary"
          >
            <FileText className="h-4 w-4" />
            {inv.label}
          </button>
        ))}
        {hasSaleInvoice && downloadableInvoices.length === 0 && (
          <button
            type="button"
            onClick={onUnlockInvoices}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary"
          >
            <FileText className="h-4 w-4" />
            Download invoice
          </button>
        )}
        {hasSaleInvoice && (
          <button
            type="button"
            onClick={onInvoiceEmail}
            className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary"
          >
            <Mail className="h-4 w-4" />
            Email invoice
          </button>
        )}
        <button
          type="button"
          onClick={onViewDetails}
          className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary"
          aria-label={
            personalDetailsMasked
              ? 'Verify identity and view full order details'
              : 'View order details'
          }
        >
          {personalDetailsMasked ? (
            <LockKeyhole className="h-4 w-4" />
          ) : (
            <PanelRightOpen className="h-4 w-4" />
          )}
          View details
        </button>
      </div>
    </section>
  );
};

export default HubOrderCard;
