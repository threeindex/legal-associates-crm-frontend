import { Pencil, Receipt, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader, DetailList } from '@/components/common/Card';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import StatCard from '@/components/common/StatCard';
import MiniTable from '@/components/common/MiniTable';
import QueryBoundary from '@/components/common/QueryBoundary';
import { NotFoundState } from '@/components/common/States';
import ReferralFormModal from '@/components/clients/ReferralFormModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { invoiceRepository, referralRepository } from '@/services/repositories';
import { formatDate, formatINR } from '@/utils/format';

export default function ReferralDetailPage() {
  const { id } = useParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true });
  const [editing, setEditing] = useState(false);

  const query = useQuery(async () => {
    const [referral, invoices] = await Promise.all([
      referralRepository.getById(id),
      auth.can('billing.invoices.view') ? invoiceRepository.listWithTotals() : [],
    ]);
    return { referral, invoices };
  }, [id]);

  return (
    <QueryBoundary query={query}>
      {({ referral, invoices }) => {
        if (!referral) return <NotFoundState title='Referral not found' backTo='/referrals' backLabel='Back to referrals' />;
        const referred = auth.scopeClients(lookups.clients).filter((c) => c.referralId === id);
        const ids = new Set(referred.map((c) => c.id));
        const billed = invoices.filter((i) => ids.has(i.clientId) && i.displayStatus !== 'Cancelled' && i.status !== 'Draft');
        const revenue = billed.reduce((s, i) => s + i.total, 0);
        return (
          <>
            <PageHeader
              compact
              title={referral.name}
              breadcrumbs={[{ label: 'Referrals', to: '/referrals' }, { label: referral.name }]}
              meta={<StatusBadge status={referral.status} />}
              subtitle={`${referral.type}. ${referral.mobile}`}
              actions={
                auth.can('referrals.edit') ? (
                  <Button variant='secondary' icon={Pencil} onClick={() => setEditing(true)}>
                    Edit
                  </Button>
                ) : null
              }
            />
            <div className='mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
              <StatCard label='Clients referred' value={referred.length} icon={Users} />
              <StatCard label='Active clients' value={referred.filter((c) => c.status === 'Active').length} icon={Users} tone='success' />
              {auth.can('billing.invoices.view') ? <StatCard label='Billed to referred clients' value={formatINR(revenue)} hint='Issued invoices, including tax' icon={Receipt} tone='info' /> : null}
            </div>
            <div className='grid gap-6 xl:grid-cols-3'>
              <Card className='xl:col-span-1'>
                <CardHeader title='Details' />
                <CardBody>
                  <DetailList
                    columns={1}
                    items={[
                      { label: 'Type', value: <Badge tone='brand'>{referral.type}</Badge> },
                      { label: 'Mobile', value: referral.mobile },
                      { label: 'Added', value: formatDate(referral.createdAt) },
                      { label: 'Notes', value: referral.notes },
                    ]}
                  />
                </CardBody>
              </Card>
              <Card className='xl:col-span-2'>
                <CardHeader title='Clients from this referral' />
                <MiniTable
                  rows={referred}
                  empty='No clients are linked to this referral yet.'
                  onRowClick={(c) => navigate(`/clients/${c.id}`)}
                  columns={[
                    { header: 'Client', cell: (c) => <span className='font-semibold'>{c.name}</span> },
                    { header: 'Type', cell: (c) => c.type },
                    { header: 'City', cell: (c) => c.city },
                    { header: 'Since', cell: (c) => formatDate(c.createdAt) },
                    { header: 'Status', cell: (c) => <StatusBadge status={c.status} /> },
                  ]}
                />
              </Card>
            </div>
            <ReferralFormModal open={editing} referral={referral} onClose={() => setEditing(false)} />
          </>
        );
      }}
    </QueryBoundary>
  );
}
