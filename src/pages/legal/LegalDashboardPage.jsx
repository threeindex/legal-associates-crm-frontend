import { BadgeCheck, BellRing, FilePen, FilePlus2, Hourglass, Scale, Wallet } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import { Card, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import MiniTable from '@/components/common/MiniTable';
import BarList from '@/components/common/BarList';
import QueryBoundary from '@/components/common/QueryBoundary';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { categoryRepository, documentRepository, feeRepository, renewalRepository } from '@/services/repositories';
import { deriveRenewalStatus } from '@/utils/status';
import { formatDate, formatINR, relativeDays } from '@/utils/format';

export default function LegalDashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const windowDays = lookups.settings?.reminders?.dashboardWindowDays || 30;

  const query = useQuery(async () => {
    const [docs, renewals, fees, categories] = await Promise.all([
      auth.can('legal.documents.view') ? documentRepository.list() : [],
      auth.can('legal.renewals.view') ? renewalRepository.list() : [],
      auth.can('billing.agreement_fees.view') ? feeRepository.list() : [],
      categoryRepository.list(),
    ]);
    return { docs: auth.scopeRows(docs), renewals: auth.scopeRows(renewals), fees, categories };
  }, [auth.user.id]);

  return (
    <div data-testid='legal-dashboard' data-tour-id='legal-dashboard'>
      <PageHeader
        title='Legal dashboard'
        subtitle='Documents in progress, renewals that need a call and agreement fees waiting to be collected.'
        actions={
          auth.can('legal.documents.create') ? (
            <Button data-tour-id='legal-dashboard-new' icon={FilePlus2} to='/legal/documents/new'>
              New document
            </Button>
          ) : null
        }
      />
      <QueryBoundary query={query}>
        {({ docs, renewals, fees, categories }) => {
          const ids = new Set(docs.map((d) => d.id));
          const myFees = fees.filter((f) => ids.has(f.documentId));
          const count = (status) => docs.filter((d) => d.status === status).length;
          const open = renewals
            .map((r) => ({ ...r, derived: deriveRenewalStatus(r, windowDays) }))
            .filter((r) => ['Overdue', 'Due Soon'].includes(r.derived))
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
          const uncollected = myFees.filter((f) => f.status === 'Recorded');
          const mine = docs.filter((d) => d.assignedTo === auth.user.id && ['Draft', 'Under Review'].includes(d.status));
          const byCategory = categories
            .map((c) => ({ label: c.name, value: docs.filter((d) => d.categoryId === c.id && !['Cancelled', 'Archived'].includes(d.status)).length }))
            .filter((x) => x.value)
            .sort((a, b) => b.value - a.value);
          const docOf = (r) => docs.find((d) => d.id === r.documentId);
          return (
            <div className='space-y-6'>
              <div data-tour-id='legal-dashboard-stats' className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
                <StatCard label='Drafts' value={count('Draft')} hint='Still being written' icon={FilePen} to='/legal/documents?status=Draft' />
                <StatCard label='Under review' value={count('Under Review')} hint='Waiting for approval' icon={Hourglass} tone='warning' to='/legal/documents?status=Under+Review' />
                <StatCard label='Upcoming Renewals' value={open.length} hint={`Overdue or due in ${windowDays} days`} icon={BellRing} tone={open.length ? 'danger' : 'success'} to='/legal/renewals' />
                {auth.can('billing.agreement_fees.view') ? (
                  <StatCard label='Fees not collected' value={formatINR(uncollected.reduce((s, f) => s + f.amount, 0))} hint={`${uncollected.length} agreement fee(s)`} icon={Wallet} tone='info' to='/billing/agreement-fees' />
                ) : (
                  <StatCard label='Final documents' value={count('Final')} icon={BadgeCheck} tone='success' to='/legal/documents?status=Final' />
                )}
              </div>

              <div className='grid gap-6 xl:grid-cols-5'>
                <Card className='xl:col-span-3'>
                  <CardHeader
                    title='Renewals that need attention'
                    description='Overdue and coming up soon.'
                    actions={
                      <Button variant='ghost' size='sm' to='/legal/renewals'>
                        View all
                      </Button>
                    }
                  />
                  <MiniTable
                    rows={open.slice(0, 6)}
                    empty='No renewals are due soon.'
                    onRowClick={() => navigate('/legal/renewals')}
                    columns={[
                      { header: 'Document', cell: (r) => <span className='font-semibold'>{docOf(r)?.documentNumber}</span> },
                      { header: 'Client', cell: (r) => lookups.clientName(r.clientId) },
                      { header: 'Due', cell: (r) => <span className='whitespace-nowrap'>{formatDate(r.dueDate)}</span> },
                      { header: 'Timing', cell: (r) => <span className='whitespace-nowrap text-ink-soft'>{relativeDays(r.dueDate)}</span> },
                      { header: 'Status', cell: (r) => <StatusBadge status={r.derived} /> },
                    ]}
                  />
                </Card>
                <Card className='xl:col-span-2'>
                  <CardHeader title='Documents by category' description='Active documents only.' />
                  <div className='p-5'>
                    <BarList items={byCategory} />
                  </div>
                </Card>
              </div>

              <Card>
                <CardHeader title='My work in progress' description='Drafts and reviews assigned to you.' actions={<Scale className='text-ink-faint' size={18} />} />
                <MiniTable
                  rows={mine}
                  empty='Nothing assigned to you right now.'
                  onRowClick={(d) => navigate(`/legal/documents/${d.id}`)}
                  columns={[
                    { header: 'Number', cell: (d) => <span className='font-semibold'>{d.documentNumber}</span> },
                    { header: 'Title', cell: (d) => d.title },
                    { header: 'Client', cell: (d) => lookups.clientName(d.clientId) },
                    { header: 'Status', cell: (d) => <StatusBadge status={d.status} /> },
                    { header: 'Updated', cell: (d) => formatDate(d.updatedAt) },
                  ]}
                />
              </Card>
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
