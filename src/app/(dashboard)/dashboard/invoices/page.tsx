import { InvoicesAdminPage } from '../../../../components/Invoices/invoice';

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  // `code` is set when staff open a scanned QR code from the website.
  const { code } = await searchParams;
  return <InvoicesAdminPage initialCode={code} />;
}
