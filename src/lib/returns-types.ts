/**
 * Returns / Exchange / Replacement API contract types.
 *
 * The backend is the single source of truth: every money field arrives as a
 * decimal STRING (e.g. "1499.00"). Never parseFloat for display. Render
 * server numbers verbatim via the Currency component.
 *
 * NOTE: all `*Inr` fields are decimal strings, all timestamps are ISO 8601 strings.
 */

/* ------------------------------------------------------------------ */
/* Shared enums / unions                                               */
/* ------------------------------------------------------------------ */

export type Resolution = 'REFUND' | 'EXCHANGE' | 'REPLACEMENT';

export type Capability = 'INVOICE' | 'RETURN';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'RETURN_IN_TRANSIT'
  | 'RETURNED'
  | 'CANCELLED'
  | 'CANCELLATION_PENDING'
  | 'REFUNDED'
  | (string & {}); // tolerate unknown future statuses

export type ReturnStatus =
  | 'PENDING_PAYMENT'
  | 'REQUESTED'
  | 'AWAITING_CUSTOMER_EVIDENCE'
  | 'APPROVED'
  | 'REJECTED'
  | 'PICKUP_SCHEDULED'
  | 'PICKED_UP'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'REFUND_INITIATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | (string & {});

export type TimelineKind =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'PICKUP_SCHEDULED'
  | 'PICKED_UP'
  | 'RECEIVED'
  | 'INSPECTED'
  | 'REFUND_INITIATED'
  | 'COMPLETED'
  | 'CANCELLED'
  | (string & {});

export type VariantFilterHint =
  | 'LARGER_SIZES'
  | 'SMALLER_SIZES'
  | 'SAME_VARIANT_DIFFERENT_UNIT'
  | 'ANY_DIFFERENT_VARIANT'
  | 'NO_VARIANT_PREFERENCE'
  | null;

export type ReturnReasonProtectionCategory =
  | 'COMMERCIAL'
  | 'DEFECTIVE_OR_DAMAGED'
  | 'SPURIOUS_OR_COUNTERFEIT'
  | 'NOT_AS_ADVERTISED_OR_AGREED'
  | 'LATE_DELIVERY';

export type ReturnReasonOrigin = 'PLATFORM_STANDARD' | 'CUSTOM';

export type AppliedFilter =
  | 'LARGER_SIZES'
  | 'SMALLER_SIZES'
  | 'SAME_VARIANT_DIFFERENT_UNIT'
  | 'ANY_DIFFERENT_VARIANT'
  | 'NO_VARIANT_PREFERENCE'
  | 'DEGRADED_TO_ANY'
  | 'ALL_SIZES'
  | 'REPLACEMENT'
  | 'NON_VARIANT_PRODUCT'
  | (string & {});

export type RefundTargetType = 'ORIGINAL' | 'UPI' | 'BANK';

export type CodRefundMethod = 'MANUAL_UPI' | 'MANUAL_BANK' | 'CHOICE';

export type PaymentStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUNDED';

export type OrderPaymentState =
  | 'PENDING'
  | 'CONFIRMING'
  | 'PAID'
  | 'PAY_ON_DELIVERY'
  | 'FAILED'
  | 'REFUNDED';

export type ShipmentStatus =
  | 'PENDING'
  | 'BOOKED'
  | 'MANIFESTED'
  | 'PICKUP_QUEUED'
  | 'PICKUP_SCHEDULED'
  | 'PICKUP_FAILED'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'DELIVERY_FAILED'
  | 'RTO_INITIATED'
  | 'RTO_IN_TRANSIT'
  | 'RTO_DELIVERED'
  | 'CANCELLATION_PENDING'
  | 'CANCELLED'
  | 'LOST'
  | (string & {});

/** Standard error envelope returned on any non-2xx. */
export interface ApiError {
  ok: false;
  error: string;
  attemptsLeft?: number;
  details?: unknown;
}

