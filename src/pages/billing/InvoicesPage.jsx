import { Banknote, CircleAlert, Eye, FilePlus2, Pencil, ReceiptIndianRupee, Send, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import StatCard from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/States';
import DataTable from '@/components/tables/DataTable';
import RecordPaymentModal from '@/components/billing/RecordPaymentModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { invoiceRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate, formatINR, relativeDays } from '@/utils/format';
import { INVOICE_STATUSES } from '@/utils/status';

export default function InvoicesPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [paying, setPaying] = useState(null);
  const [kpiFilter, setKpiFilter] = useState('');
  const query = useQuery(() => invoiceRepository.listWithTotals(), [auth.user.id]);
  const rows = useMemo(() => auth.scopeRows(query.data || []), [query.data, auth]);
  const live = rows.filter((i) => !['Draft', 'Cancelled'].includes(i.displayStatus));
  const outstanding = live.reduce((s, i) => s + i.outstanding, 0);
  const overdue = rows.filter((i) => i.displayStatus === 'Overdue');
  const collected = rows.reduce((s, i) => s + i.paid, 0);

  const filteredRows = useMemo(() => {
    if (!kpiFilter) return rows;
    if (kpiFilter === 'Outstanding') return live.filter((i) => i.outstanding > 0);
    if (kpiFilter === 'Overdue') return rows.filter((i) => i.displayStatus === 'Overdue');
    if (kpiFilter === 'Paid') return rows.filter((i) => i.paid > 0);
    if (kpiFilter === 'Draft') return rows.filter((i) => i.displayStatus === 'Draft');
    return rows;
  }, [rows, live, kpiFilter]);
  const toggleKpi = (key) => setKpiFilter((prev) => (prev === key ? '' : key));

  const columns = [
    { accessorKey: 'number', header: 'Invoice', cell: ({ getValue }) => <span className='whitespace-nowrap font-semibold text-ink'>{getValue()}</span> },
    { id: 'client', header: 'Client', accessorFn: (i) => `${lookups.clientName(i.clientId)} ${i.number}`, cell: ({ row: { original: i } }) => <span className='block max-w-xs truncate font-medium text-ink'>{lookups.clientName(i.clientId)}</span> },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
    {
      accessorKey: 'dueDate',
      header: 'Due',
      cell: ({ row: { original: i } }) => (
        <div className='whitespace-nowrap'>
          <p className='text-ink-soft'>{formatDate(i.dueDate)}</p>
          {i.displayStatus === 'Overdue' ? <p className='text-xs font-medium text-danger-700'>{relativeDays(i.dueDate)}</p> : null}
        </div>
      ),
    },
    { id: 'status', header: 'Status', accessorFn: (i) => i.displayStatus, cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'total', header: 'Total', cell: ({ getValue }) => <span className='tabular-nums'>{formatINR(getValue())}</span>, meta: { className: 'text-right' } },
    { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ row: { original: i } }) => <span className={`font-semibold tabular-nums ${i.outstanding && i.displayStatus !== 'Draft' && i.displayStatus !== 'Cancelled' ? 'text-ink' : 'text-ink-faint'}`}>{['Draft', 'Cancelled'].includes(i.displayStatus) ? '-' : formatINR(i.outstanding)}</span>, meta: { className: 'text-right' } },
  ];

  return (
    <div data-testid='invoices-page'>
      <PageHeader
        compact
        title='Invoices'
        subtitle='Tax invoices with partial payments, balances and due date tracking.'
        breadcrumbs={[{ label: 'Billing', to: '/billing/invoices' }, { label: 'Invoices' }]}
        actions={
          auth.can('billing.invoices.create') ? (
            <Button data-testid='invoices-new' icon={FilePlus2} to='/billing/invoices/new'>
              New invoice
            </Button>
          ) : null
        }
      />
      <div className='mb-5 grid grid-cols-2 gap-3 sm:gap-3.5 xl:grid-cols-4'>
        <StatCard label='Outstanding' value={formatINR(outstanding)} hint={`${live.filter((i) => i.outstanding > 0).length} open invoice(s)`} icon={Wallet} tone='info' active={kpiFilter === 'Outstanding'} onClick={() => toggleKpi('Outstanding')} />
        <StatCard label='Overdue' value={formatINR(overdue.reduce((s, i) => s + i.outstanding, 0))} hint={`${overdue.length} invoice(s) past due`} icon={CircleAlert} tone={overdue.length ? 'danger' : 'success'} active={kpiFilter === 'Overdue'} onClick={() => toggleKpi('Overdue')} />
        <StatCard label='Collected so far' value={formatINR(collected)} hint='All recorded payments' icon={Banknote} tone='success' active={kpiFilter === 'Paid'} onClick={() => toggleKpi('Paid')} />
        <StatCard label='Drafts' value={rows.filter((i) => i.displayStatus === 'Draft').length} hint='Not issued yet' icon={ReceiptIndianRupee} tone='neutral' active={kpiFilter === 'Draft'} onClick={() => toggleKpi('Draft')} />
      </div>
      <DataTable
        columns={columns}
        data={filteredRows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by invoice number or client'
        onRowClick={(i) => navigate(`/billing/invoices/${i.id}`)}
        canExport={auth.can('reports.export')}
        initialSort={{ id: 'invoiceDate', desc: true }}
        minWidth={960}
        filterDefs={[
          { key: 'status', label: 'Status', options: INVOICE_STATUSES.map((s) => ({ value: s, label: s })), match: (i, v) => i.displayStatus === v },
        ]}
        empty={
          <EmptyState
            title='No invoices yet'
            description='Create an invoice or convert an accepted quotation.'
            helpTo='/help/billing-quote-to-cash'
            helpLabel='Learn quote to cash'
            action={auth.can('billing.invoices.create') ? <Button icon={FilePlus2} to='/billing/invoices/new'>New invoice</Button> : null}
          />
        }
        rowActions={(i) => [
          { label: 'Open', icon: Eye, onClick: () => navigate(`/billing/invoices/${i.id}`) },
          { label: 'Edit', icon: Pencil, hidden: i.status !== 'Draft' || !auth.can('billing.invoices.edit'), onClick: () => navigate(`/billing/invoices/${i.id}/edit`) },
          { label: 'Issue invoice', icon: Send, hidden: i.status !== 'Draft' || !auth.can('billing.invoices.edit'), onClick: () => attempt(() => invoiceRepository.issue(i.id), 'Invoice issued', i.number) },
          { label: 'Record payment', icon: Banknote, hidden: i.status !== 'Issued' || i.outstanding <= 0 || !auth.can('billing.payments.record'), onClick: () => setPaying(i) },
        ]}
        exportConfig={{
          filename: 'invoices',
          columns: [
            { label: 'Invoice', accessor: (i) => i.number },
            { label: 'Client', accessor: (i) => lookups.clientName(i.clientId) },
            { label: 'Date', accessor: (i) => i.invoiceDate },
            { label: 'Due date', accessor: (i) => i.dueDate },
            { label: 'Status', accessor: (i) => i.displayStatus },
            { label: 'Total', accessor: (i) => i.total },
            { label: 'Paid', accessor: (i) => i.paid },
            { label: 'Outstanding', accessor: (i) => (['Draft', 'Cancelled'].includes(i.displayStatus) ? 0 : i.outstanding) },
          ],
        }}
      />
      <RecordPaymentModal invoice={paying} onClose={() => setPaying(null)} />
    </div>
  );
}
