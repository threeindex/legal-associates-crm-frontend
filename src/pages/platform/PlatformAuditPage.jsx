import { useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Badge from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import { useQuery } from '@/hooks/useQuery';
import { platformAuditRepository } from '@/services/repositories';
import { formatDateTime } from '@/utils/format';

export default function PlatformAuditPage() {
  const { data, loading } = useQuery(async () => {
    const rows = await platformAuditRepository.list();
    return [...rows].sort((a, b) => (a.at < b.at ? 1 : -1));
  });

  const filterDefs = useMemo(() => {
    const uniq = (key) => [...new Set((data || []).map((r) => r[key]).filter(Boolean))].map((v) => ({ value: v, label: v }));
    return [
      { key: 'action', label: 'Actions', options: uniq('action'), match: (r, v) => r.action === v },
      { key: 'actor', label: 'People', options: uniq('actorName'), match: (r, v) => r.actorName === v },
    ];
  }, [data]);

  const columns = [
    { accessorKey: 'at', header: 'When', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDateTime(getValue())}</span> },
    { accessorKey: 'actorName', header: 'Who' },
    { accessorKey: 'action', header: 'Action', cell: ({ getValue }) => <Badge tone='brand'>{getValue()}</Badge> },
    {
      id: 'entity',
      header: 'Subject',
      accessorFn: (r) => `${r.entityType} ${r.entityLabel}`,
      cell: ({ row: { original: r } }) => (
        <div className='min-w-0'>
          <p className='truncate font-medium'>{r.entityLabel}</p>
          <p className='text-xs text-ink-muted'>{r.entityType}</p>
        </div>
      ),
    },
    { accessorKey: 'summary', header: 'Details', meta: { className: 'min-w-72 whitespace-normal text-ink-soft' } },
  ];

  return (
    <div data-testid='platform-audit-page'>
      <PageHeader title='Platform audit logs' subtitle='Who changed what on the platform. This is a demo trail kept in your browser, not a tamper proof record.' />
      <DataTable
        columns={columns}
        data={data || []}
        loading={loading && !data}
        searchPlaceholder='Search activity'
        filterDefs={filterDefs}
        minWidth={900}
        initialSort={{ id: 'at', desc: true }}
        exportConfig={{
          filename: 'platform-audit',
          columns: [
            { label: 'When', accessor: (r) => formatDateTime(r.at) },
            { label: 'Who', accessor: (r) => r.actorName },
            { label: 'Action', accessor: (r) => r.action },
            { label: 'Subject', accessor: (r) => r.entityLabel },
            { label: 'Details', accessor: (r) => r.summary },
          ],
        }}
      />
    </div>
  );
}