/* ------------------------------------------------------------------ */
/* GET /order/{orderId}/tracking-hub                                  */
/* ------------------------------------------------------------------ */

export interface HubAddress {
  name: string | null;
  phone: string | null;
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
}

export interface HubOrder {
  id: string;
  orderNumber: string | null; // null means render a short order id
  orderStatus: OrderStatus;
  paymentMethod: 'PREPAID' | 'COD' | null;
  placedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  subtotalInr: string;
  shippingInr: string;
  codChargeInr: string;
  taxInr: string;
  discountInr: string;
  couponInr: string | null;
  paidInr: string;
  isPaid: boolean;
  paymentStatus: PaymentStatus | null;
  paymentState: OrderPaymentState;
  paidAt: string | null;
  cancelledAt: string | null;
  cancellationRequestedAt: string | null;
  canCancel: boolean;
  cancelBlockedReason:
    | 'SHIPMENT_IN_TRANSIT'
    | 'ALREADY_DELIVERED'
    | 'ALREADY_CANCELLED'
    | 'BOOKING_IN_PROGRESS'
    | 'ILLEGAL_STATE'
    | null;
  cancellationDelayed: boolean;
  cancellationRefund: {
    status:
      | 'NOT_APPLICABLE'
      | 'PROCESSING'
      | 'COMPLETED'
      | 'RETRYING'
      | 'MANUAL_NEEDED';
    amountInr: string;
  } | null;
  shippingAddress: HubAddress;
  invoiceNumber: string | null;
}

export interface WindowInfo {
  endsAt: string;
  daysLeft: number;
}

export interface HubItemWindows {
  return: WindowInfo | null;
  exchange: WindowInfo | null;
  replacement: WindowInfo | null;
}

export interface HubItem {
  orderItemId: string;
  productId: string | null;
  snapshot: {
    productName: string;
    variantLabel: string | null;
    imageUrl: string | null;
    unitPriceInr: string;
  };
  qtyOrdered: number;
  qtyAvailable: number; // not-yet-returned
  canStartReturn: boolean; // drives "Start a return" CTA
  protectedProblemReportAllowed: boolean;
  windowsRemaining: HubItemWindows;
  blockedReasons: string[];
}

export interface HubShipment {
  courierName: string | null;
  awb: string | null;
  trackingUrl: string | null;
  status: ShipmentStatus;
  items: Array<{
    productId: string | null;
    productName: string;
    variantLabel: string | null;
    quantity: number;
  }>;
}

export type HubOrderTimelineKey =
  | 'ORDER_PLACED'
  | 'PAYMENT_CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'PAYMENT_FAILED'
  | 'DELIVERY_FAILED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface HubOrderTimelineEntry {
  key: HubOrderTimelineKey;
  label: string;
  timestamp: string | null;
  state: 'done' | 'current' | 'upcoming' | 'failed';
}

export interface PickupBundle {
  bundleNumber: string;
  courier: string | null;
  awb: string | null;
  scheduledFor: string | null;
  pickedUpAt: string | null;
  expectedDelivery: string | null; // may be null
}

export interface TimelineEntry {
  kind: TimelineKind;
  at: string;
}

export interface PendingPayment {
  amountInr: string;
  ageMinutes: number;
}

export interface HubReturn {
  returnNumber: string;
  status: ReturnStatus;
  resolution: Resolution;
  orderItemId: string;
  productSnapshot: {
    name: string;
    variantLabel: string | null;
    imageUrl: string | null;
  };
  quantity: number;
  submittedAt: string;
  expectedRefundInr: string | null; // GROSS estimate → label "Estimated"
  expectedRefundTargetMasked: string | null;
  pickupBundle: PickupBundle | null;
  timeline: TimelineEntry[];
  canCancel: boolean; // render Cancel-return off THIS
  pendingPayment: PendingPayment | null;
}

