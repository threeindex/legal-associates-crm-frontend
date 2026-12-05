import { Banknote, BellRing, CircleAlert, FilePlus2, Landmark, ReceiptIndianRupee, UserPlus, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import Button from '@/components/common/Button';
import { Card, CardHeader, CardBody } from '@/components/common/Card';
import { StatusBadge } from '@/components/common/Badge';
import MiniTable from '@/components/common/MiniTable';
import ActivityFeed from '@/components/common/ActivityFeed';
import QueryBoundary from '@/components/common/QueryBoundary';
import GettingStartedCard from '@/components/help/GettingStartedCard';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { sharedRepository } from '@/services/repositories';
import { formatDate, formatINR, relativeDays } from '@/utils/format';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function OrgDashboardPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups();
  const showLegal = auth.canAccessModule('legal') && auth.can('legal.renewals.view');
  const showTax = auth.canAccessModule('taxation') && auth.can('taxation.filings.view');
  const showBilling = auth.can('billing.invoices.view');
  const showAudit = auth.can('settings.audit.view');

  // One call. The server applies the user's permissions and scope and sends only the counts and
  // the few rows this page shows, so the full client, renewal, filing and invoice lists are not loaded.
  const query = useQuery(() => sharedRepository.dashboard(), [auth.user.id]);

  const actions = [
    auth.can('parties.create') && { label: 'New client', icon: UserPlus, to: '/clients?new=1' },
    auth.can('legal.documents.create') && auth.canAccessModule('legal') && { label: 'New document', icon: FilePlus2, to: '/legal/documents/new' },
    auth.can('billing.invoices.create') && { label: 'New invoice', icon: ReceiptIndianRupee, to: '/billing/invoices/new' },
  ].filter(Boolean);

  return (
    <div data-testid='org-dashboard'>
      <div data-tour-id='dashboard-header'>
        <PageHeader
          title={`${greeting()}, ${auth.user.name.split(' ')[0]}`}
          subtitle={`${lookups.settings?.profile?.name || 'Your organisation'}. Here is what needs you today.`}
          actions={
            <div data-tour-id='dashboard-actions' className='flex flex-wrap items-center gap-2'>
              {actions.map((a) => (
                <Button
                  key={a.label}
                  variant={a === actions[0] ? 'primary' : 'secondary'}
                  to={a.to}
                  className='h-8 gap-1.5 px-3 text-xs sm:h-10 sm:px-4 sm:text-sm'
                >
                  {/* Icons are dropped on phones so all three quick actions fit on one row. */}
                  <a.icon size={15} className='hidden sm:block' />
                  {a.label}
                </Button>
              ))}
            </div>
          }
        />
      </div>
      <QueryBoundary query={query}>
        {(data) => {
          const activeClients = data.clients?.activeCount ?? 0;
          const renewalDays = data.renewals?.windowDays ?? 30;
          const dueRenewalCount = data.renewals?.dueCount ?? 0;
          const dueRenewals = data.renewals?.items || [];
          const dueFilingCount = data.filings?.dueCount ?? 0;
          const dueFilings = data.filings?.items || [];
          const overdueFilings = data.filings?.overdueCount ?? 0;
          const outstanding = data.invoices?.outstandingTotal ?? 0;
          const lateInvoiceCount = data.invoices?.overdueCount ?? 0;
          const lateInvoices = data.invoices?.pastDueItems || [];
          const activity = data.recentActivity || [];

          return (
            <div className='space-y-6'>
              <GettingStartedCard dashboard={data} />
              <div data-tour-id='dashboard-stats' className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
                <StatCard label='Active clients' value={activeClients} hint='Shared by Legal and Taxation' icon={Users} to='/clients' />
                {showLegal ? <StatCard label='Upcoming Renewals' value={dueRenewalCount} hint={`Overdue or due in ${renewalDays} days`} icon={BellRing} tone={dueRenewalCount ? 'warning' : 'success'} to='/legal/renewals' /> : null}
                {showTax ? <StatCard label='Filings needing action' value={dueFilingCount} hint={overdueFilings ? `${overdueFilings} overdue` : 'None overdue'} icon={Landmark} tone={overdueFilings ? 'danger' : dueFilingCount ? 'warning' : 'success'} to='/taxation/filings' /> : null}
                {showBilling ? <StatCard label='Outstanding' value={formatINR(outstanding)} hint={`${lateInvoiceCount} invoice(s) past due`} icon={Banknote} tone={lateInvoiceCount ? 'danger' : 'info'} to='/billing/invoices' /> : null}
              </div>

              <div className='grid items-start gap-6 xl:grid-cols-2'>
                {showLegal ? (
                  <Card>
                    <CardHeader title='Renewals' description='Legal documents that need a decision.' actions={<Button variant='ghost' size='sm' to='/legal/renewals'>View all</Button>} />
                    <MiniTable
                      rows={dueRenewals}
                      empty='No renewals are due soon.'
                      onRowClick={() => navigate('/legal/renewals')}
                      columns={[
                        { header: 'Client', cell: (r) => <span className='font-semibold'>{r.clientName}</span> },
                        { header: 'Due', cell: (r) => <span className='whitespace-nowrap'>{formatDate(r.dueDate)}</span> },
                        { header: 'Timing', cell: (r) => <span className='whitespace-nowrap text-ink-soft'>{relativeDays(r.dueDate)}</span> },
                        { header: 'Status', cell: (r) => <StatusBadge status={r.derivedStatus} /> },
                      ]}
                    />
                  </Card>
                ) : null}
                {showTax ? (
                  <Card>
                    <CardHeader title='Filings' description='Returns that are late or about to fall due.' actions={<Button variant='ghost' size='sm' to='/taxation/filings'>View all</Button>} />
                    <MiniTable
                      rows={dueFilings}
                      empty='No filings are due soon.'
                      onRowClick={() => navigate('/taxation/filings')}
                      columns={[
                        { header: 'Client', cell: (f) => <span className='font-semibold'>{f.clientName}</span> },
                        { header: 'Filing', cell: (f) => `${f.filingTypeName} ${f.period}` },
                        { header: 'Due', cell: (f) => <span className='whitespace-nowrap'>{formatDate(f.dueDate)}</span> },
                        { header: 'Status', cell: (f) => <StatusBadge status={f.derivedStatus} /> },
                      ]}
                    />
                  </Card>
                ) : null}
                {showBilling ? (
                  <Card>
                    <CardHeader title='Invoices past due' description='Issued invoices with a balance after the due date.' actions={<Button variant='ghost' size='sm' to='/billing/invoices'>View all</Button>} />
                    <MiniTable
                      rows={lateInvoices}
                      empty='No invoices are past due.'
                      onRowClick={(i) => navigate(`/billing/invoices/${i.id}`)}
                      columns={[
                        { header: 'Invoice', cell: (i) => <span className='font-semibold'>{i.number}</span> },
                        { header: 'Client', cell: (i) => i.clientName },
                        { header: 'Due', cell: (i) => <span className='whitespace-nowrap'>{formatDate(i.dueDate)}</span> },
                        { header: 'Balance', cell: (i) => <span className='whitespace-nowrap font-semibold tabular-nums'>{formatINR(i.outstanding)}</span> },
                      ]}
                    />
                  </Card>
                ) : null}
                {showAudit ? (
                  <Card>
                    <CardHeader title='Recent activity' actions={<Button variant='ghost' size='sm' to='/settings/audit'>View all</Button>} />
                    <CardBody>
                      <ActivityFeed entries={activity} />
                    </CardBody>
                  </Card>
                ) : null}
              </div>
              {!showLegal && !showTax && !showBilling && !showAudit ? (
                <Card>
                  <CardBody>
                    <p className='flex items-center gap-2 text-sm text-ink-soft'>
                      <CircleAlert size={16} /> Your role does not include any dashboard sections yet. Open <Link to='/clients' className='font-semibold text-brand-700 hover:underline'>Clients</Link> to start.
                    </p>
                  </CardBody>
                </Card>
              ) : null}
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
