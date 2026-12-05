import { Archive, ArchiveRestore, Eye, Handshake, Pencil, Plus, Trophy, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import StatCard from '@/components/common/StatCard';
import DataTable from '@/components/tables/DataTable';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import ReferralFormModal from '@/components/clients/ReferralFormModal';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { referralRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { REFERRAL_TYPES } from '@/utils/constants';

export default function ReferralsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ clients: true, referrals: true });
  const [editor, setEditor] = useState({ open: false, referral: null });
  const [archiving, setArchiving] = useState(null);

  const counts = useMemo(() => {
    const map = {};
    lookups.clients.forEach((c) => {
      if (c.referralId) map[c.referralId] = (map[c.referralId] || 0) + 1;
    });
    return map;
  }, [lookups.clients]);

  const rows = lookups.referrals;
  const top = [...rows].sort((a, b) => (counts[b.id] || 0) - (counts[a.id] || 0))[0];

  const columns = [
    {
      id: 'name',
      header: 'Referral',
      accessorFn: (r) => `${r.name} ${r.mobile}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0'>
          <p className='truncate font-semibold text-ink'>{r.name}</p>
          <p className='text-xs text-ink-muted'>{r.mobile}</p>
        </div>
      ),
    },
    { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <Badge tone='brand'>{getValue()}</Badge> },
    { id: 'clients', header: 'Clients referred', accessorFn: (r) => counts[r.id] || 0, meta: { className: 'text-right' } },
    { accessorKey: 'notes', header: 'Notes', meta: { className: 'max-w-xs truncate text-ink-soft' } },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='referrals-page'>
      <PageHeader
        title='Referrals'
        subtitle='Track who brings you work. Referrals are a separate master, linked to clients through the Referred by field.'
        actions={
          auth.can('referrals.create') ? (
            <Button data-testid='referrals-new' icon={Plus} onClick={() => setEditor({ open: true, referral: null })}>
              Add referral
            </Button>
          ) : null
        }
      />
      <div className='mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1'>
        <StatCard label='Referral sources' value={rows.filter((r) => r.status === 'Active').length} hint='Active' icon={Handshake} />
        <StatCard label='Referred clients' value={Object.values(counts).reduce((a, b) => a + b, 0)} hint='Across all sources' icon={Users} tone='info' />
        <StatCard label='Top source' value={top ? top.name : 'None'} hint={top ? `${counts[top.id] || 0} clients` : undefined} icon={Trophy} tone='warning' />
      </div>
      <DataTable
        columns={columns}
        data={rows}
        loading={lookups.loading}
        searchPlaceholder='Search by name or mobile'
        onRowClick={(r) => navigate(`/referrals/${r.id}`)}
        canExport={auth.can('referrals.export')}
        filterDefs={[
          { key: 'type', label: 'Types', options: REFERRAL_TYPES.map((t) => ({ value: t, label: t })), match: (r, v) => r.type === v },
          { key: 'status', label: 'Status', options: [{ value: 'Active', label: 'Active' }, { value: 'Archived', label: 'Archived' }], match: (r, v) => r.status === v },
        ]}
        rowActions={(r) => [
          { label: 'View', icon: Eye, onClick: () => navigate(`/referrals/${r.id}`) },
          { label: 'Edit', icon: Pencil, hidden: !auth.can('referrals.edit'), onClick: () => setEditor({ open: true, referral: r }) },
          { label: 'Archive', icon: Archive, danger: true, hidden: !auth.can('referrals.archive') || r.status !== 'Active', onClick: () => setArchiving(r) },
          { label: 'Restore', icon: ArchiveRestore, hidden: !auth.can('referrals.archive') || r.status === 'Active', onClick: () => attempt(() => referralRepository.restore(r.id), 'Referral restored') },
        ]}
        exportConfig={{
          filename: 'referrals',
          columns: [
            { label: 'Name', accessor: (r) => r.name },
            { label: 'Mobile', accessor: (r) => r.mobile },
            { label: 'Type', accessor: (r) => r.type },
            { label: 'Clients referred', accessor: (r) => counts[r.id] || 0 },
            { label: 'Status', accessor: (r) => r.status },
          ],
        }}
      />
      <ReferralFormModal open={editor.open} referral={editor.referral} onClose={() => setEditor({ open: false, referral: null })} />
      <ConfirmDialog
        open={!!archiving}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        description='Existing clients keep their link to this referral. It will no longer be offered when adding new clients.'
        confirmLabel='Archive'
        onConfirm={() => attempt(() => referralRepository.archive(archiving.id), 'Referral archived')}
      />
    </div>
  );
}