export interface HubInvoice {
  kind: 'ORDER' | 'RETURN';
  returnNumber?: string;
  url: string | null; // set only when the session holds INVOICE capability
  label: string;
}

export interface HubMeta {
  cookieCapabilities: Capability[]; // empty when no/invalid cookie
  supportEmail: string | null;
  grievanceOfficer: {
    name: string | null;
    email: string | null;
    phone: string | null;
  } | null; // null means hide footer
  codRefundMethod: CodRefundMethod;
  personalDetailsMasked: boolean;
}

export interface TrackingHubResponse {
  ok: true;
  order: HubOrder;
  items: HubItem[];
  shipments: HubShipment[];
  timeline: HubOrderTimelineEntry[];
  returns: HubReturn[];
  chain: { ancestors: unknown[]; descendants: unknown[] };
  invoices: HubInvoice[];
  meta: HubMeta;
}

/* ------------------------------------------------------------------ */
/* Auth / session                                                     */
/* ------------------------------------------------------------------ */

export interface AdoptLinkTokenResponse {
  ok: true;
  capabilities: Capability[];
  expiresAt: string;
}

export interface RequestOtpResponse {
  ok: true;
  cooldownSec: number;
}

export interface VerifyOtpResponse {
  ok: true;
  token: string;
  expiresAt: string;
  capabilities: Capability[];
}

export interface LogoutResponse {
  ok: true;
}

/* ------------------------------------------------------------------ */
/* GET /returns/eligibility                                           */
/* ------------------------------------------------------------------ */

export interface ActionAllowance {
  allowed: boolean;
  windowEndsAt?: string; // present on allowed=true AND on WINDOW_CLOSED block
  reason?: string;
  maxChainDepth?: number;
}

export interface EligibilityItem {
  orderItemId: string;
  snapshot: {
    productName: string;
    variantLabel: string | null;
    imageUrl: string | null;
    unitPrice: string;
    currency: 'INR';
  };
  qtyOrdered: number;
  qtyAlreadyActioned: number;
  qtyAvailable: number;
  actionsAllowed: {
    REFUND: ActionAllowance;
    EXCHANGE: ActionAllowance;
    REPLACEMENT: ActionAllowance;
  };
  reasonsAllowed: string[];
  requiresPhotoForReasons: string[];
  /**
   * Store × product photo requirement for this item, resolved per remedy and
   * independent of the chosen reason. Submission enforces exactly this.
   */
  photoRequiredByResolution: Record<Resolution, boolean>;
  /** Store × product free-text requirement, independent of the chosen reason. */
  freeTextRequired: boolean;
  protectedReasonsAllowed: string[];
  protectedProblemReportAllowed: boolean;
  nonReturnable: boolean;
  nonReturnableReason: string | null;
}

export interface ReverseShippingPolicy {
  mode: string;
  flatAmountInr: string | null;
  inheritPct: number | null;
  payerOnReturn: 'STORE' | 'CUSTOMER' | 'CONDITIONAL';
  payerOnExchange: 'STORE' | 'CUSTOMER' | 'CONDITIONAL';
  payerOnReplacement: 'STORE' | 'CUSTOMER' | 'CONDITIONAL';
}

export interface WaiverPolicy {
  thresholdInr: string;
  maxSubmissionsPerOrder: number;
  maxAmountPerOrderInr: string;
  remainingSubmissions: number;
  remainingAmountInr: string;
}

export interface EligibilityPolicy {
  maxBasketSlicesPerSubmission: number;
  maxCustomerImagesPerUnit: number;
  requirePhotoForReturn: boolean;
  requirePhotoForRefund: boolean;
  requirePhotoForExchange: boolean;
  requirePhotoForReplacement: boolean;
  reverseShipping: ReverseShippingPolicy;
  waiver: WaiverPolicy;
  refundShaping: {
    restockingFeeEnabled: boolean;
    defaultRestockingFeePercent: string;
    codRefundMethod: CodRefundMethod;
    codRefundSlaHours: number;
  };
  allowResolutionConversionAfterSubmit: boolean;
  returnsPolicyText: string | null;
  returnsPolicyUrl: string | null;
}

