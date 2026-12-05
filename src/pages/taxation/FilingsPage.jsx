import { CalendarDays, CircleCheck, Eye, RefreshCw, UserCog } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import FilingDrawer from '@/components/taxation/FilingDrawer';
import FilingStatusModal from '@/components/taxation/FilingStatusModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository, scheduleRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { cn } from '@/utils/cn';
import { formatDate, relativeDays } from '@/utils/format';
import { FILING_STATUSES, deriveFilingStatus } from '@/utils/status';

export default function FilingsPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [params, setParams] = useSearchParams();
  const [openId, setOpenId] = useState(params.get('open'));
  const [statusFor, setStatusFor] = useState(null);
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;
  const statusFilter = params.get('status') || '';

  const setStatus = (next) => {
    const nextParams = new URLSearchParams(params);
    if (next) nextParams.set('status', next);
    else nextParams.delete('status');
    setParams(nextParams, { replace: true });
  };

  const query = useQuery(async () => {
    const [filings, types] = await Promise.all([filingRepository.list(), filingTypeRepository.list()]);
    return { filings: auth.scopeRows(filings), types };
  }, [auth.user.id]);

  const rows = useMemo(
    () =>
      (query.data?.filings || []).map((f) => ({
        ...f,
        derived: deriveFilingStatus(f, dueSoonDays),
        typeName: query.data.types.find((t) => t.id === f.filingTypeId)?.name || '',
      })),
    [query.data, dueSoonDays]
  );

  const canEdit = auth.can('taxation.filings.edit') || auth.can('taxation.filings.complete');
  const visibleRows = useMemo(() => (statusFilter ? rows.filter((f) => f.derived === statusFilter) : rows), [rows, statusFilter]);

  const columns = [
    {
      id: 'filing',
      header: 'Filing',
      accessorFn: (f) => `${f.typeName} ${f.period} ${lookups.clientName(f.clientId)}`,
      cell: ({ row: { original: f } }) => (
        <div className='min-w-0 max-w-xs'>
          <p className='truncate font-semibold text-ink'>
            {f.typeName}, {f.period}
          </p>
          <p className='truncate text-xs text-ink-muted'>{lookups.clientName(f.clientId)}</p>
        </div>
      ),
    },
    { accessorKey: 'dueDate', header: 'Due date', cell: ({ row: { original: f } }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(f.dueDate)}</span> },
    {
      id: 'timing',
      header: 'Timing',
      accessorFn: (f) => f.dueDate,
      cell: ({ row: { original: f } }) => <span className={f.derived === 'Overdue' ? 'font-medium text-danger-700' : 'text-ink-soft'}>{['Filed', 'Not Applicable'].includes(f.derived) ? '' : relativeDays(f.dueDate)}</span>,
    },
    { id: 'status', header: 'Status', accessorFn: (f) => f.derived, cell: ({ row: { original: f } }) => <StatusBadge status={f.derived} /> },
    { id: 'ack', header: 'Acknowledgement', accessorFn: (f) => f.ackNumber || '', cell: ({ getValue }) => getValue() || <span className='text-ink-faint'>Not filed</span> },
    { id: 'owner', header: 'Assigned to', accessorFn: (f) => lookups.userName(f.assignedTo) },
  ];

  return (
    <div data-testid='filings-page' data-tour-id='filings-page'>
      <PageHeader
        compact
        title='Filing management'
        subtitle='Filing tasks for your clients. Status is recorded after filing on the government portal.'
        breadcrumbs={[{ label: 'Taxation', to: '/taxation' }, { label: 'Filing Management' }]}
        actions={
          <>
            <Button data-testid='filings-calendar' data-tour-id='filings-calendar' variant='secondary' icon={CalendarDays} to='/taxation/calendar'>
              Calendar view
            </Button>
            {auth.can('taxation.filings.create') ? (
              <Button
                data-testid='filings-generate'
                variant='secondary'
                icon={RefreshCw}
                onClick={() =>
                  attempt(
                    () => scheduleRepository.generateAll(),
                    'Filing tasks are up to date',
                    'Tasks for the next 40 days were checked. Existing tasks are never duplicated.'
                  )
                }
              >
                Generate tasks
              </Button>
            ) : null}
          </>
        }
      />
      <div data-tour-id='filings-filters' className='mb-4 flex flex-wrap items-center gap-1.5'>
        <button
          type='button'
          onClick={() => setStatus('')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
            !statusFilter ? 'bg-brand text-white' : 'bg-white border border-line text-ink-soft hover:bg-slate-50'
          )}
        >
          All <span className={!statusFilter ? 'text-white/80' : 'text-ink-muted'}>{rows.length}</span>
        </button>
        {FILING_STATUSES.map((s) => {
          const count = rows.filter((f) => f.derived === s).length;
          const active = statusFilter === s;
          if (!count && !active) return null;
          return (
            <button
              key={s}
              type='button'
              onClick={() => setStatus(active ? '' : s)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                active ? 'bg-brand text-white' : 'bg-white border border-line text-ink-soft hover:bg-slate-50'
              )}
            >
              {s} <span className={active ? 'text-white/80' : 'text-ink-muted'}>{count}</span>
            </button>
          );
        })}
      </div>
      <DataTable
        columns={columns}
        data={visibleRows}
        loading={query.loading && !query.data}
        searchPlaceholder='Search by client, filing or period'
        onRowClick={(f) => setOpenId(f.id)}
        canExport={auth.can('reports.export')}
        initialSort={{ id: 'dueDate', desc: false }}
        minWidth={960}
        filterDefs={[
          { key: 'type', label: 'Filings', options: (query.data?.types || []).map((t) => ({ value: t.id, label: t.name })), match: (f, v) => f.filingTypeId === v },
          { key: 'owner', label: 'Owners', options: lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name })), match: (f, v) => f.assignedTo === v },
        ]}
        rowActions={(f) => [
          { label: 'Open', icon: Eye, onClick: () => setOpenId(f.id) },
          { label: 'Update status', icon: CircleCheck, hidden: !canEdit || ['Filed', 'Not Applicable'].includes(f.status), onClick: () => setStatusFor(f) },
          { label: 'Reassign', icon: UserCog, hidden: !auth.can('taxation.filings.assign'), onClick: () => setOpenId(f.id) },
        ]}
        exportConfig={{
          filename: 'filings',
          columns: [
            { label: 'Client', accessor: (f) => lookups.clientName(f.clientId) },
            { label: 'Filing', accessor: (f) => f.typeName },
            { label: 'Period', accessor: (f) => f.period },
            { label: 'Due date', accessor: (f) => f.dueDate },
            { label: 'Status', accessor: (f) => f.derived },
            { label: 'Acknowledgement', accessor: (f) => f.ackNumber || '' },
            { label: 'Filed on', accessor: (f) => f.filedOn || '' },
            { label: 'Assigned to', accessor: (f) => lookups.userName(f.assignedTo) },
          ],
        }}
      />
      <FilingDrawer filingId={openId} onClose={() => setOpenId(null)} />
      {statusFor ? <FilingStatusModal filing={statusFor} onClose={() => setStatusFor(null)} /> : null}
    </div>
  );
}
