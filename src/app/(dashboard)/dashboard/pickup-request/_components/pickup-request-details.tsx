'use client';

import Image from 'next/image';
import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Clock3,
  Copy,
  Gavel,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge, currencyFormatter, formatDate, formatTime, fullName } from '@/lib/helper';
import {
  getScheduleProduct,
  type PickupSchedule,
  type PickupScheduleStatus,
} from './pickup-requests';
import { PickupStatusActionBar, pickupStatusLabel } from './PickupStatusActionBar';

export function parseDateSafe(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, y, m, d] = match;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

// Days past the scheduled pickup date for a request that is still open. The only fee is the
// one-time hold fee stored on the request; nothing is added per day.
export function getPickupOverdueDays(schedule: PickupSchedule) {
  if (['completed', 'cancelled', 'rejected'].includes(schedule.status)) return 0;
  const pickupDate = parseDateSafe(schedule.pickupDate);
  if (!pickupDate) return 0;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today.getTime() - pickupDate.getTime()) / 86_400_000));
}

type PickupRequestDetailsProps = {
  schedule: PickupSchedule;
  selectedStatus: PickupScheduleStatus;
  isUpdating: boolean;
  onStatusChange: (status: PickupScheduleStatus) => void;
  onUpdateStatus: () => void;
  onDecide: (status: PickupScheduleStatus) => void;
  onReschedule: (pickupDate: string, pickupTime: string) => void;
  holdDeadline?: string;
  isFeeUpdating?: boolean;
  onFeeStatusChange?: (feeStatus: 'due' | 'collected' | 'waived') => void;
};