export interface EligibilityChainEntry {
  returnNumber: string;
  status: ReturnStatus;
  orderItemId: string;
  resolution: Resolution;
  submittedAt: string;
}

export interface EligibilityResponse {
  ok: true;
  /** `status` is 'OK' or the global block code. */
  order: { id: string; deliveredAt: string | null; status: string };
  globalBlock?: string | null;
  items: EligibilityItem[];
  store: { name: string; logoUrl: string | null; exchangeFlowMode: string };
  policy: EligibilityPolicy;
  chain: EligibilityChainEntry[];
  refundContext: {
    shippingCostInr: string;
    codChargeInr: string;
    forwardShippingAlreadyRefunded: boolean;
    codChargeAlreadyRefunded: boolean;
  };
}

/* ------------------------------------------------------------------ */
/* GET /returns/reasons                                               */
/* ------------------------------------------------------------------ */

export interface DetailedReason {
  id: string;
  code: string;
  label: string;
  variantFilterHint: VariantFilterHint;
}

export interface ReasonConfig {
  reasonConfigId: string;
  code: string;
  label: string;
  sortOrder: number;
  defaultResolution: Resolution | null;
  appliesToResolutions: Resolution[];
  availableResolutions: Resolution[]; // already limited by item eligibility
  origin: ReturnReasonOrigin;
  protectionCategory: ReturnReasonProtectionCategory;
  isProtected: boolean;
  allowFallbackToRefund: boolean;
  /** True when at least one pickable remedy needs a photo. */
  requiresPhoto: boolean;
  /** Effective (store × product × reason) photo requirement per remedy. */
  requiresPhotoByResolution: Record<Resolution, boolean>;
  /** The reason's own photo flag, without store/product policy folded in. */
  reasonRequiresPhoto: boolean;
  requiresSubReason: boolean;
  requiresFreeText: boolean;
  customerEducationHint: string | null;
  policyEffects: {
    shippingPayerOnReturn: 'STORE' | 'CUSTOMER' | 'CONDITIONAL';
    restockingFeePercent: number;
    refundForwardShipping: boolean;
  };
  detailedReasons: DetailedReason[];
}

export interface ReasonLane {
  blockCode: string | null;
  reasons: ReasonConfig[];
}

export interface ReasonsResponse {
  ok: true;
  orderItemId: string;
  productId: string | null;
  nonReturnable: boolean;
  nonReturnableReason: string | null;
  reasons: ReasonConfig[];
  lanes: {
    commercial: ReasonLane;
    protected: ReasonLane;
  };
  globalBlock?: string;
}

/* ------------------------------------------------------------------ */
/* GET /returns/exchange-options                                      */
/* ------------------------------------------------------------------ */

export interface ExchangeVariant {
  variantId: string;
  label: string;
  priceInr: string;
  stock: number;
  inStock: boolean;
  priceDiffInr: string; // signed
  imageUrl: string | null;
}

export interface ExchangeOptionsResponse {
  ok?: true;
  orderItemId: string;
  productId: string;
  originalVariant: {
    variantId: string | null;
    label: string;
    priceInr: string;
  };
  intent: 'EXCHANGE' | 'REPLACEMENT';
  appliedFilter: AppliedFilter;
  variants: ExchangeVariant[];
  suggestedFallbackResolution: 'REFUND' | null;
  fallbackEducationHint: string | null;
}

/* ------------------------------------------------------------------ */
/* POST /returns submit                                               */
/* ------------------------------------------------------------------ */

export interface SubmitSlice {
  orderItemId: string;
  quantity: number; // limited by available quantity
  resolution: Resolution;
  reasonConfigId: string;
  reasonDetailedId?: string | null;
  reasonText?: string | null; // ≤2000
  /** clientKeys of this slice's photos inside the submit's upload session. */
  photoKeys?: string[];
  exchangeChoice?: {
    newProductId: string;
    newVariantId: string;
    quotedDiffInr?: number;
  };
}

