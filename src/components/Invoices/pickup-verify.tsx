'use client';

import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import {
  confirmInvoicePickup,
  verifyInvoicePickup,
} from '../../features/admin-dashboard/api';
import { currencyFormatter, formatDate } from '../../lib/helper';
import { Barcode } from '../barcode';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

// Look up a purchase by code or scan, check it, then record the hand-over.
export function PickupVerify({ token, initialCode }: { token?: string; initialCode?: string }) {
  const queryClient = useQueryClient();
  const [input, setInput] = useState('');
  const [code, setCode] = useState(initialCode ?? '');
  const queryKey = ['pickupLookup', code];

  const lookup = useQuery({
    queryKey,
    queryFn: () => verifyInvoicePickup(code, token),
    enabled: Boolean(token && code),
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });

  const confirm = useMutation({
    mutationFn: () => confirmInvoicePickup(code, token),
    onSuccess: (result) => {
      queryClient.setQueryData(queryKey, result);
      queryClient.invalidateQueries({ queryKey: ['adminInvoices'] });
      toast.success('Marked as picked up');
    },
    onError: (error: Error) => {
      toast.error(error.message);
      lookup.refetch();
    },
  });

  // A handheld scanner types the code and presses Enter, which submits the form.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = input.trim();
    if (!next) return;
    setInput('');
    if (next === code) lookup.refetch();
    else setCode(next);
  };

  const result = lookup.data;

  return (
    <div className="mb-6 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-[#FF5A1F]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Verify Item Pickup</h3>
            <p className="text-xs text-slate-500">
              Scan the customer&apos;s QR code or type the pickup code. Auction and Buy Now.
            </p>
          </div>
        </div>
        <form onSubmit={submit} className="flex w-full items-center gap-2 sm:w-auto">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Pickup code or scan"
            className="max-w-xs font-mono text-sm"
          />
          <Button
            type="submit"
            disabled={!input.trim() || lookup.isFetching}
            className="bg-[#FF5A1F] hover:bg-[#e04e18] text-white shrink-0"
          >
            {lookup.isFetching ? 'Checking...' : 'Check'}
          </Button>
        </form>
      </div>

      {lookup.isError && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">
          {(lookup.error as Error).message}
        </p>
      )}

      {result && !lookup.isError && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
          <p
            className={`rounded-lg p-3 font-semibold ${
              result.canHandOver ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
            }`}
          >
            {result.canHandOver ? 'Paid. Ready to hand over.' : result.reason}
            {result.pickedUpAt ? ` (${formatDate(result.pickedUpAt)})` : ''}
          </p>

          <p className="text-slate-600">
            <span className="font-semibold text-slate-900">
              {result.type === 'auction' ? 'Invoice' : 'Order'} {result.reference}
            </span>{' '}
            &middot; {result.pickupCode} &middot; {result.customer.name || 'Unknown customer'}
            {result.customer.phone ? ` · ${result.customer.phone}` : ''}
            {result.customer.email ? ` · ${result.customer.email}` : ''}
          </p>

          <ul className="space-y-2">
            {result.items.map((item, index) => (
              <li
                key={item.inventoryId ?? index}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-100 p-3"
              >
                <span className="font-medium text-slate-900">
                  {item.quantity} x {item.title || 'Deleted item'}
                </span>
                <Barcode value={item.inventoryId} />
              </li>
            ))}
          </ul>

          {result.lateFeeDue > 0 && (
            <p className="rounded-lg bg-amber-50 p-3 font-medium text-amber-800">
              Late pickup fee of {currencyFormatter.format(result.lateFeeDue)} is still to be
              collected. Record it under Pickup Request.
            </p>
          )}

          {result.canHandOver && (
            <Button
              onClick={() => confirm.mutate()}
              disabled={confirm.isPending}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {confirm.isPending ? 'Saving...' : 'Mark as Picked Up'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
