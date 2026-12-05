import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import Badge from '@/components/common/Badge';
import { Note } from '@/components/common/States';
import DataTable from '@/components/tables/DataTable';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { auditRepository } from '@/services/repositories';
import { formatDateTime } from '@/utils/format';

const MODULE_TONES = { Legal: 'brand', Taxation: 'info', Billing: 'success', Settings: 'warning', Clients: 'violet' };

export default function AuditLogsPage() {
  const auth = useAuth();
  const lookups = useLookups({ clients: true });
  const { data, loading } = useQuery(() => auditRepository.list(), [auth.user.id]);

  const filterDefs = useMemo(() => {
    const uniq = (key) => [...new Set((data || []).map((r) => r[key]).filter(Boolean))].sort().map((v) => ({ value: v, label: v }));
    return [
      { key: 'module', label: 'Modules', options: uniq('module'), match: (r, v) => r.module === v },
      { key: 'action', label: 'Actions', options: uniq('action'), match: (r, v) => r.action === v },
      { key: 'actor', label: 'People', options: uniq('actorName'), match: (r, v) => r.actorName === v },
    ];
  }, [data]);

  const columns = [
    { accessorKey: 'at', header: 'When', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDateTime(getValue())}</span> },
    { accessorKey: 'actorName', header: 'Who', cell: ({ getValue }) => <span className='whitespace-nowrap'>{getValue()}</span> },
    { accessorKey: 'module', header: 'Module', cell: ({ getValue }) => (getValue() ? <Badge tone={MODULE_TONES[getValue()] || 'neutral'}>{getValue()}</Badge> : null) },
    { accessorKey: 'action', header: 'Action', cell: ({ getValue }) => <span className='whitespace-nowrap font-medium'>{getValue()}</span> },
    {
      id: 'entity',
      header: 'Record',
      accessorFn: (r) => `${r.entityType} ${r.entityLabel}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0 max-w-56'>
          <p className='truncate font-medium'>{r.entityLabel}</p>
          <p className='truncate text-xs text-ink-muted'>{r.entityType}</p>
        </div>
      ),
    },
    {
      id: 'client',
      header: 'Client',
      accessorFn: (r) => (r.clientId ? lookups.clientName(r.clientId) : ''),
      cell: ({ row: { original: r } }) =>
        r.clientId && lookups.clientsById[r.clientId] ? (
          <Link to={`/clients/${r.clientId}`} onClick={(e) => e.stopPropagation()} className='text-brand-700 hover:underline'>
            {lookups.clientName(r.clientId)}
          </Link>
        ) : (
          <span className='text-ink-faint'>None</span>
        ),
    },
    { accessorKey: 'summary', header: 'Details', meta: { className: 'min-w-72 whitespace-normal text-ink-soft' } },
  ];

  return (
    <div data-testid='settings-audit-page'>
      <PageHeader
        title='Audit logs'
        subtitle='Who changed what across Legal, Taxation, Billing and settings.'
        breadcrumbs={[{ label: 'Settings' }, { label: 'Audit Logs' }]}
      />
      <Note tone='info' className='mb-5'>
        This trail is recorded by the backend and is read-only.
      </Note>
      <DataTable
        columns={columns}
        data={data || []}
        loading={loading && !data}
        searchPlaceholder='Search activity'
        filterDefs={filterDefs}
        canExport={auth.can('reports.export')}
        minWidth={1100}
        initialSort={{ id: 'at', desc: true }}
        exportConfig={{
          filename: 'audit-logs',
          columns: [
            { label: 'When', accessor: (r) => formatDateTime(r.at) },
            { label: 'Who', accessor: (r) => r.actorName },
            { label: 'Module', accessor: (r) => r.module },
            { label: 'Action', accessor: (r) => r.action },
            { label: 'Record', accessor: (r) => r.entityLabel },
            { label: 'Details', accessor: (r) => r.summary },
          ],
        }}
      />
    </div>
  );
}
