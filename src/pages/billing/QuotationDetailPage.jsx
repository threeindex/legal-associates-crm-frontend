import { Check, FileSymlink, FileText, History, MoreVertical, Paperclip, Pencil, Printer, RotateCcw, Send, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import Tabs from '@/components/common/Tabs';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import ActivityFeed from '@/components/common/ActivityFeed';
import AttachmentsPanel from '@/components/common/AttachmentsPanel';
import QueryBoundary from '@/components/common/QueryBoundary';
import { NotFoundState } from '@/components/common/States';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import SplitWorkspace, { RailMeta, RailSection } from '@/components/layout/SplitWorkspace';
import DocumentPaper from '@/components/legal/DocumentPaper';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { auditRepository, quotationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { buildBillingHtml } from '@/utils/billingHtml';
import { summariseQuotation } from '@/utils/calc';
import { formatDate, formatINR } from '@/utils/format';
import { printDocument } from '@/utils/printDocument';

export default function QuotationDetailPage() {
  const { id } = useParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [tab, setTab] = useState('document');
  const [converting, setConverting] = useState(false);
  const [rejecting, setRejecting] = useState(false);

  const query = useQuery(async () => {
    const q = await quotationRepository.getById(id);
    const audit = auth.can('settings.audit.view') ? await auditRepository.list((a) => a.entityId === id) : [];
    return { q: q ? summariseQuotation(q) : null, audit };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ q, audit }) => {
        if (!q) return <NotFoundState title='Quotation not found' backTo='/billing/quotations' backLabel='Back to quotations' />;
        const client = lookups.clientsById[q.clientId];
        const stored = q.status;
        const canEdit = auth.can('billing.quotations.edit');
        const canApprove = auth.can('billing.quotations.approve');
        const html = buildBillingHtml({ kind: 'quotation', doc: q, client, org: lookups.settings?.profile, billing: lookups.settings?.billing });
        const setStatus = (status, label) => attempt(() => quotationRepository.setStatus(q.id, status), label, q.number);

        const primaryAction =
          stored === 'Accepted' && auth.can('billing.quotations.convert') ? (
            <Button size='sm' data-testid='quotation-convert' icon={FileSymlink} onClick={() => setConverting(true)}>
              Convert to invoice
            </Button>
          ) : ['Draft', 'Sent'].includes(stored) && (canApprove || canEdit) ? (
            <Button size='sm' data-testid='quotation-accept' icon={Check} onClick={() => setStatus('Accepted', 'Quotation accepted')}>
              Client accepted
            </Button>
          ) : ['Rejected', 'Expired'].includes(stored) && canEdit ? (
            <Button size='sm' variant='secondary' data-testid='quotation-reopen' icon={RotateCcw} onClick={() => setStatus('Draft', 'Reopened as draft')}>
              Reopen as draft
            </Button>
          ) : null;

        const hasMoreMenu =
          (['Draft', 'Sent'].includes(stored) && (canEdit || canApprove)) ||
          (['Rejected', 'Expired'].includes(stored) && canEdit);

        const railHeader = (
          <RailSection className='border-b-0 pr-11'>
            <div className='flex flex-wrap items-center gap-2'>
              <span className='font-mono text-xs font-semibold text-brand-700'>{q.number}</span>
              <StatusBadge status={q.displayStatus} />
            </div>
            <h1 className='mt-1.5 text-base font-bold leading-snug text-ink'>{client?.name || 'Unknown client'}</h1>
            <p className='mt-0.5 text-xs text-ink-muted'>{q.department} quotation</p>

            <div className='mt-3 flex items-baseline justify-between rounded-lg border border-line bg-slate-50 px-3 py-2'>
              <span className='text-xs font-medium text-ink-muted'>Total</span>
              <span className='text-sm font-bold tabular-nums text-ink'>{formatINR(q.total)}</span>
            </div>

            {stored === 'Converted' && q.convertedInvoiceId ? (
              <div className='mt-3 rounded-lg border border-brand-100 bg-brand-50 px-2.5 py-2 text-xs text-brand-700'>
                Converted to invoice.{' '}
                <Link to={`/billing/invoices/${q.convertedInvoiceId}`} className='font-semibold underline'>
                  Open invoice
                </Link>
              </div>
            ) : null}
            {q.displayStatus === 'Expired' && stored !== 'Expired' ? (
              <div className='mt-3 rounded-lg border border-warning-100 bg-warning-50 px-2.5 py-2 text-xs text-warning-700'>
                Valid until date passed. Edit to extend or mark outcome.
              </div>
            ) : null}
          </RailSection>
        );

        const rail = (
          <>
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
                <RailMeta label='Department' value={q.department} />
                <RailMeta label='Date' value={q.date ? formatDate(q.date) : null} />
                <RailMeta label='Valid until' value={q.validUntil ? formatDate(q.validUntil) : null} />
                <RailMeta label='Line items' value={q.items?.length ? `${q.items.length} item(s)` : null} />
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
                { id: 'document', label: 'Document', icon: FileText },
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
                  if (!printDocument({ title: q.number, html, watermark: false })) toast.error('The browser blocked the print window. Allow pop ups and try again.');
                }}
              >
                Print
              </Button>
              {hasMoreMenu ? (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label='More actions'
                    data-testid='quotation-more-actions'
                    className='inline-flex h-8 w-8 items-center justify-center rounded-full border border-line-strong bg-white text-ink outline-none hover:bg-slate-50'
                  >
                    <MoreVertical size={15} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end' onCloseAutoFocus={(e) => e.preventDefault()} className='z-[70] w-52 rounded-xl border border-line bg-white p-1 shadow-pop'>
                    {['Draft', 'Sent'].includes(stored) && canEdit ? (
                      <DropdownMenuItem asChild data-testid='quotation-edit' className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Link to={`/billing/quotations/${q.id}/edit`}>
                          <Pencil size={15} /> Edit quotation
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    {stored === 'Draft' && canEdit ? (
                      <DropdownMenuItem data-testid='quotation-send' onSelect={() => setStatus('Sent', 'Marked as sent')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <Send size={15} /> Mark as sent
                      </DropdownMenuItem>
                    ) : null}
                    {['Draft', 'Sent'].includes(stored) && (canApprove || canEdit) ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem data-testid='quotation-reject' onSelect={() => setRejecting(true)} className='gap-2.5 rounded-lg px-3 py-2 text-sm text-danger-700 focus:bg-danger-50 focus:text-danger-700'>
                          <X size={15} /> Client declined
                        </DropdownMenuItem>
                      </>
                    ) : null}
                    {['Rejected', 'Expired'].includes(stored) && canEdit ? (
                      <DropdownMenuItem data-testid='quotation-reopen' onSelect={() => setStatus('Draft', 'Reopened as draft')} className='gap-2.5 rounded-lg px-3 py-2 text-sm focus:bg-slate-100'>
                        <RotateCcw size={15} /> Reopen as draft
                      </DropdownMenuItem>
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
                { label: 'Billing', to: '/billing/quotations' },
                { label: 'Quotations', to: '/billing/quotations' },
                { label: q.number },
              ]}
              railHeader={railHeader}
              rail={rail}
              railTitle='Quotation Summary'
              railWidth='lg:w-[300px]'
              header={header}
              bodyClassName={tab === 'document' ? 'p-3 sm:p-5 bg-slate-100/70' : 'p-4 sm:p-5'}
            >
              {tab === 'document' ? <DocumentPaper html={html} className='border-0 bg-transparent p-0' /> : null}
              {tab === 'attachments' ? <AttachmentsPanel ownerType='quotation' ownerId={q.id} clientId={q.clientId} canEdit={canEdit} /> : null}
              {tab === 'activity' ? (
                <Card>
                  <CardHeader title='Activity' />
                  <CardBody>
                    <ActivityFeed entries={audit} />
                  </CardBody>
                </Card>
              ) : null}
            </SplitWorkspace>

            <ConfirmDialog
              open={converting}
              onClose={() => setConverting(false)}
              tone='primary'
              title='Convert to an invoice?'
              description='A new invoice is issued with the same items and client. This quotation is marked Converted and links to it.'
              confirmLabel='Convert and issue'
              onConfirm={async () => {
                const res = await attempt(() => quotationRepository.convertToInvoice(q.id), 'Invoice created from quotation');
                if (res.ok) navigate(`/billing/invoices/${res.result.id}`);
              }}
            />
            <ConfirmDialog
              open={rejecting}
              onClose={() => setRejecting(false)}
              title='Mark as declined?'
              description='The quotation stays on record. You can reopen it as a draft later.'
              confirmLabel='Mark declined'
              onConfirm={() => setStatus('Rejected', 'Quotation marked declined')}
            />
          </>
        );
      }}
    </QueryBoundary>
  );
}
