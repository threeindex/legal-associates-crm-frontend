import { Banknote, BellRing, FileText } from 'lucide-react';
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
import { documentRepository, feeRepository, renewalRepository } from '@/services/repositories';
import { formatDate, formatINR } from '@/utils/format';
import { inPeriod, periodStart } from '@/utils/period';
import { DOCUMENT_STATUSES, deriveRenewalStatus } from '@/utils/status';

const num = { meta: { className: 'text-right' }, cell: ({ getValue }) => <span className='tabular-nums'>{getValue()}</span> };

export default function LegalReportsPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const [tab, setTab] = useState('documents');
  const [period, setPeriod] = useState('all');
  const canExport = auth.can('reports.export');
  const windowDays = lookups.settings?.reminders?.dashboardWindowDays || 30;

  const query = useQuery(async () => {
    const [docs, renewals, fees] = await Promise.all([
      documentRepository.list(),
      renewalRepository.list(),
      auth.can('billing.agreement_fees.view') ? feeRepository.list() : [],
    ]);
    return { docs: auth.scopeRows(docs), renewals: auth.scopeRows(renewals), fees };
  }, [auth.user.id]);

  const view = useMemo(() => {
    if (!query.data) return null;
    const docs = query.data.docs.filter((d) => inPeriod(d.createdAt, period));
    const ids = new Set(query.data.docs.map((d) => d.id));
    const fees = query.data.fees.filter((f) => ids.has(f.documentId) && inPeriod(f.recordedAt, period));
    const start = periodStart(period);
    const renewals = query.data.renewals.filter((r) => !start || r.dueDate >= start).map((r) => ({ ...r, derived: deriveRenewalStatus(r, windowDays) }));
    return { docs, fees, renewals };
  }, [query.data, period, windowDays]);

  const byCategory = useMemo(
    () =>
      lookups.categories
        .map((c) => {
          const rows = (view?.docs || []).filter((d) => d.categoryId === c.id);
          const row = { id: c.id, category: c.name, total: rows.length };
          DOCUMENT_STATUSES.forEach((s) => {
            row[s] = rows.filter((d) => d.status === s).length;
          });
          return row;
        })
        .filter((r) => r.total),
    [lookups.categories, view]
  );

  const byOwner = useMemo(
    () =>
      lookups.users
        .map((u) => {
          const rows = (view?.docs || []).filter((d) => d.assignedTo === u.id);
          return { id: u.id, owner: u.name, total: rows.length, open: rows.filter((d) => ['Draft', 'Under Review'].includes(d.status)).length, final: rows.filter((d) => d.status === 'Final').length };
        })
        .filter((r) => r.total),
    [lookups.users, view]
  );

  const modeName = (id) => (lookups.settings?.paymentModes || []).find((m) => m.id === id)?.name || id;

  return (
    <div data-testid='legal-reports-page' data-tour-id='legal-reports-page'>
      <PageHeader
        title='Legal reports'
        subtitle='Documents, renewals and agreement fees for the records you are allowed to see. Export any table to CSV.'
        breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Reports' }]}
        actions={
          <div data-tour-id='legal-reports-period'>
            <PeriodSelect value={period} onChange={setPeriod} />
          </div>
        }
      />
      <Tabs
        className='mb-6'
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'documents', label: 'Documents', icon: FileText },
          { id: 'renewals', label: 'Renewals', icon: BellRing },
          { id: 'fees', label: 'Agreement fees', icon: Banknote, hidden: !auth.can('billing.agreement_fees.view') },
        ]}
      />
      <QueryBoundary query={query}>
        {() => {
          if (!view) return null;
          if (tab === 'documents') {
            return (
              <div className='space-y-8'>
                <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
                  <StatCard label='Documents' value={view.docs.length} icon={FileText} />
                  <StatCard label='Open drafts' value={view.docs.filter((d) => ['Draft', 'Under Review'].includes(d.status)).length} tone='warning' icon={FileText} />
                  <StatCard label='Final' value={view.docs.filter((d) => d.status === 'Final').length} tone='success' icon={FileText} />
                </div>
                <ReportBlock title='By category and status' description='Created in the chosen period.'>
                  <DataTable
                    columns={[
                      { accessorKey: 'category', header: 'Category' },
                      { accessorKey: 'total', header: 'Total', ...num },
                      ...DOCUMENT_STATUSES.map((s) => ({ accessorKey: s, header: s, ...num })),
                    ]}
                    data={byCategory}
                    pageSize={20}
                    minWidth={900}
                    canExport={canExport}
                    exportConfig={{ filename: 'legal-documents-by-category', columns: [{ label: 'Category', accessor: (r) => r.category }, { label: 'Total', accessor: (r) => r.total }, ...DOCUMENT_STATUSES.map((s) => ({ label: s, accessor: (r) => r[s] }))] }}
                  />
                </ReportBlock>
                <ReportBlock title='By assignee' description='Workload per team member.'>
                  <DataTable
                    columns={[
                      { accessorKey: 'owner', header: 'Team member' },
                      { accessorKey: 'total', header: 'Assigned', ...num },
                      { accessorKey: 'open', header: 'Open drafts', ...num },
                      { accessorKey: 'final', header: 'Final', ...num },
                    ]}
                    data={byOwner}
                    pageSize={20}
                    canExport={canExport}
                    exportConfig={{ filename: 'legal-documents-by-assignee', columns: [{ label: 'Team member', accessor: (r) => r.owner }, { label: 'Assigned', accessor: (r) => r.total }, { label: 'Open drafts', accessor: (r) => r.open }, { label: 'Final', accessor: (r) => r.final }] }}
                  />
                </ReportBlock>
              </div>
            );
          }
          if (tab === 'renewals') {
            const docOf = (r) => query.data.docs.find((d) => d.id === r.documentId);
            const count = (s) => view.renewals.filter((r) => r.derived === s).length;
            return (
              <div className='space-y-8'>
                <div className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
                  <StatCard label='Overdue' value={count('Overdue')} tone='danger' icon={BellRing} />
                  <StatCard label='Due soon' value={count('Due Soon')} tone='warning' icon={BellRing} />
                  <StatCard label='Upcoming' value={count('Upcoming')} icon={BellRing} />
                  <StatCard label='Renewed or completed' value={count('Renewed') + count('Completed')} tone='success' icon={BellRing} />
                </div>
                <ReportBlock title='Renewal pipeline' description='Renewals due from the start of the chosen period onward. All time shows every renewal.'>
                  <DataTable
                    columns={[
                      { id: 'doc', header: 'Document', accessorFn: (r) => docOf(r)?.documentNumber || '' },
                      { id: 'client', header: 'Client', accessorFn: (r) => lookups.clientName(r.clientId) },
                      { accessorKey: 'dueDate', header: 'Due date', cell: ({ getValue }) => formatDate(getValue()) },
                      { id: 'status', header: 'Status', accessorFn: (r) => r.derived, cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
                      { id: 'owner', header: 'Assigned to', accessorFn: (r) => lookups.userName(r.assignedTo) },
                    ]}
                    data={view.renewals}
                    initialSort={{ id: 'dueDate', desc: false }}
                    canExport={canExport}
                    filterDefs={[{ key: 'status', label: 'Status', options: ['Overdue', 'Due Soon', 'Upcoming', 'Snoozed', 'Renewed', 'Completed', 'Cancelled'].map((s) => ({ value: s, label: s })), match: (r, v) => r.derived === v }]}
                    exportConfig={{ filename: 'legal-renewal-pipeline', columns: [{ label: 'Document', accessor: (r) => docOf(r)?.documentNumber }, { label: 'Client', accessor: (r) => lookups.clientName(r.clientId) }, { label: 'Due date', accessor: (r) => r.dueDate }, { label: 'Status', accessor: (r) => r.derived }, { label: 'Assigned to', accessor: (r) => lookups.userName(r.assignedTo) }] }}
                  />
                </ReportBlock>
              </div>
            );
          }
          const recorded = view.fees.reduce((s, f) => s + f.amount, 0);
          const collected = view.fees.filter((f) => f.status === 'Collected').reduce((s, f) => s + (f.collectedAmount || 0), 0);
          const docOfFee = (f) => query.data.docs.find((d) => d.id === f.documentId);
          return (
            <div className='space-y-8'>
              <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
                <StatCard label='Fees recorded' value={formatINR(recorded)} icon={Banknote} />
                <StatCard label='Collected' value={formatINR(collected)} tone='success' icon={Banknote} />
                <StatCard label='Waiting to be collected' value={formatINR(recorded - collected)} tone='warning' icon={Banknote} />
              </div>
              <ReportBlock title='Agreement fees' description='Recorded and collected fees for legal documents.'>
                <DataTable
                  columns={[
                    { id: 'doc', header: 'Document', accessorFn: (f) => docOfFee(f)?.documentNumber || '' },
                    { id: 'client', header: 'Client', accessorFn: (f) => lookups.clientName(f.clientId) },
                    { id: 'mode', header: 'Payment mode', accessorFn: (f) => modeName(f.paymentMode) },
                    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => formatINR(getValue()), meta: { className: 'text-right' } },
                    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
                  ]}
                  data={view.fees}
                  canExport={canExport}
                  filterDefs={[
                    { key: 'status', label: 'Status', options: ['Recorded', 'Collected'].map((s) => ({ value: s, label: s })), match: (f, v) => f.status === v },
                    { key: 'mode', label: 'Payment modes', options: (lookups.settings?.paymentModes || []).map((m) => ({ value: m.id, label: m.name })), match: (f, v) => f.paymentMode === v },
                  ]}
                  exportConfig={{ filename: 'agreement-fees', columns: [{ label: 'Document', accessor: (f) => docOfFee(f)?.documentNumber }, { label: 'Client', accessor: (f) => lookups.clientName(f.clientId) }, { label: 'Payment mode', accessor: (f) => modeName(f.paymentMode) }, { label: 'Amount', accessor: (f) => f.amount }, { label: 'Status', accessor: (f) => f.status }] }}
                />
              </ReportBlock>
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