export type RefundTargetInput =
  | { type: 'ORIGINAL' }
  | { type: 'UPI'; upiId: string; holderName?: string }
  | { type: 'BANK'; bankAccount: string; ifsc: string; holderName: string };

export interface SubmitBody {
  slices: SubmitSlice[];
  /** RETURN_EVIDENCE upload session; its files must equal all slices' photoKeys. */
  uploadSessionId?: string | null;
  refundTarget?: RefundTargetInput;
  customerNotes?: string | null;
}

/* submitted[] line cards ------------------------------------------ */

export type SettlementKind = 'PAY' | 'REFUND' | 'EVEN' | 'REPLACEMENT';

export interface SubmittedSlice {
  returnNumber: string;
  returnRequestId: string;
  sliceIndex: number;
  orderItemId: string;
  resolution: Resolution;
  status: ReturnStatus;
  // display
  quantity: number;
  productName: string;
  variantLabel: string | null;
  imageUrl: string | null;
  unitPriceInr: string;
  lineValueInr: string;
  // exchange target (EXCHANGE only)
  newProductId: string | null;
  newVariantId: string | null;
  newUnitPriceInr: string | null;
  // money classification — drives card layout
  kind: SettlementKind;
  reverseShippingFeeShareInr: string;
  waivedShareInr: string;
  netReverseShippingFeeInr: string; // show row ONLY if > 0
  estimatedRefundInr: string | null;
  priceDifferenceInr?: string; // signed
  // soft fallback when the target is unavailable at submit
  softFallbackApplied?: boolean;
  originalResolution?: Resolution;
}

/* settlement totals ------------------------------------------------ */

export type SettlementOutcome = 'PAYMENT_DUE' | 'REFUND_DUE' | 'EVEN';

export interface Settlement {
  outcome: SettlementOutcome;
  currency: 'INR';
  payableInr: string;
  waivedInr: string;
  reverseShippingTotalInr: string;
  reverseShippingFeeChargedInr: string;
  reverseShippingFeeFromRefundInr: string;
  diffPayableInr: string;
  /** Gross estimated refund, before reverse-shipping recovery. */
  refundDueInr: string;
  /** Net estimated refund, after reverse-shipping recovery, floored at zero. */
  estimatedRefundTotalInr: string;
  razorpayOrderId: string | null;
  keyId: string | null; // prefer over env
  prefill: { name: string; email: string; contact: string };
  refundTargetType: RefundTargetType | null;
  refundTargetMasked: string | null;
  waiverApplied: boolean;
}

export interface SubmitResponse {
  ok: true;
  submitted: SubmittedSlice[];
  settlement: Settlement;
}

/* ------------------------------------------------------------------ */
/* Cancel, refund target, retry payment                               */
/* ------------------------------------------------------------------ */

export interface SavedRefundTarget {
  type: RefundTargetType;
  masked: string;
  setAtIso: string | null;
  isStale: boolean;
  staleReason?: string | null;
}

export interface RefundTargetResponse {
  ok: true;
  savedRefundTarget: SavedRefundTarget | null;
  refundTargetPolicy: {
    codRefundMethod: CodRefundMethod;
    allowedTypes: RefundTargetType[];
    /** True for prepaid orders: the payout reverses onto the original instrument. */
    refundsToOriginal: boolean;
  };
}

export interface CancelRefundPreview {
  kind: 'PAYMENT_REFUND' | 'PRICE_DIFF_REFUND';
  amountInr: string;
  /** Short customer-facing label ("Original payment method"). */
  sourceLabel: string;
  method: string;
  allowedChoices: string[];
  requiresCustomerInput: boolean;
  expectedEta: string;
}

