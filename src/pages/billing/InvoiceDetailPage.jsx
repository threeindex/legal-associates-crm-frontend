import { Ban, Banknote, FileText, History, MoreVertical, Paperclip, Pencil, Printer, Send } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import MiniTable from '@/components/common/MiniTable';
import ActivityFeed from '@/components/common/ActivityFeed';
import AttachmentsPanel from '@/components/common/AttachmentsPanel';
import QueryBoundary from '@/components/common/QueryBoundary';
import { NotFoundState } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import DocumentPaper from '@/components/legal/DocumentPaper';
import RecordPaymentModal from '@/components/billing/RecordPaymentModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { auditRepository, invoiceRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { buildBillingHtml } from '@/utils/billingHtml';
import { formatDate, formatDateTime, formatINR, relativeDays } from '@/utils/format';
import { printDocument } from '@/utils/printDocument';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [tab, setTab] = useState('document');
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const query = useQuery(async () => {
    const inv = await invoiceRepository.getWithTotals(id);
    const audit = auth.can('settings.audit.view') ? await auditRepository.list((a) => a.entityId === id) : [];
    return { inv, audit };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ inv, audit }) => {
        if (!inv) return <NotFoundState title='Invoice not found' backTo='/billing/invoices' backLabel='Back to invoices' />;
        const client = lookups.clientsById[inv.clientId];
        const status = inv.displayStatus;
        const html = buildBillingHtml({ kind: 'invoice', doc: inv, client, org: lookups.settings?.profile, billing: lookups.settings?.billing });
        const canEdit = auth.can('billing.invoices.edit');
        const canPay = auth.can('billing.payments.record') && inv.status === 'Issued' && inv.outstanding > 0;
        const canCancel = auth.can('billing.invoices.cancel') && ['Draft', 'Issued'].includes(inv.status) && !inv.payments.length;
        const canEditInvoice = ['Draft', 'Issued'].includes(inv.status) && canEdit;

        const primaryAction =
          inv.status === 'Draft' && canEdit ? (
            <Button size='sm' data-testid='invoice-issue' icon={Send} onClick={() => attempt(() => invoiceRepository.issue(inv.id), 'Invoice issued', 'Demo only. Nothing was sent to the client.')}>
              Issue invoice
            </Button>
          ) : canPay ? (
            <Button size='sm' data-testid='invoice-record-payment' icon={Banknote} onClick={() => setPaying(true)}>
              Record payment
            </Button>
          ) : null;

        const railHeader = (
          <RailSection className='border-b-0 pr-11'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='font-mono text-xs font-semibold text-brand-700'>{inv.number}</span>
              <StatusBadge status={status} />
            </div>
            <h1 className='mt-1.5 text-base font-bold leading-snug text-ink'>{client?.name || 'Unknown client'}</h1>
            <p className='mt-0.5 text-xs text-ink-muted'>Dated {formatDate(inv.invoiceDate)}</p>

            {inv.quotationId ? (
              <div className='mt-3 rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-2 text-xs text-brand-700'>
                Created from quotation.{' '}
                <Link to={`/billing/quotations/${inv.quotationId}`} className='font-semibold underline'>
                  Open quotation
                </Link>
              </div>
            ) : null}
            {inv.status === 'Cancelled' ? (
              <div className='mt-3 rounded-lg border border-danger-100 bg-danger-50 px-2.5 py-2 text-xs text-danger-700'>
                <span className='font-semibold'>Cancelled:</span> {inv.cancelReason}
              </div>
            ) : null}
          </RailSection>
        );

        const rail = (
          <>
            <RailSection title='Financial Summary'>
              <div className='space-y-2'>
                <div className='flex items-baseline justify-between rounded-lg border border-line bg-slate-50 px-3 py-2'>
                  <span className='text-xs font-medium text-ink-muted'>Invoice total</span>
                  <span className='text-sm font-bold tabular-nums text-ink'>{formatINR(inv.total)}</span>
                </div>
                <div className='flex items-baseline justify-between rounded-lg border border-line bg-slate-50 px-3 py-2'>
                  <span className='text-xs font-medium text-ink-muted'>Paid ({inv.payments.length})</span>
                  <span className='text-sm font-bold tabular-nums text-success-700'>{formatINR(inv.paid)}</span>
                </div>
                <div
                  className={`flex items-baseline justify-between rounded-lg border px-3 py-2 ${
                    status === 'Overdue' ? 'border-danger-100 bg-danger-50' : 'border-line bg-slate-50'
                  }`}
                >
                  <span className={`text-xs font-medium ${status === 'Overdue' ? 'text-danger-700' : 'text-ink-muted'}`}>Balance due</span>
                  <span className={`text-sm font-bold tabular-nums ${status === 'Overdue' ? 'text-danger-700' : 'text-ink'}`}>
                    {['Cancelled', 'Draft'].includes(status) ? '—' : formatINR(inv.outstanding)}
                  </span>
                </div>
              </div>
            </RailSection>

            <RailSection title='Details'>
              <dl className='space-y-2.5'>
                <RailMeta
                  label='Client'
                  value={
                    client ? (
                      <Link to={`/clients/${client.id}`} className='text-brand-700 hover:underline'>
                        {client.name}
                      </Link>
                    ) : null
                  }
                />
                <RailMeta label='Invoice date' value={formatDate(inv.invoiceDate)} />
                <RailMeta
                  label='Due date'
                  value={inv.dueDate ? `${formatDate(inv.dueDate)}${inv.status === 'Issued' ? ` (${relativeDays(inv.dueDate)})` : ''}` : null}
                />
                <RailMeta label='Department' value={inv.department} hidden={!inv.department} />
              </dl>
            </RailSection>
          </>
        );

        const header = (
          <div className='flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5'>
            <Tabs
              className='border-b-0'
              value={tab}
              onChange={setTab}
              tabs={[
                { id: 'document', label: 'Invoice', icon: FileText },
                { id: 'payments', label: 'Payments', icon: Banknote, count: inv.payments.length },
                { id: 'attachments', label: 'Attachments', icon: Paperclip },
                { id: 'activity', label: 'Activity', icon: History, hidden: !auth.can('settings.audit.view') },
              ]}
            />
            <div className='flex items-center gap-2 py-2'>
              {primaryAction}
              <Button
                size='sm'
                variant='secondary'
                icon={Printer}
                onClick={() => {
                  if (!printDocument({ title: inv.number, html, watermark: false })) toast.error('The browser blocked the print window. Allow pop ups and try again.');
                }}
              >
                Print
              </Button>
              {canEditInvoice || canCancel ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label='More actions'
                    data-testid='invoice-more-actions'
                    className='inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-white text-ink outline-none hover:bg-slate-50'
                  >
                    <MoreVertical size={15} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' onCloseAutoFocus={(e) => e.preventDefault()} className='z-[70] w-48 rounded-xl border border-line bg-white p-1 shadow-pop'>
                    {canEditInvoice ? (
                      <DropdownMenuItem asChild data-testid='invoice-edit' className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Link to={`/billing/invoices/${inv.id}/edit`}>
                          <Pencil size={15} /> Edit invoice
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    {canCancel ? (
                      <>
                        {canEditInvoice ? <DropdownMenuSeparator /> : null}
                        <DropdownMenuItem data-testid='invoice-cancel' onSelect={() => setCancelling(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-700 focus:bg-danger-50 focus:text-danger-700'>
                          <Ban size={15} /> Cancel invoice
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          </div>
        );

        return (
          <>
            <SplitWorkspace
              breadcrumbs={[
                { label: 'Billing', to: '/billing/invoices' },
                { label: 'Invoices', to: '/billing/invoices' },
                { label: inv.number },
              ]}
              railHeader={railHeader}
              rail={rail}
              railTitle='Invoice Summary'
              railWidth='lg:w-[300px]'
              header={header}
              bodyClassName={tab === 'document' ? 'p-3 sm:p-5 bg-slate-100/70' : 'p-4 sm:p-5'}
            >
              {tab === 'document' ? <DocumentPaper html={html} className='border-0 bg-transparent p-0' /> : null}
              {tab === 'payments' ? (
                <Card>
                  <CardHeader title='Payments' description='Payments are never deleted. Financial history is kept as recorded.' />
                  <MiniTable
                    rows={[...inv.payments].sort((a, b) => b.date.localeCompare(a.date))}
                    empty='No payments recorded yet.'
                    columns={[
                      { header: 'Date', cell: (p) => formatDate(p.date) },
                      { header: 'Amount', className: 'text-right', cell: (p) => <span className='font-semibold tabular-nums'>{formatINR(p.amount)}</span> },
                      { header: 'Mode', cell: (p) => p.mode },
                      { header: 'Reference', cell: (p) => p.reference || <span className='text-ink-faint'>None</span> },
                      { header: 'Receipt', cell: (p) => p.receiptName || <span className='text-ink-faint'>None</span> },
                      { header: 'Recorded by', cell: (p) => `${lookups.userName(p.recordedBy)}, ${formatDateTime(p.recordedAt)}` },
                    ]}
                  />
                </Card>
              ) : null}
              {tab === 'attachments' ? <AttachmentsPanel ownerType='invoice' ownerId={inv.id} clientId={inv.clientId} canEdit={canEdit} /> : null}
              {tab === 'activity' ? (
                <Card>
                  <CardHeader title='Activity' />
                  <CardBody>
                    <ActivityFeed entries={audit} />
                  </CardBody>
                </Card>
              ) : null}
            </SplitWorkspace>

            {paying ? <RecordPaymentModal invoice={inv} onClose={() => setPaying(false)} /> : null}
            <ConfirmDialog
              open={cancelling}
              onClose={() => setCancelling(false)}
              title={`Cancel ${inv.number}?`}
              description='The invoice stays on record as cancelled. Invoices that already have payments cannot be cancelled.'
              confirmLabel='Cancel invoice'
              requireReason
              reasonLabel='Reason for cancelling'
              onConfirm={(reason) => attempt(() => invoiceRepository.cancel(inv.id, reason), 'Invoice cancelled', inv.number)}
            />
          </>
        );
      }}
    </QueryBoundary>
  );
}
