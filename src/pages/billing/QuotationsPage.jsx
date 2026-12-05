import { Eye, FilePlus2, FileSymlink, Pencil } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/States';
import DataTable from '@/components/tables/DataTable';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { quotationRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { formatDate, formatINR } from '@/utils/format';
import { QUOTATION_STATUSES } from '@/utils/status';

export default function QuotationsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [converting, setConverting] = useState(null);
  const query = useQuery(() => quotationRepository.listWithTotals(), [auth.user.id]);
  const rows = useMemo(() => auth.scopeRows(query.data || []), [query.data, auth]);

  const columns = [
    { accessorKey: 'number', header: 'Number', cell: ({ getValue }) => <span className='whitespace-nowrap font-semibold text-ink'>{getValue()}</span> },
    {
      id: 'client',
      header: 'Client',
      accessorFn: (q) => `${lookups.clientName(q.clientId)} ${q.number}`,
      cell: ({ row: { original: q } }) => (
        <div className='min-w-0 max-w-xs'>
          <p className='truncate font-medium text-ink'>{lookups.clientName(q.clientId)}</p>
          <p className='truncate text-xs text-ink-muted'>{q.department}</p>
        </div>
      ),
    },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
    { accessorKey: 'expiryDate', header: 'Valid until', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
    { id: 'status', header: 'Status', accessorFn: (q) => q.displayStatus, cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'total', header: 'Total', cell: ({ getValue }) => <span className='font-semibold tabular-nums'>{formatINR(getValue())}</span>, meta: { className: 'text-right' } },
  ];

  return (
    <div data-testid='quotations-page' data-tour-id='quotations-page'>
      <PageHeader
        compact
        title='Quotations'
        subtitle='Fee proposals for Legal and Taxation work. An accepted quotation converts to an invoice in one step.'
        breadcrumbs={[{ label: 'Billing', to: '/billing/quotations' }, { label: 'Quotations' }]}
        actions={
          auth.can('billing.quotations.create') ? (
            <Button data-testid='quotations-new' data-tour-id='quotations-new' icon={FilePlus2} to='/billing/quotations/new'>
              New quotation
            </Button>
          ) : null
        }
      />
      <DataTable
        columns={columns}
        data={rows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by number or client'
        onRowClick={(q) => navigate(`/billing/quotations/${q.id}`)}
        canExport={auth.can('reports.export')}
        initialSort={{ id: 'date', desc: true }}
        filterDefs={[
          { key: 'status', label: 'Status', options: QUOTATION_STATUSES.map((s) => ({ value: s, label: s })), match: (q, v) => q.displayStatus === v },
          { key: 'department', label: 'Departments', options: ['Legal', 'Taxation'].map((s) => ({ value: s, label: s })), match: (q, v) => q.department === v },
        ]}
        empty={
          <EmptyState
            title='No quotations yet'
            description='Create a quotation to share fees with a client before starting work.'
            helpTo='/help/billing-quote-to-cash'
            helpLabel='Learn quote to cash'
            action={auth.can('billing.quotations.create') ? <Button icon={FilePlus2} to='/billing/quotations/new'>New quotation</Button> : null}
          />
        }
        rowActions={(q) => [
          { label: 'Open', icon: Eye, onClick: () => navigate(`/billing/quotations/${q.id}`) },
          { label: 'Edit', icon: Pencil, hidden: !['Draft', 'Sent'].includes(q.status) || !auth.can('billing.quotations.edit'), onClick: () => navigate(`/billing/quotations/${q.id}/edit`) },
          { label: 'Convert to invoice', icon: FileSymlink, hidden: q.status !== 'Accepted' || !auth.can('billing.quotations.convert'), onClick: () => setConverting(q) },
        ]}
        exportConfig={{
          filename: 'quotations',
          columns: [
            { label: 'Number', accessor: (q) => q.number },
            { label: 'Client', accessor: (q) => lookups.clientName(q.clientId) },
            { label: 'Department', accessor: (q) => q.department },
            { label: 'Date', accessor: (q) => q.date },
            { label: 'Valid until', accessor: (q) => q.expiryDate },
            { label: 'Status', accessor: (q) => q.displayStatus },
            { label: 'Total', accessor: (q) => q.total },
          ],
        }}
      />
      <ConfirmDialog
        open={!!converting}
        onClose={() => setConverting(null)}
        tone='primary'
        title={`Convert ${converting?.number} to an invoice?`}
        description='A new invoice is issued with the same items and client. The quotation is marked Converted and links to it.'
        confirmLabel='Convert and issue'
        onConfirm={async () => {
          const res = await attempt(() => quotationRepository.convertToInvoice(converting.id), 'Invoice created from quotation');
          if (res.ok) navigate(`/billing/invoices/${res.result.id}`);
        }}
      />
    </div>
  );
}
