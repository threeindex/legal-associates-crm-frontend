import { Archive, Eye, FilePlus2, Pencil, UserCog } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import AssignDocumentModal from '@/components/legal/AssignDocumentModal';
import CategoryRail from '@/components/legal/CategoryRail';
import SplitWorkspace from '@/components/layout/SplitWorkspace';
import { EmptyState } from '@/components/common/States';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { documentRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { cn } from '@/utils/cn';
import { DOCUMENT_STATUSES } from '@/utils/status';
import { formatDate } from '@/utils/format';

export default function DocumentsPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const lookups = useLookups({ clients: true });
  const { data, loading } = useQuery(() => documentRepository.list(), [auth.user.id]);
  const [assigning, setAssigning] = useState(null);
  const [archiving, setArchiving] = useState(null);
  const [categoryId, setCategoryId] = useState(params.get('category') || '');
  const statusFilter = params.get('status') || '';

  const rows = useMemo(() => auth.scopeRows(data || []), [auth, data]);

  const countsByCategory = useMemo(() => {
    const map = {};
    rows.forEach((d) => {
      map[d.categoryId] = (map[d.categoryId] || 0) + 1;
    });
    return map;
  }, [rows]);

  const categoryRows = useMemo(() => (categoryId ? rows.filter((d) => d.categoryId === categoryId) : rows), [rows, categoryId]);

  const statusCounts = useMemo(() => {
    const map = {};
    categoryRows.forEach((d) => {
      map[d.status] = (map[d.status] || 0) + 1;
    });
    return map;
  }, [categoryRows]);

  const visibleRows = useMemo(
    () => (statusFilter ? categoryRows.filter((d) => d.status === statusFilter) : categoryRows),
    [categoryRows, statusFilter]
  );

  const setStatus = (next) => {
    const nextParams = new URLSearchParams(params);
    if (next) nextParams.set('status', next);
    else nextParams.delete('status');
    setParams(nextParams, { replace: true });
  };

  const selectedCategory = categoryId ? lookups.categoriesById[categoryId] : null;

  const columns = [
    { accessorKey: 'documentNumber', header: 'Number', cell: ({ getValue }) => <span className='whitespace-nowrap font-semibold text-ink'>{getValue()}</span> },
    {
      id: 'title',
      header: 'Document',
      accessorFn: (d) => `${d.title} ${lookups.clientName(d.clientId)}`,
      cell: ({ row: { original: d } }) => (
        <div className='min-w-0 max-w-xs'>
          <p className='truncate font-medium text-ink'>{d.title}</p>
          <p className='truncate text-xs text-ink-muted'>{lookups.clientName(d.clientId)}</p>
        </div>
      ),
    },
    ...(!categoryId ? [{ id: 'category', header: 'Category', accessorFn: (d) => lookups.categoriesById[d.categoryId]?.name || '' }] : []),
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'renewal',
      header: 'Renewal',
      accessorFn: (d) => d.renewalDate || '',
      cell: ({ row: { original: d } }) => <span className='whitespace-nowrap text-ink-soft'>{d.renewalDate ? formatDate(d.renewalDate) : 'Not applicable'}</span>,
    },
    { id: 'owner', header: 'Assigned to', accessorFn: (d) => lookups.userName(d.assignedTo) },
    { accessorKey: 'updatedAt', header: 'Updated', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
  ];

  const editable = (d) => ['Draft', 'Under Review'].includes(d.status);

  const header = (
    <div className='flex min-h-[87px] flex-col justify-between px-4 py-3 sm:px-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <h1 className='text-lg font-bold leading-tight tracking-tight text-ink'>{selectedCategory ? selectedCategory.name : 'All Documents'}</h1>
          <Badge tone='brand'>
            {visibleRows.length} {visibleRows.length === 1 ? 'Document' : 'Documents'}
          </Badge>
        </div>
        {auth.can('legal.documents.create') ? (
          <Button size='sm' data-testid='documents-new' data-tour-id='documents-new' icon={FilePlus2} to='/legal/documents/new'>
            New document
          </Button>
        ) : null}
      </div>

      <div className='no-scrollbar mt-2 flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:mt-0 sm:flex-wrap sm:overflow-visible sm:pb-0'>
        <button
          type='button'
          onClick={() => setStatus('')}
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
            !statusFilter ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft hover:bg-slate-200/70'
          )}
        >
          All
          <span className={cn('text-[11px]', !statusFilter ? 'text-white/80' : 'text-ink-muted')}>{categoryRows.length}</span>
        </button>
        {DOCUMENT_STATUSES.map((s) => {
          const count = statusCounts[s] || 0;
          const active = statusFilter === s;
          if (!count && !active) return null;
          return (
            <button
              key={s}
              type='button'
              onClick={() => setStatus(active ? '' : s)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                active ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft hover:bg-slate-200/70'
              )}
            >
              {s}
              <span className={cn('text-[11px]', active ? 'text-white/80' : 'text-ink-muted')}>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div data-testid='documents-page' data-tour-id='documents-page'>
      <SplitWorkspace
        breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Documents' }]}
        rail={
          <CategoryRail
            categories={lookups.categories}
            countsByCategory={countsByCategory}
            totalCount={rows.length}
            selectedId={categoryId}
            onSelect={setCategoryId}
            allLabel='All Documents'
          />
        }
        railTitle='Categories'
        railWidth='lg:w-[260px]'
        header={header}
      >
        <DataTable
          columns={columns}
          data={visibleRows}
          loading={loading && !data}
          searchPlaceholder='Search by number, title or client'
          onRowClick={(d) => navigate(`/legal/documents/${d.id}`)}
          canExport={auth.can('legal.documents.export')}
          minWidth={860}
          initialSort={{ id: 'updatedAt', desc: true }}
          filterDefs={[
            {
              key: 'owner',
              label: 'Owners',
              options: lookups.users.filter((u) => u.status === 'Active').map((u) => ({ value: u.id, label: u.name })),
              match: (d, v) => d.assignedTo === v,
            },
          ]}
          empty={
            <EmptyState
              title='No documents found'
              description={categoryId || statusFilter ? 'Try clearing the selected category or status filter.' : 'Create the first document from a published template.'}
              helpTo='/help/legal-documents'
              helpLabel='Learn how legal documents work'
              action={
                auth.can('legal.documents.create') ? (
                  <Button icon={FilePlus2} to='/legal/documents/new'>
                    New document
                  </Button>
                ) : null
              }
            />
          }
          rowActions={(d) => [
            { label: 'Open', icon: Eye, onClick: () => navigate(`/legal/documents/${d.id}`) },
            { label: 'Edit draft', icon: Pencil, hidden: !editable(d) || !auth.can('legal.documents.edit'), onClick: () => navigate(`/legal/documents/${d.id}/edit`) },
            { label: 'Reassign', icon: UserCog, hidden: !auth.can('legal.documents.assign'), onClick: () => setAssigning(d) },
            { label: 'Archive', icon: Archive, danger: true, hidden: d.status !== 'Final' || !auth.can('legal.documents.archive'), onClick: () => setArchiving(d) },
          ]}
          exportConfig={{
            filename: 'legal-documents',
            columns: [
              { label: 'Number', accessor: (d) => d.documentNumber },
              { label: 'Title', accessor: (d) => d.title },
              { label: 'Client', accessor: (d) => lookups.clientName(d.clientId) },
              { label: 'Category', accessor: (d) => lookups.categoriesById[d.categoryId]?.name },
              { label: 'Status', accessor: (d) => d.status },
              { label: 'Renewal date', accessor: (d) => d.renewalDate || '' },
              { label: 'Assigned to', accessor: (d) => lookups.userName(d.assignedTo) },
            ],
          }}
        />
      </SplitWorkspace>
      <AssignDocumentModal document={assigning} users={lookups.users} onClose={() => setAssigning(null)} />
      <ConfirmDialog
        open={!!archiving}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.documentNumber}?`}
        description='Archived documents leave the working list and their renewal reminders stop. Version history is kept.'
        confirmLabel='Archive document'
        onConfirm={() => attempt(() => documentRepository.transition(archiving.id, 'Archived'), 'Document archived', archiving.documentNumber)}
      />
    </div>
  );
}
