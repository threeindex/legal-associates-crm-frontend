import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import DataTable from '@/components/tables/DataTable';
import ConfirmDialog from '@/components/dialogs/ConfirmDialog';
import CategoryModal from '@/components/legal/CategoryModal';
import { useQuery } from '@/hooks/useQuery';
import { categoryRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

export default function CategoriesPage() {
  const categoriesQuery = useQuery(() => categoryRepository.list());
  const categories = categoriesQuery.data || [];
  const [modal, setModal] = useState({ open: false, category: null });
  const [archiving, setArchiving] = useState(null);

  const columns = [
    { accessorKey: 'name', header: 'Category', cell: ({ getValue }) => <span className='font-semibold text-ink'>{getValue()}</span> },
    { accessorKey: 'prefix', header: 'Prefix' },
    { id: 'fields', header: 'Fields', accessorFn: (c) => c.fields.length, meta: { className: 'text-right' } },
    { id: 'renewal', header: 'Renewal', accessorFn: (c) => (c.hasRenewal ? c.renewalLeadDays : -1), cell: ({ row: { original: c } }) => (c.hasRenewal ? <Badge tone='info'>{c.renewalLeadDays} days before</Badge> : <span className='text-ink-faint'>Not tracked</span>) },
    { accessorKey: 'nextNumber', header: 'Next number', meta: { className: 'text-right' } },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div data-testid='settings-categories-page'>
      <PageHeader
        title='Document categories'
        subtitle='The types of legal documents the firm drafts, with their numbering and fields.'
        breadcrumbs={[{ label: 'Settings' }, { label: 'Document Categories' }]}
        actions={
          <Button data-testid='categories-new' icon={Plus} onClick={() => setModal({ open: true, category: null })}>
            New category
          </Button>
        }
      />
      <DataTable
        columns={columns}
        data={categories}
        loading={categoriesQuery.loading && !categoriesQuery.data}
        searchPlaceholder='Search categories'
        canExport={false}
        onRowClick={(c) => setModal({ open: true, category: c })}
        rowActions={(c) => [
          { label: 'Edit', icon: Pencil, onClick: () => setModal({ open: true, category: c }) },
          { label: 'Archive', icon: Archive, danger: true, hidden: c.status !== 'Active', onClick: () => setArchiving(c) },
          { label: 'Restore', icon: ArchiveRestore, hidden: c.status === 'Active', onClick: () => attempt(() => categoryRepository.restore(c.id), 'Category restored', c.name) },
        ]}
      />
      <CategoryModal open={modal.open} onClose={() => setModal({ open: false, category: null })} category={modal.category} categories={categories} />
      <ConfirmDialog
        open={!!archiving}
        onClose={() => setArchiving(null)}
        title={`Archive ${archiving?.name}?`}
        description='It will no longer be offered for new documents. Existing documents and their numbers are not affected.'
        confirmLabel='Archive category'
        onConfirm={() => attempt(() => categoryRepository.archive(archiving.id), 'Category archived', archiving.name)}
      />
    </div>
  );
}