export interface CancelPreviewResponse {
  ok: true;
  canCancel: boolean;
  blockedReason?: string | null;
  cancelMode?: 'INSTANT' | 'PENDING_CONFIRMATION' | null;
  refundsRequired: CancelRefundPreview[];
}

export interface CancelByCustomerResponse {
  ok: true;
  orderId: string;
  status: 'CANCELLED' | 'CANCELLATION_PENDING';
  refundStatus: 'NOT_APPLICABLE' | 'INITIATED' | 'FAILED';
  newStatus: 'CANCELLED' | 'CANCELLATION_PENDING';
  confirmationEta?: string;
  refundLeg: { id: string; amountInr: string; expectedEta: string } | null;
}

export interface ReturnByNumberResponse {
  ok: true;
  return: {
    id: string;
    returnNumber: string;
    orderItemId: string;
    maxImagesPerUnit: number;
    status: ReturnStatus;
    resolution: Resolution;
    quantity: number;
    reason: {
      code: string;
      label: string;
      detailedCode: string | null;
      detailedLabel: string | null;
      freeText: string | null;
    };
    customerImages: string[];
    customerNotes: string | null;
    evidenceRequest: {
      message: string;
      requestedAt: string | null;
      responseText: string | null;
      responseImages: string[];
      providedAt: string | null;
    } | null;
    timestamps: Record<string, string | null>;
    rejectedReason: string | null;
    rejection: {
      category: string;
      explanation: string | null;
      evidenceImages: string[];
    } | null;
    events: TimelineEntry[];
  };
  meta: { cookieCapabilities: Capability[] };
}

export interface RrCancelPreviewResponse {
  ok: true;
  canCancel: boolean;
  blockedReason?: string | null;
  refundsRequired: Array<{
    kind: 'PRICE_DIFF_REFUND';
    amountInr: string;
    currency: 'INR';
    method: string;
    sourceFallback: { type: string; masked: string | null; label: string };
    expectedEta: string;
  }>;
}

export interface RrCancelResponse {
  ok: true;
  returnNumber: string;
  newStatus: ReturnStatus;
}

export interface ProvideReturnEvidenceResponse {
  ok: true;
  returnRequest: {
    id: string;
    status: ReturnStatus;
    evidenceProvidedAt: string | null;
  };
}

export interface PayExchangeDiffResponse {
  ok: true;
  razorpayOrderId: string;
  amountInr: string;
  keyId: string;
  prefill: { name: string; email: string; contact: string };
}

export interface PayExchangeDiffVerifyResponse {
  ok: true;
  status: string;
}

/* ------------------------------------------------------------------ */
/* GET /products/{productId}/variants                                 */
/* ------------------------------------------------------------------ */

export interface ProductVariantsResponse {
  ok: true;
  productId: string;
  variants: Array<{
    variantId: string;
    label: string;
    priceInr: string;
    stock: number;
    inStock: boolean;
    imageUrl: string | null;
    weightKg: string;
    dims: { lCm: number | null; bCm: number | null; hCm: number | null };
  }>;
}

/* ------------------------------------------------------------------ */
/* Tax documents email resend                                       */
/* ------------------------------------------------------------------ */

/**
 * POST /api/{storeId}/storefront/orders/{orderId}/documents/resend
 * Auth: order-session cookie with INVOICE capability. Body: `{}`.
 */
export interface InvoiceEmailResendResponse {
  ok: true;
}

/* ------------------------------------------------------------------ */
/* B2B buyer block                                                    */
/* ------------------------------------------------------------------ */

/**
 * Optional `buyer` block included in the checkout POST body when the
 * customer claims a GST invoice.  Validated client-side (format + Mod-36)
 * and again server-side.
 */
export interface BuyerBlock {
  gstin: string; // 15-char, uppercase
  legalName: string; // required when gstin present
  billingAddress: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
    country?: string; // defaults to 'IN'
  };
  pan?: string; // optional; 10-char PAN
}
