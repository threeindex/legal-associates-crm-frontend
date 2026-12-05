import { Eye, LockKeyhole, Play, Plus, PowerOff, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import { StatusConfirm } from './organisationActions';
import { useOrganisationActions } from './useOrganisationActions';
import { useQuery } from '@/hooks/useQuery';
import { organisationRepository } from '@/services/repositories';
import { formatDate } from '@/utils/format';

export default function OrganisationsPage() {
  const navigate = useNavigate();
  const { data, loading } = useQuery(() => organisationRepository.list());
  const { confirm, setConfirm, retry, resetPassword } = useOrganisationActions();

  const columns = [
    {
      id: 'name',
      header: 'Organisation',
      accessorFn: (r) => `${r.name} ${r.code} ${r.city}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0'>
          <p className='truncate font-semibold text-ink'>{r.name}</p>
          <p className='text-xs text-ink-muted'>
            {r.code}, {r.city}, {r.state}
          </p>
        </div>
      ),
    },
    {
      id: 'admin',
      header: 'OrgAdmin',
      accessorFn: (r) => `${r.orgAdminName} ${r.orgAdminEmail}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0'>
          <p className='truncate'>{r.orgAdminName}</p>
          <p className='truncate text-xs text-ink-muted'>{r.orgAdminEmail}</p>
        </div>
      ),
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'provisioningStatus', header: 'Provisioning', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'userCount', header: 'Users', meta: { className: 'text-right' } },
    { accessorKey: 'createdAt', header: 'Created', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
  ];

  return (
    <div data-testid='organisations-page'>
      <PageHeader
        title='Organisations'
        subtitle='Every organisation has its own isolated database. Deactivating one blocks access without deleting anything.'
        actions={
          <Button data-testid='organisations-new' to='/platform/organisations/new' icon={Plus}>
            Create organisation
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={data || []}
        loading={loading && !data}
        searchPlaceholder='Search by name, code, city or administrator'
        onRowClick={(r) => navigate(`/platform/organisations/${r.id}`)}
        filterDefs={[
          { key: 'status', label: 'Status', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }], match: (r, v) => r.status === v },
          {
            key: 'prov',
            label: 'Provisioning',
            options: ['Ready', 'Provisioning', 'Failed'].map((v) => ({ value: v, label: v })),
            match: (r, v) => r.provisioningStatus === v,
          },
        ]}
        rowActions={(r) => [
          { label: 'View details', icon: Eye, onClick: () => navigate(`/platform/organisations/${r.id}`) },
          { label: 'Retry provisioning', icon: RefreshCw, hidden: r.provisioningStatus === 'Ready', onClick: () => retry(r) },
          { label: 'Activate', icon: Play, hidden: r.status === 'Active', disabled: r.provisioningStatus !== 'Ready', disabledReason: 'Provision the database first', onClick: () => setConfirm({ org: r, next: 'Active' }) },
          { label: 'Deactivate', icon: PowerOff, danger: true, hidden: r.status !== 'Active', onClick: () => setConfirm({ org: r, next: 'Inactive' }) },
          { label: 'Reset OrgAdmin password', icon: LockKeyhole, hidden: r.provisioningStatus !== 'Ready', onClick: () => resetPassword(r) },
        ]}
        exportConfig={{
          filename: 'organisations',
          columns: [
            { label: 'Organisation', accessor: (r) => r.name },
            { label: 'Code', accessor: (r) => r.code },
            { label: 'OrgAdmin', accessor: (r) => r.orgAdminName },
            { label: 'Email', accessor: (r) => r.orgAdminEmail },
            { label: 'Status', accessor: (r) => r.status },
            { label: 'Provisioning', accessor: (r) => r.provisioningStatus },
          ],
        }}
      />
      <StatusConfirm confirm={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
