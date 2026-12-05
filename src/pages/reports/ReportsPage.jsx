import { Banknote, Handshake, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Tabs from '@/components/common/Tabs';
import StatCard from '@/components/common/StatCard';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import BarList from '@/components/common/BarList';
import QueryBoundary from '@/components/common/QueryBoundary';
import DataTable from '@/components/tables/DataTable';
import { PeriodSelect, ReportBlock } from '@/components/reports/ReportKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { clientRepository, invoiceRepository } from '@/services/repositories';
import { daysFromToday, formatDate, formatINR } from '@/utils/format';
import { inPeriod } from '@/utils/period';

const num = { meta: { className: 'text-right' }, cell: ({ getValue }) => <span className='tabular-nums'>{getValue()}</span> };
const money = { meta: { className: 'text-right' }, cell: ({ getValue }) => <span className='tabular-nums'>{formatINR(getValue())}</span> };

function bucketOf(dueDate) {
  const late = -daysFromToday(dueDate);
  if (late <= 0) return 'Not yet due';
  if (late <= 30) return '1 to 30 days late';
  if (late <= 60) return '31 to 60 days late';
  return 'More than 60 days late';
}
const BUCKETS = ['Not yet due', '1 to 30 days late', '31 to 60 days late', 'More than 60 days late'];

export default function ReportsPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true, referrals: true });
  const canBilling = auth.can('billing.invoices.view');
  const canExport = auth.can('reports.export');
  const [tab, setTab] = useState(canBilling ? 'receivables' : 'clients');
  const [period, setPeriod] = useState('all');

  const query = useQuery(async () => {
    const [clients, invoices] = await Promise.all([clientRepository.list(), canBilling ? invoiceRepository.listWithTotals() : []]);
    return { clients: auth.scopeClients(clients), invoices: auth.scopeRows(invoices) };
  }, [auth.user.id]);

  const view = useMemo(() => {
    if (!query.data) return null;
    const invoices = query.data.invoices.filter((i) => inPeriod(i.invoiceDate, period));
    return { clients: query.data.clients, invoices, live: invoices.filter((i) => !['Draft', 'Cancelled'].includes(i.displayStatus)) };
  }, [query.data, period]);

  const receivables = useMemo(() => {
    if (!view) return { buckets: [], byClient: [] };
    const open = view.live.filter((i) => i.outstanding > 0);
    const buckets = BUCKETS.map((b) => ({ label: b, value: open.filter((i) => bucketOf(i.dueDate) === b).reduce((s, i) => s + i.outstanding, 0) }));
    const ids = [...new Set(open.map((i) => i.clientId))];
    const byClient = ids
      .map((id) => {
        const list = open.filter((i) => i.clientId === id);
        return { id, name: lookups.clientName(id), invoices: list.length, outstanding: list.reduce((s, i) => s + i.outstanding, 0), oldest: list.map((i) => i.dueDate).sort()[0] };
      })
      .sort((a, b) => b.outstanding - a.outstanding);
    return { buckets, byClient };
  }, [view, lookups]);

  const clientRevenue = useMemo(() => {
    if (!view) return [];
    return view.clients
      .map((c) => {
        const list = view.live.filter((i) => i.clientId === c.id);
        return { id: c.id, name: c.name, type: c.type, referral: c.referralId ? lookups.referralsById[c.referralId]?.name || '' : '', invoiced: list.reduce((s, i) => s + i.total, 0), collected: list.reduce((s, i) => s + i.paid, 0) };
      })
      .sort((a, b) => b.invoiced - a.invoiced);
  }, [view, lookups]);

  const referrals = useMemo(() => {
    if (!view) return [];
    return lookups.referrals
      .map((r) => {
        const ids = new Set(view.clients.filter((c) => c.referralId === r.id).map((c) => c.id));
        const list = view.live.filter((i) => ids.has(i.clientId));
        return { id: r.id, name: r.name, type: r.type, clients: ids.size, invoiced: list.reduce((s, i) => s + i.total, 0), collected: list.reduce((s, i) => s + i.paid, 0) };
      })
      .filter((r) => r.clients)
      .sort((a, b) => b.clients - a.clients || b.invoiced - a.invoiced);
  }, [view, lookups]);

  const byType = useMemo(() => {
    if (!view) return [];
    const types = [...new Set(view.clients.map((c) => c.type))];
    return types.map((t) => ({ label: t, value: view.clients.filter((c) => c.type === t).length })).sort((a, b) => b.value - a.value);
  }, [view]);

  const byBranch = useMemo(() => (view ? lookups.branches.map((b) => ({ label: b.name, value: view.clients.filter((c) => c.branchId === b.id).length })).filter((x) => x.value) : []), [view, lookups.branches]);

  const totalOpen = receivables.buckets.reduce((s, b) => s + b.value, 0);

  return (
    <div data-testid='reports-page'>
      <PageHeader
        title='Reports'
        subtitle='Receivables, client revenue and referral performance across the organisation. Department reports live under Legal and Taxation.'
        actions={canBilling ? <PeriodSelect value={period} onChange={setPeriod} label='Invoices from' /> : null}
      />
      <Tabs
        className='mb-6'
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'receivables', label: 'Receivables', icon: Banknote, hidden: !canBilling },
          { id: 'revenue', label: 'Client revenue', icon: Users, hidden: !canBilling },
          { id: 'referrals', label: 'Referrals', icon: Handshake },
          { id: 'clients', label: 'Client mix', icon: Users },
        ]}
      />
      <QueryBoundary query={query}>
        {() => {
          if (!view) return null;
          return (
            <div className='space-y-8'>
              {tab === 'receivables' ? (
                <>
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
                    <StatCard label='Outstanding' value={formatINR(totalOpen)} icon={Banknote} tone='info' />
                    <StatCard label='Late' value={formatINR(totalOpen - (receivables.buckets[0]?.value || 0))} hint='Past the due date' icon={Banknote} tone='danger' />
                    <StatCard label='Clients with a balance' value={receivables.byClient.length} icon={Users} tone='warning' />
                  </div>
                  <div className='grid gap-6 xl:grid-cols-3'>
                    <Card>
                      <CardHeader title='Receivables by age' description='Outstanding balance on issued invoices.' />
                      <CardBody>
                        <BarList items={receivables.buckets.map((b, i) => ({ ...b, display: formatINR(b.value), tone: i === 0 ? 'brand' : i === 1 ? 'warning' : 'danger' }))} />
                      </CardBody>
                    </Card>
                    <div className='xl:col-span-2'>
                      <ReportBlock title='Outstanding by client' description='Largest balances first.'>
                        <DataTable
                          columns={[
                            { accessorKey: 'name', header: 'Client', cell: ({ row: { original: r } }) => <Link to={`/clients/${r.id}`} onClick={(e) => e.stopPropagation()} className='font-semibold text-brand-700 hover:underline'>{r.name}</Link> },
                            { accessorKey: 'invoices', header: 'Invoices', ...num },
                            { accessorKey: 'oldest', header: 'Oldest due date', cell: ({ getValue }) => formatDate(getValue()) },
                            { accessorKey: 'outstanding', header: 'Outstanding', ...money },
                          ]}
                          data={receivables.byClient}
                          pageSize={8}
                          canExport={canExport}
                          exportConfig={{ filename: 'receivables-by-client', columns: [{ label: 'Client', accessor: (r) => r.name }, { label: 'Open invoices', accessor: (r) => r.invoices }, { label: 'Oldest due date', accessor: (r) => r.oldest }, { label: 'Outstanding', accessor: (r) => r.outstanding }] }}
                        />
                      </ReportBlock>
                    </div>
                  </div>
                </>
              ) : null}

              {tab === 'revenue' ? (
                <ReportBlock title='Revenue by client' description='Invoiced and collected amounts for issued invoices in the chosen period.'>
                  <DataTable
                    columns={[
                      { accessorKey: 'name', header: 'Client' },
                      { accessorKey: 'type', header: 'Type' },
                      { accessorKey: 'referral', header: 'Referred by', cell: ({ getValue }) => getValue() || <span className='text-ink-faint'>Direct</span> },
                      { accessorKey: 'invoiced', header: 'Invoiced', ...money },
                      { accessorKey: 'collected', header: 'Collected', ...money },
                    ]}
                    data={clientRevenue.filter((c) => c.invoiced > 0)}
                    searchPlaceholder='Search clients'
                    canExport={canExport}
                    exportConfig={{ filename: 'revenue-by-client', columns: [{ label: 'Client', accessor: (r) => r.name }, { label: 'Type', accessor: (r) => r.type }, { label: 'Referred by', accessor: (r) => r.referral }, { label: 'Invoiced', accessor: (r) => r.invoiced }, { label: 'Collected', accessor: (r) => r.collected }] }}
                  />
                </ReportBlock>
              ) : null}

              {tab === 'referrals' ? (
                <ReportBlock title='Referral performance' description={canBilling ? 'Clients brought in and the billing they generated.' : 'Clients brought in by each referral.'}>
                  <DataTable
                    columns={[
                      { accessorKey: 'name', header: 'Referral', cell: ({ row: { original: r } }) => <Link to={`/referrals/${r.id}`} onClick={(e) => e.stopPropagation()} className='font-semibold text-brand-700 hover:underline'>{r.name}</Link> },
                      { accessorKey: 'type', header: 'Type' },
                      { accessorKey: 'clients', header: 'Clients', ...num },
                      ...(canBilling ? [{ accessorKey: 'invoiced', header: 'Invoiced', ...money }, { accessorKey: 'collected', header: 'Collected', ...money }] : []),
                    ]}
                    data={referrals}
                    canExport={canExport}
                    exportConfig={{ filename: 'referral-performance', columns: [{ label: 'Referral', accessor: (r) => r.name }, { label: 'Type', accessor: (r) => r.type }, { label: 'Clients', accessor: (r) => r.clients }, ...(canBilling ? [{ label: 'Invoiced', accessor: (r) => r.invoiced }, { label: 'Collected', accessor: (r) => r.collected }] : [])] }}
                  />
                </ReportBlock>
              ) : null}

              {tab === 'clients' ? (
                <div className='grid gap-6 lg:grid-cols-2'>
                  <Card>
                    <CardHeader title='Clients by type' description={`${view.clients.length} client(s) you can see`} />
                    <CardBody>
                      <BarList items={byType} />
                    </CardBody>
                  </Card>
                  <Card>
                    <CardHeader title='Clients by branch' />
                    <CardBody>
                      <BarList items={byBranch} tone='info' />
                    </CardBody>
                  </Card>
                </div>
              ) : null}
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
