import { CircleAlert, CircleCheck, Clock, FileCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Tabs from '@/components/common/Tabs';
import StatCard from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/Badge';
import QueryBoundary from '@/components/common/QueryBoundary';
import DataTable from '@/components/tables/DataTable';
import { PeriodSelect, ReportBlock } from '@/components/reports/ReportKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { filingRepository, filingTypeRepository } from '@/services/repositories';
import { formatDate, today } from '@/utils/format';
import { periodStart } from '@/utils/period';
import { deriveFilingStatus } from '@/utils/status';

const num = { meta: { className: 'text-right' }, cell: ({ getValue }) => <span className='tabular-nums'>{getValue()}</span> };
const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

export default function TaxReportsPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [tab, setTab] = useState('compliance');
  const [period, setPeriod] = useState('all');
  const canExport = auth.can('reports.export');
  const dueSoonDays = lookups.settings?.reminders?.filingDueSoonDays || 7;

  const query = useQuery(async () => {
    const [filings, types] = await Promise.all([filingRepository.list(), filingTypeRepository.list()]);
    return { filings: auth.scopeRows(filings), types };
  }, [auth.user.id]);

  const rows = useMemo(() => {
    if (!query.data) return [];
    const start = periodStart(period);
    // Tasks that are due in the future are not yet part of a compliance figure.
    return query.data.filings
      .filter((f) => f.dueDate <= today() || ['Filed', 'Not Applicable'].includes(f.status))
      .filter((f) => !start || f.dueDate >= start)
      .map((f) => ({
        ...f,
        derived: deriveFilingStatus(f, dueSoonDays),
        typeName: query.data.types.find((t) => t.id === f.filingTypeId)?.name || '',
        onTime: f.status === 'Filed' && f.filedOn && f.filedOn <= f.dueDate,
      }));
  }, [query.data, period, dueSoonDays]);

  const summarise = (list) => {
    const applicable = list.filter((f) => f.status !== 'Not Applicable');
    const filed = applicable.filter((f) => f.status === 'Filed');
    return {
      total: applicable.length,
      filed: filed.length,
      onTime: filed.filter((f) => f.onTime).length,
      late: filed.filter((f) => !f.onTime).length,
      overdue: applicable.filter((f) => f.derived === 'Overdue').length,
      pending: applicable.filter((f) => f.status !== 'Filed' && f.derived !== 'Overdue').length,
    };
  };

  const overall = summarise(rows);

  const byType = (query.data?.types || [])
    .map((t) => ({ id: t.id, name: t.name, ...summarise(rows.filter((f) => f.filingTypeId === t.id)) }))
    .filter((r) => r.total)
    .map((r) => ({ ...r, rate: pct(r.onTime, r.total) }));

  const byClient = [...new Set(rows.map((f) => f.clientId))]
    .map((id) => ({ id, name: lookups.clientName(id), ...summarise(rows.filter((f) => f.clientId === id)) }))
    .sort((a, b) => b.overdue - a.overdue || a.name.localeCompare(b.name));

  const open = rows.filter((f) => f.derived === 'Overdue').sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const summaryColumns = (label) => [
    { accessorKey: 'name', header: label },
    { accessorKey: 'total', header: 'Filings', ...num },
    { accessorKey: 'onTime', header: 'Filed on time', ...num },
    { accessorKey: 'late', header: 'Filed late', ...num },
    { accessorKey: 'overdue', header: 'Overdue', ...num },
    { accessorKey: 'pending', header: 'Pending', ...num },
  ];
  const summaryExport = (label, name) => ({
    filename: name,
    columns: [
      { label, accessor: (r) => r.name },
      { label: 'Filings', accessor: (r) => r.total },
      { label: 'Filed on time', accessor: (r) => r.onTime },
      { label: 'Filed late', accessor: (r) => r.late },
      { label: 'Overdue', accessor: (r) => r.overdue },
      { label: 'Pending', accessor: (r) => r.pending },
    ],
  });

  return (
    <div data-testid='tax-reports-page' data-tour-id='tax-reports-page'>
      <PageHeader
        title='Taxation reports'
        subtitle='Compliance by filing and by client, plus everything that is overdue. Figures cover tasks that have fallen due.'
        breadcrumbs={[{ label: 'Taxation', to: '/taxation' }, { label: 'Reports' }]}
        actions={
          <div data-tour-id='tax-reports-period'>
            <PeriodSelect value={period} onChange={setPeriod} />
          </div>
        }
      />
      <Tabs
        className='mb-6'
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'compliance', label: 'By filing' },
          { id: 'clients', label: 'By client' },
          { id: 'overdue', label: 'Overdue', count: open.length },
        ]}
      />
      <QueryBoundary query={query}>
        {() => (
          <div className='space-y-8'>
            <div className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
              <StatCard label='Filings due' value={overall.total} icon={FileCheck} />
              <StatCard label='Filed on time' value={`${pct(overall.onTime, overall.total)}%`} hint={`${overall.onTime} of ${overall.total}`} icon={CircleCheck} tone='success' />
              <StatCard label='Filed late' value={overall.late} icon={Clock} tone='warning' />
              <StatCard label='Overdue now' value={overall.overdue} icon={CircleAlert} tone={overall.overdue ? 'danger' : 'success'} />
            </div>
            {tab === 'compliance' ? (
              <ReportBlock title='Compliance by filing' description='On time means filed on or before the due date.'>
                <DataTable
                  columns={[...summaryColumns('Filing'), { accessorKey: 'rate', header: 'On time rate', cell: ({ getValue }) => `${getValue()}%`, meta: { className: 'text-right' } }]}
                  data={byType}
                  pageSize={20}
                  canExport={canExport}
                  exportConfig={{ ...summaryExport('Filing', 'tax-compliance-by-filing'), columns: [...summaryExport('Filing').columns, { label: 'On time rate', accessor: (r) => `${r.rate}%` }] }}
                />
              </ReportBlock>
            ) : null}
            {tab === 'clients' ? (
              <ReportBlock title='Compliance by client' description='Clients with the most overdue filings are listed first.'>
                <DataTable columns={summaryColumns('Client')} data={byClient} canExport={canExport} exportConfig={summaryExport('Client', 'tax-compliance-by-client')} searchPlaceholder='Search clients' />
              </ReportBlock>
            ) : null}
            {tab === 'overdue' ? (
              <ReportBlock title='Overdue filings' description='Not filed and past the due date.'>
                <DataTable
                  columns={[
                    { id: 'client', header: 'Client', accessorFn: (f) => lookups.clientName(f.clientId) },
                    { accessorKey: 'typeName', header: 'Filing' },
                    { accessorKey: 'period', header: 'Period' },
                    { accessorKey: 'dueDate', header: 'Due date', cell: ({ getValue }) => formatDate(getValue()) },
                    { id: 'days', header: 'Days late', accessorFn: (f) => Math.round((new Date(today()) - new Date(f.dueDate)) / 86400000), ...num },
                    { id: 'status', header: 'Status', accessorFn: (f) => f.status, cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
                    { id: 'owner', header: 'Assigned to', accessorFn: (f) => lookups.userName(f.assignedTo) },
                  ]}
                  data={open}
                  canExport={canExport}
                  exportConfig={{
                    filename: 'tax-overdue-filings',
                    columns: [
                      { label: 'Client', accessor: (f) => lookups.clientName(f.clientId) },
                      { label: 'Filing', accessor: (f) => f.typeName },
                      { label: 'Period', accessor: (f) => f.period },
                      { label: 'Due date', accessor: (f) => f.dueDate },
                      { label: 'Assigned to', accessor: (f) => lookups.userName(f.assignedTo) },
                    ],
                  }}
                />
              </ReportBlock>
            ) : null}
          </div>
        )}
      </QueryBoundary>
    </div>
  );
}
