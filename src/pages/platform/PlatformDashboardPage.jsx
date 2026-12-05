import { Building2, CircleAlert, CircleCheck, Plus, PowerOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import StatCard from '@/components/common/StatCard';
import { Card, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import ActivityFeed from '@/components/common/ActivityFeed';
import QueryBoundary from '@/components/common/QueryBoundary';
import { useQuery } from '@/hooks/useQuery';
import { organisationRepository, platformAuditRepository } from '@/services/repositories';
import { formatDate } from '@/utils/format';

export default function PlatformDashboardPage() {
  const query = useQuery(async () => {
    const [orgs, audit] = await Promise.all([organisationRepository.list(), platformAuditRepository.list()]);
    return { orgs, audit: [...audit].sort((a, b) => (a.at < b.at ? 1 : -1)) };
  });

  return (
    <div data-testid='platform-dashboard'>
      <PageHeader
        title='Platform dashboard'
        subtitle='Onboard organisations, watch provisioning and keep tenants healthy. Business records stay inside each organisation.'
        actions={
          <Button to='/platform/organisations/new' icon={Plus}>
            Create organisation
          </Button>
        }
      />
      <QueryBoundary query={query}>
        {({ orgs, audit }) => {
          const active = orgs.filter((o) => o.status === 'Active').length;
          const inactive = orgs.filter((o) => o.status !== 'Active' && o.provisioningStatus === 'Ready').length;
          const attention = orgs.filter((o) => o.provisioningStatus !== 'Ready');
          return (
            <div className='space-y-6'>
              <div className='grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4'>
                <StatCard label='Organisations' value={orgs.length} hint='Registered on the platform' icon={Building2} to='/platform/organisations' />
                <StatCard label='Active' value={active} hint='Users can sign in' icon={CircleCheck} tone='success' />
                <StatCard label='Deactivated' value={inactive} hint='Sign in blocked, data kept' icon={PowerOff} tone='neutral' />
                <StatCard label='Need attention' value={attention.length} hint='Provisioning pending or failed' icon={CircleAlert} tone={attention.length ? 'danger' : 'success'} />
              </div>
              <div className='grid gap-6 xl:grid-cols-5'>
                <Card className='xl:col-span-2'>
                  <CardHeader title='Provisioning attention' description='Organisations that are not ready to use yet.' />
                  {attention.length === 0 ? (
                    <p className='px-5 py-10 text-center text-sm text-ink-muted'>All organisations are provisioned and ready.</p>
                  ) : (
                    <ul className='divide-y divide-line'>
                      {attention.map((o) => (
                        <li key={o.id} className='flex items-center justify-between gap-3 px-5 py-4'>
                          <div className='min-w-0'>
                            <Link to={`/platform/organisations/${o.id}`} className='block truncate text-sm font-semibold text-ink hover:text-brand-700'>
                              {o.name}
                            </Link>
                            <p className='truncate text-xs text-ink-muted'>
                              {o.code}, created {formatDate(o.createdAt)}
                            </p>
                          </div>
                          <StatusBadge status={o.provisioningStatus} />
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
                <Card className='xl:col-span-3'>
                  <CardHeader
                    title='Recent platform activity'
                    actions={
                      <Button to='/platform/audit' variant='ghost' size='sm'>
                        View all
                      </Button>
                    }
                  />
                  <div className='px-5'>
                    <ActivityFeed entries={audit} limit={6} />
                  </div>
                </Card>
              </div>
            </div>
          );
        }}
      </QueryBoundary>
    </div>
  );
}
