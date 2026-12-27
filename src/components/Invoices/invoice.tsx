'use client';

import { useSession } from 'next-auth/react';
import { useMemo, useState } from 'react';
import { Invoice } from '../../features/admin-dashboard/types';
import { useQuery } from '@tanstack/react-query';
import { getInvoices } from '../../features/admin-dashboard/api';
import {
  Badge,
  currencyFormatter,
  DetailDialog,
  formatDate,
  fullName,
  InvoiceDetail,
  PageShell,
  RecordsTable,
  SearchBox,
} from '../../lib/helper';
import { Button } from '../ui/button';
import { QrCode } from 'lucide-react';
import { PickupVerify } from './pickup-verify';

export function InvoicesAdminPage({ initialCode }: { initialCode?: string }) {
  const { data: session } = useSession();
  const token = session?.user?.accessToken;
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<Invoice | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['adminInvoices'],
    queryFn: () => getInvoices(token),
    enabled: Boolean(token),
    staleTime: 60_000,
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (invoicesQuery.data ?? []).filter((invoice: Invoice) => {
      const matchesStatus = status === 'all' || invoice.status === status;
      const matchesSearch =
        !query ||
        [
          invoice.invoiceNumber,
          fullName(invoice.customer),
          invoice.customer?.email,
          invoice.product?.title,
          invoice.inventoryId,
          invoice.pickupCode,
        ].some((value) => value?.toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [invoicesQuery.data, search, status]);

  return (
    <PageShell
      title="Invoices"
      count={invoicesQuery.data?.length ?? 0}
      actions={
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search invoice, customer, code..."
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-slate-400 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="payment_pending">Payment Pending</option>
            <option value="payment_failed">Payment Failed</option>
            <option value="void">Void</option>
          </select>
        </div>
      }
    >
      <PickupVerify token={token} initialCode={initialCode} />

      {/* Main Records Table */}
      <RecordsTable
        isLoading={invoicesQuery.isLoading}
        isError={invoicesQuery.isError}
        emptyLabel="No invoices found."
        headers={[
          'Invoice',
          'Customer',
          'Product',
          'Total Amount',
          'Status',
          'Paid At',
          'Pickup Code',
          'Actions',
        ]}
        rows={filtered.map((invoice: Invoice) => [
          // Invoice Number & Date
          <div key="invoice" className="flex flex-col">
            <span className="font-semibold text-slate-900 font-mono">
              {invoice.invoiceNumber || '-'}
            </span>
            <span className="text-xs text-slate-400">
              ID: {invoice._id ? `...${invoice._id.slice(-6)}` : '-'}
            </span>
          </div>,

          // Customer Info
          <div key="customer" className="flex flex-col">
            <p className="font-medium text-slate-900">
              {fullName(invoice.customer) || 'Guest Customer'}
            </p>
            <p className="text-xs text-slate-500">{invoice.customer?.email || '-'}</p>
          </div>,

          // Product Info with Thumbnail
          <div key="product" className="flex items-center gap-2.5">
            {invoice.product?.images?.[0]?.url ? (
              <img
                src={invoice.product.images[0].url}
                alt={invoice.product.title}
                className="h-9 w-9 rounded-md object-cover border border-slate-100 shrink-0"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-xs text-slate-400 shrink-0">
                N/A
              </div>
            )}
            <div className="flex flex-col truncate max-w-[180px]">
              <p className="truncate font-medium text-slate-900">{invoice.product?.title || '-'}</p>
              <p className="text-xs font-mono text-slate-400">{invoice.inventoryId || '-'}</p>
            </div>
          </div>,

          // Total Amount
          <div key="amount" className="flex flex-col">
            <span className="font-semibold text-slate-900">
              {currencyFormatter.format(invoice.totalAmount ?? invoice.amount ?? 0)}
            </span>
            {invoice.salesTaxAmount ? (
              <span className="text-[10px] text-slate-400">
                Incl. {currencyFormatter.format(invoice.salesTaxAmount)} tax
              </span>
            ) : null}
          </div>,

          // Status Badge
          <Badge key="status" value={invoice.status} />,

          // Paid At
          <span key="paidAt" className="text-xs text-slate-600">
            {invoice.paidAt ? formatDate(invoice.paidAt) : '-'}
          </span>,

          // Pickup Code Badge
          <div key="pickup">
            {invoice.pickupCode ? (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-700">
                <QrCode className="h-3 w-3 text-slate-500" />
                {invoice.pickupCode}
              </span>
            ) : (
              <span className="text-slate-400">-</span>
            )}
          </div>,

          // View Action
          <Button
            key="view"
            variant="outline"
            size="sm"
            onClick={() => setSelected(invoice)}
            className="hover:border-slate-300 hover:bg-slate-50"
          >
            Details
          </Button>,
        ])}
      />

      {/* Details Dialog */}
      <DetailDialog
        title={`${selected?.invoiceNumber || ''}`}
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        {selected && <InvoiceDetail invoice={selected} />}
      </DetailDialog>
    </PageShell>
  );
}