export function PickupRequestDetails({
  schedule,
  selectedStatus,
  isUpdating,
  onStatusChange,
  onUpdateStatus,
  onDecide,
  onReschedule,
  holdDeadline,
  isFeeUpdating = false,
  onFeeStatusChange,
}: PickupRequestDetailsProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  const order = schedule.orderId;
  const product = getScheduleProduct(schedule);
  const auctionProduct = schedule.auctionProductId;
  const productImage = getProductImage(product);
  const requestId = schedule._id ? `REQ-${schedule._id.slice(-6).toUpperCase()}` : 'REQUEST';

  const overdueDays = getPickupOverdueDays(schedule);

  const handleCopy = (text: string, key: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const statusBanner = getStatusBanner(schedule.status);

  return (
    <div className="mx-auto flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-white text-slate-950">
      {/* Top Meta Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold text-slate-500">Reference:</span>
          <button
            type="button"
            onClick={() => handleCopy(requestId, 'reqId', 'Request ID')}
            className="group flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono font-bold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50"
            title="Click to copy Request ID"
          >
            <span>{requestId}</span>
            {copiedKey === 'reqId' ? (
              <Check className="h-3 w-3 text-emerald-600" />
            ) : (
              <Copy className="h-3 w-3 text-slate-400 group-hover:text-slate-600" />
            )}
          </button>
          <span className="hidden text-slate-300 sm:inline">•</span>
          <span className="hidden text-slate-500 sm:inline">
            Requested on{' '}
            <strong className="font-medium text-slate-700">
              {formatDate(schedule.createdAt, true)}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {overdueDays > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
              {overdueDays}d Overdue
            </span>
          )}
          <span className="text-slate-500">Status:</span>
          <Badge value={schedule.status} label={pickupStatusLabel(schedule.status)} />
        </div>
      </div>

      {/* Main Scrollable Content (2 Columns Layout) */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT COLUMN (5 Cols): Product & Winning Bid */}
          <div className="space-y-4 lg:col-span-5">
            {/* Product Card */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {productImage ? (
                  <Image
                    src={productImage}
                    alt={product?.title || 'Product image'}
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                    <Package className="h-12 w-12" />
                  </div>
                )}

                {/* Overlays */}
                <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
                  {product?.condition && (
                    <span className="rounded-full bg-slate-900/80 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-xs">
                      {formatCondition(product.condition)}
                    </span>
                  )}
                  {product?.category && (
                    <span className="rounded-full border border-slate-200/60 bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-xs backdrop-blur-xs">
                      {product.category}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                <h3 className="line-clamp-2 text-base font-bold leading-snug text-slate-900">
                  {product?.title || 'Product'}
                </h3>

                <div className="flex items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-500">Inventory ID:</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(product?.inventoryId || '', 'sku', 'Inventory ID')}
                    className="group inline-flex items-center gap-1 font-mono text-xs font-bold text-slate-800 transition hover:text-[#FF5A1F]"
                  >
                    <span>{product?.inventoryId || '-'}</span>
                    {product?.inventoryId && (
                      copiedKey === 'sku' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 text-slate-400 group-hover:text-slate-600" />
                      )
                    )}
                  </button>
                </div>
              </div>
            </div>

            {order && (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 text-xs shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold uppercase tracking-wider text-emerald-800">
                    Buy Now {order.orderNumber}
                  </span>
                  <Badge value={order.status || 'paid'} />
                </div>
                <p className="mt-2 text-2xl font-extrabold tracking-tight text-emerald-700">
                  {currencyFormatter.format(order.totalAmount ?? 0)}
                </p>
                <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                  {order.items?.map((item, index) => (
                    <li
                      key={item.product?._id ?? index}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="min-w-0 truncate font-semibold text-slate-800">
                        {item.quantity ?? 1} x {item.product?.title || 'Item'}
                      </span>
                      <span className="shrink-0 font-mono text-slate-500">
                        {item.product?.inventoryId || '-'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Winning Bid & Auction Card */}
            {!order && <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50/60 p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                  <Gavel className="h-3.5 w-3.5 text-emerald-600" />
                  Winning Bid (Sold Price)
                </span>
                <Badge value={auctionProduct?.paymentStatus || 'paid'} />
              </div>

              <p className="mt-2 text-2xl font-extrabold tracking-tight text-emerald-700">
                {currencyFormatter.format(
                  auctionProduct?.soldPrice ?? auctionProduct?.highestBid?.amount ?? 0,
                )}
              </p>

              <div className="mt-3.5 divide-y divide-slate-100 border-t border-slate-100 text-xs">
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">Auction Title:</span>
                  <span className="max-w-[200px] truncate font-semibold text-slate-800">
                    {schedule.auctionId?.title || schedule.auctionId?.auctionId || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">Starting Bid:</span>
                  <span className="font-semibold text-slate-800">
                    {currencyFormatter.format(auctionProduct?.startingBid ?? 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-slate-500">Fulfillment Status:</span>
                  <Badge value={auctionProduct?.pickupStatus ?? schedule.status} />
                </div>
              </div>
            </div>}
          </div>

          {/* RIGHT COLUMN (7 Cols): Scheduled Pickup Logistics & Late Holding Fee & Customer Info */}
          <div className="space-y-4 lg:col-span-7">
            {/* Scheduled Pickup Card (Hero Logistics Card) */}
            <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-orange-50/30 via-white to-amber-50/20 p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100/90 text-[#FF5A1F] shadow-2xs">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Scheduled Pickup Window</h4>
                    <p className="text-[11px] text-slate-500">
                      Customer appointment for item collection
                    </p>
                  </div>
                </div>

                <Badge value={schedule.status} label={pickupStatusLabel(schedule.status)} />
              </div>

              {/* Date & Time Highlight Boxes */}
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <CalendarDays className="h-3.5 w-3.5 text-[#FF5A1F]" />
                    <span>Pickup Date</span>
                  </div>
                  <p className="mt-1.5 text-base font-bold text-slate-900">
                    {formatDate(schedule.pickupDate)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-2xs">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <Clock3 className="h-3.5 w-3.5 text-[#FF5A1F]" />
                    <span>Time Window</span>
                  </div>
                  <p className="mt-1.5 font-mono text-base font-bold text-slate-900">
                    {formatTime(schedule.pickupTime)}
                  </p>
                </div>
              </div>

              {/* Alternative date hold fee */}
              {schedule.isAlternativeDate && (
                <div className="mt-3.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <p className="font-bold">
                    Alternative pickup date - after the original pickup window
                  </p>
                  {schedule.feeAmount && schedule.feeAmount > 0 ? (
                    <>
                      <p className="mt-1">
                        Warehouse hold fee:{' '}
                        <strong>{currencyFormatter.format(schedule.feeAmount)}</strong> (
                        {schedule.feePercent}% of the winning bid) -{' '}
                        <strong>
                          {schedule.feeStatus === 'proposed'
                            ? 'becomes due when you approve this date'
                            : schedule.feeStatus === 'due'
                              ? 'due - collect at pickup'
                              : schedule.feeStatus}
                        </strong>
                      </p>
                      <p className="mt-1 text-[11px] text-amber-800">
                        The fee applies once per order. Further reschedules carry the same fee.
                      </p>
                      {onFeeStatusChange && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            disabled={
                              isFeeUpdating ||
                              schedule.feeStatus === 'collected' ||
                              schedule.feeStatus === 'proposed'
                            }
                            onClick={() => onFeeStatusChange('collected')}
                            className="h-8 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            Mark collected at pickup
                          </Button>
                          <Button
                            type="button"
                            disabled={isFeeUpdating || schedule.feeStatus === 'waived'}
                            onClick={() => onFeeStatusChange('waived')}
                            className="h-8 rounded-lg bg-slate-700 px-3 text-[11px] font-bold text-white hover:bg-slate-800"
                          >
                            Waive fee
                          </Button>
                          {(schedule.feeStatus === 'collected' || schedule.feeStatus === 'waived') && (
                            <Button
                              type="button"
                              disabled={isFeeUpdating}
                              onClick={() => onFeeStatusChange('due')}
                              className="h-8 rounded-lg border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                            >
                              Set back to due
                            </Button>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="mt-1">No fee applies to this request.</p>
                  )}
                </div>
              )}

              {/* Status Context Banner */}
              {statusBanner && (
                <div
                  className={`mt-3.5 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${statusBanner.bg}`}
                >
                  {statusBanner.icon}
                  <span className="font-medium">{statusBanner.text}</span>
                </div>
              )}

              {/* Warehouse Location Note */}
              <div className="mt-3.5 flex items-center gap-2 rounded-xl bg-slate-100/80 px-3.5 py-2.5 text-xs text-slate-700">
                <MapPin className="h-4 w-4 shrink-0 text-[#FF5A1F]" />
                <span className="truncate">
                  Location:{' '}
                  <strong className="text-slate-900">
                    JMomand Central Distribution Warehouse
                  </strong>{' '}
                  (Pickup Bay)
                </span>
              </div>
            </div>

            {holdDeadline && !['completed', 'cancelled'].includes(schedule.status) && (
              <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                {new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) > holdDeadline ? (
                  <strong className="text-rose-700">
                    {order ? 'Buy Now pickup period' : 'Hold period'} ended on{' '}
                    {formatDate(`${holdDeadline}T12:00:00`)}.{' '}
                    {order ? 'You can still reschedule it.' : 'This item can be relisted.'}
                  </strong>
                ) : (
                  <>Held for this customer until <strong>{formatDate(`${holdDeadline}T12:00:00`)}</strong>.</>
                )}
              </p>
            )}

            {schedule.status !== 'completed' && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 text-xs shadow-2xs">
                <h4 className="text-sm font-bold text-slate-900">Reschedule</h4>
                <p className="mt-1 text-slate-500">
                  Confirms the new date and time and emails the customer.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="date"
                    aria-label="New pickup date"
                    value={newDate}
                    onChange={(event) => setNewDate(event.target.value)}
                    className="h-10 rounded-lg border border-slate-200 px-3"
                  />
                  <input
                    type="time"
                    aria-label="New pickup time"
                    value={newTime}
                    onChange={(event) => setNewTime(event.target.value)}
                    className="h-10 rounded-lg border border-slate-200 px-3"
                  />
                  <Button
                    type="button"
                    disabled={!newDate || !newTime || isUpdating}
                    onClick={() => onReschedule(newDate, newTime)}
                    className="h-10 rounded-xl bg-slate-900 px-4 text-xs font-bold text-white"
                  >
                    Reschedule
                  </Button>
                </div>
              </div>
            )}

            {overdueDays > 0 && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 shadow-2xs">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>
                  <strong>
                    {overdueDays} {overdueDays === 1 ? 'day' : 'days'} past the scheduled pickup date.
                  </strong>{' '}
                  No daily fee is added. Only the one-time hold fee shown above applies, if any.
                </span>
              </div>
            )}

            {/* Customer Information Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                <User className="h-3.5 w-3.5 text-slate-600" />
                <span>{order ? 'Customer Details' : 'Winner Customer Details'}</span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <CustomerAvatar
                  name={fullName(schedule.userId)}
                  imageUrl={schedule.userId?.image?.url}
                />
                <div className="min-w-0">
                  <h4 className="truncate text-base font-bold text-slate-900">
                    {fullName(schedule.userId)}
                  </h4>
                  {schedule.userId?._id && (
                    <p className="truncate font-mono text-xs text-slate-400">
                      Customer ID: {schedule.userId._id}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-2">
                {/* Email */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <a
                      href={`mailto:${schedule.userId?.email || ''}`}
                      className="truncate font-medium text-slate-700 hover:text-[#FF5A1F] hover:underline"
                    >
                      {schedule.userId?.email || 'No email provided'}
                    </a>
                  </div>
                  {schedule.userId?.email && (
                    <button
                      type="button"
                      onClick={() => handleCopy(schedule.userId?.email || '', 'email', 'Email')}
                      className="ml-2 shrink-0 text-slate-400 transition hover:text-slate-600"
                      title="Copy Email"
                    >
                      {copiedKey === 'email' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>

                {/* Phone */}
                <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <a
                      href={`tel:${schedule.userId?.phone || ''}`}
                      className="truncate font-medium text-slate-700 hover:text-[#FF5A1F] hover:underline"
                    >
                      {schedule.userId?.phone || 'No phone provided'}
                    </a>
                  </div>
                  {schedule.userId?.phone && (
                    <button
                      type="button"
                      onClick={() => handleCopy(schedule.userId?.phone || '', 'phone', 'Phone')}
                      className="ml-2 shrink-0 text-slate-400 transition hover:text-slate-600"
                      title="Copy Phone"
                    >
                      {copiedKey === 'phone' ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Audit Metadata Card */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-500">
              <span>
                Request Placed:{' '}
                <strong className="font-semibold text-slate-700">
                  {formatDate(schedule.createdAt, true)}
                </strong>
              </span>
              <span>
                Last Updated:{' '}
                <strong className="font-semibold text-slate-700">
                  {formatDate(schedule.updatedAt, true)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="shrink-0">
        <PickupStatusActionBar
          currentStatus={schedule.status}
          selectedStatus={selectedStatus}
          isUpdating={isUpdating}
          onStatusChange={onStatusChange}
          onUpdateStatus={onUpdateStatus}
          onDecide={onDecide}
        />
      </div>
    </div>
  );
}

function CustomerAvatar({ name, imageUrl }: { name: string; imageUrl?: string }) {
  return (
    <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-sm font-bold text-white ring-2 ring-slate-100">
      {imageUrl ? (
        <Image src={imageUrl} alt={name} fill sizes="44px" className="object-cover" />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

function getProductImage(product?: NonNullable<PickupSchedule['auctionProductId']>['productId']) {
  if (!product) return undefined;
  const image = product.image;
  if (typeof image === 'string') return image;
  return product.images?.[0]?.url || image?.url || product.categoryImage?.url;
}

function getInitials(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CU'
  );
}

function formatCondition(condition?: string) {
  if (!condition) return null;
  return condition
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getStatusBanner(status: PickupScheduleStatus) {
  switch (status) {
    case 'requested':
      return {
        bg: 'bg-amber-50 border-amber-200/80 text-amber-900',
        icon: <Clock className="h-4 w-4 shrink-0 text-amber-600" />,
        text: 'Awaiting admin review. Verify slot availability before approving.',
      };
    case 'approved':
      return {
        bg: 'bg-emerald-50 border-emerald-200/80 text-emerald-900',
        icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />,
        text: 'Confirmed. Item is ready for customer warehouse pickup.',
      };
    case 'completed':
      return {
        bg: 'bg-blue-50 border-blue-200/80 text-blue-900',
        icon: <ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" />,
        text: 'Pickup completed. Item successfully verified and handed over.',
      };
    case 'rejected':
      return {
        bg: 'bg-rose-50 border-rose-200/80 text-rose-900',
        icon: <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />,
        text: 'Request rejected. Customer has been notified to pick an alternate slot.',
      };
    case 'cancelled':
      return {
        bg: 'bg-slate-50 border-slate-200/80 text-slate-700',
        icon: <XCircle className="h-4 w-4 shrink-0 text-slate-500" />,
        text: 'Request was cancelled.',
      };
    default:
      return null;
  }
}
