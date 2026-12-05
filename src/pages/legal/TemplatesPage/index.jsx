import { Eye, EyeOff, Pencil, Plus, Send } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import Button from '@/components/common/Button';
import Badge, { StatusBadge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/States';
import DataTable from '@/components/tables/DataTable';
import Modal from '@/components/dialogs/Modal';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import CategoryRail from '@/components/legal/CategoryRail';
import SplitWorkspace from '@/components/layout/SplitWorkspace';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { templateRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { cn } from '@/utils/cn';
import { activeOptions } from '@/utils/constants';
import { formatDate } from '@/utils/format';

const TEMPLATE_STATUSES = ['Published', 'Draft', 'Unpublished'];

function NewTemplateModal({ open, onClose, categories, defaultCategoryId }) {
  const navigate = useNavigate();
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', categoryId: defaultCategoryId || '', description: '' },
  });
  useEffect(() => {
    if (open) reset({ name: '', categoryId: defaultCategoryId || '', description: '' });
  }, [open, reset, defaultCategoryId]);
  const submit = async (values) => {
    try {
      const tpl = await templateRepository.create(values);
      toast.success('Template created', { description: 'Write the wording and publish it when ready.' });
      onClose();
      navigate(`/legal/templates/${tpl.id}`);
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='template-form'
      size='sm'
      title='New template'
      description='Templates start as drafts. Only published templates appear when creating documents.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='template-cancel'>
            Cancel
          </Button>
          <Button data-testid='template-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            Create and edit
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-4' noValidate>
        <FormField control={control} name='name' label='Template name' required placeholder='Rent agreement, 3 years with lock in' />
        <FormField control={control} name='categoryId' type='select' label='Document category' required options={activeOptions(categories)} />
        <FormField control={control} name='description' type='textarea' rows={3} label='When to use it' />
      </form>
    </Modal>
  );
}

export default function TemplatesPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const lookups = useLookups({ templates: true });
  const [creating, setCreating] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const countsByCategory = useMemo(() => {
    const map = {};
    lookups.templates.forEach((t) => {
      map[t.categoryId] = (map[t.categoryId] || 0) + 1;
    });
    return map;
  }, [lookups.templates]);

  const categoryRows = useMemo(
    () => (categoryId ? lookups.templates.filter((t) => t.categoryId === categoryId) : lookups.templates),
    [lookups.templates, categoryId]
  );

  const visibleRows = useMemo(
    () => (statusFilter ? categoryRows.filter((t) => t.status === statusFilter) : categoryRows),
    [categoryRows, statusFilter]
  );

  const selectedCategory = categoryId ? lookups.categoriesById[categoryId] : null;

  const columns = [
    {
      id: 'name',
      header: 'Template',
      accessorFn: (t) => `${t.name} ${t.description}`,
      cell: ({ row: { original: t } }) => (
        <div className='min-w-0 max-w-sm'>
          <p className='truncate font-semibold text-ink'>{t.name}</p>
          <p className='truncate text-xs text-ink-muted'>{t.description}</p>
        </div>
      ),
    },
    ...(!categoryId ? [{ id: 'category', header: 'Category', accessorFn: (t) => lookups.categoriesById[t.categoryId]?.name || '' }] : []),
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { id: 'version', header: 'Version', accessorFn: (t) => t.version, cell: ({ getValue }) => `v${getValue()}`, meta: { className: 'text-right' } },
    { accessorKey: 'updatedAt', header: 'Updated', cell: ({ getValue }) => <span className='whitespace-nowrap text-ink-soft'>{formatDate(getValue())}</span> },
  ];

  const canPublish = auth.can('legal.templates.publish');

  const header = (
    <div data-tour-id='templates-header' className='flex min-h-[87px] flex-col justify-between px-4 py-3 sm:px-5'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-center gap-2.5'>
          <h1 className='text-lg font-bold leading-tight tracking-tight text-ink'>{selectedCategory ? selectedCategory.name : 'All Templates'}</h1>
          <Badge tone='brand'>
            {visibleRows.length} {visibleRows.length === 1 ? 'Template' : 'Templates'}
          </Badge>
        </div>
        {auth.can('legal.templates.create') ? (
          <Button size='sm' data-testid='template-new' data-tour-id='templates-new' icon={Plus} onClick={() => setCreating(true)}>
            New template
          </Button>
        ) : null}
      </div>

      <div data-tour-id='templates-status-filters' className='flex flex-wrap items-center gap-1.5'>
        <button
          type='button'
          onClick={() => setStatusFilter('')}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
            !statusFilter ? 'bg-brand text-white' : 'bg-slate-100 text-ink-soft hover:bg-slate-200/70'
          )}
        >
          All
          <span className={cn('text-[11px]', !statusFilter ? 'text-white/80' : 'text-ink-muted')}>{categoryRows.length}</span>
        </button>
        {TEMPLATE_STATUSES.map((s) => {
          const count = categoryRows.filter((t) => t.status === s).length;
          const active = statusFilter === s;
          if (!count && !active) return null;
          return (
            <button
              key={s}
              type='button'
              onClick={() => setStatusFilter(active ? '' : s)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors',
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
    <div data-testid='templates-page'>
      <SplitWorkspace
        breadcrumbs={[{ label: 'Legal', to: '/legal' }, { label: 'Templates' }]}
        rail={
          <CategoryRail
            categories={lookups.categories}
            countsByCategory={countsByCategory}
            totalCount={lookups.templates.length}
            selectedId={categoryId}
            onSelect={setCategoryId}
            allLabel='All Templates'
          />
        }
        railTitle='Categories'
        railWidth='lg:w-[260px]'
        header={header}
      >
        <DataTable
          columns={columns}
          data={visibleRows}
          loading={lookups.loading}
          searchPlaceholder='Search templates'
          empty={
            <EmptyState
              title='No templates yet'
              description='Create a template, write the wording, then publish it so documents can use it.'
              helpTo='/help/legal-documents'
              helpLabel='Learn how legal documents work'
              action={
                auth.can('legal.templates.create') ? (
                  <Button icon={Plus} onClick={() => setCreating(true)}>
                    New template
                  </Button>
                ) : null
              }
            />
          }
          onRowClick={(t) => navigate(`/legal/templates/${t.id}`)}
          rowActions={(t) => [
            { label: 'Open', icon: auth.can('legal.templates.edit') ? Pencil : Eye, onClick: () => navigate(`/legal/templates/${t.id}`) },
            { label: 'Publish', icon: Send, hidden: !canPublish || t.status === 'Published', onClick: () => attempt(() => templateRepository.setStatus(t.id, 'Published'), 'Template published', t.name) },
            {
              label: 'Unpublish',
              icon: EyeOff,
              hidden: !canPublish || t.status !== 'Published',
              onClick: () => attempt(() => templateRepository.setStatus(t.id, 'Unpublished'), 'Template unpublished', 'Existing documents are not affected.'),
            },
          ]}
        />
      </SplitWorkspace>
      <NewTemplateModal open={creating} onClose={() => setCreating(false)} categories={lookups.categories} defaultCategoryId={categoryId} />
    </div>
  );
}
