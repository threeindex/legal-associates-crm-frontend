import { cn } from '@/utils/cn';
import { formatINR } from '@/utils/format';

function Row({ label, value, strong, tone }) {
  return (
    <div className={cn('flex items-center justify-between gap-6 py-1.5 text-sm', strong && 'border-t border-line pt-3 text-base font-bold text-ink')}>
      <span className={cn('text-ink-soft', strong && 'text-ink')}>{label}</span>
      <span className={cn('tabular-nums', tone === 'danger' && 'font-semibold text-danger-700', tone === 'success' && 'font-semibold text-success-700')}>{value}</span>
    </div>
  );
}

/** Calculated totals for a quotation or invoice. Pass `paid` and `outstanding` for invoices. */
export default function TotalsSummary({ totals, taxMode = 'intra', paid, outstanding, className }) {
  return (
    <div className={cn('ml-auto w-full max-w-sm rounded-xl border border-line bg-slate-50/60 p-4', className)}>
      <Row label='Subtotal' value={formatINR(totals.subtotal)} />
      {totals.discountTotal ? <Row label='Discount' value={`- ${formatINR(totals.discountTotal)}`} /> : null}
      <Row label='Taxable value' value={formatINR(totals.taxable)} />
      {taxMode === 'intra' ? (
        <>
          <Row label='CGST' value={formatINR(totals.cgst)} />
          <Row label='SGST' value={formatINR(totals.sgst)} />
        </>
      ) : (
        <Row label='IGST' value={formatINR(totals.igst)} />
      )}
      {totals.roundOff ? <Row label='Round off' value={formatINR(totals.roundOff)} /> : null}
      <Row label='Total' value={formatINR(totals.total)} strong />
      {paid !== undefined ? <Row label='Paid' value={formatINR(paid)} tone={paid ? 'success' : undefined} /> : null}
      {outstanding !== undefined ? <Row label='Balance due' value={formatINR(outstanding)} tone={outstanding ? 'danger' : 'success'} /> : null}
    </div>
  );
}
