import { Plus, Trash2 } from 'lucide-react';
import { useEffect } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import Button, { IconButton } from '@/components/common/Button';
import Modal from '@/components/dialogs/Modal';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { Note } from '@/components/common/States';
import { categoryRepository } from '@/services/repositories';
import { schema } from '@/pages/settings/CategoriesPage/schema';

const FIELD_TYPES = [
  { value: 'text', label: 'Short text' },
  { value: 'textarea', label: 'Long text' },
  { value: 'number', label: 'Number' },
  { value: 'money', label: 'Amount in rupees' },
  { value: 'date', label: 'Date' },
];

const slug = (label) => label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

/**
 * Create or edit a document category. Shared by Settings → Document Categories and the
 * template editor, so a category can be made or adjusted without leaving the template.
 * onSaved receives the saved category (with its id) after a successful save.
 */
export default function CategoryModal({ open, onClose, category, categories = [], onSaved }) {
  const { control, handleSubmit, reset, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', prefix: '', padding: 4, hasRenewal: false, renewalLeadDays: 30, status: 'Active', fields: [] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'fields' });
  const hasRenewal = useWatch({ control, name: 'hasRenewal' });

  useEffect(() => {
    if (open) {
      reset({
        name: category?.name || '',
        prefix: category?.prefix || '',
        padding: category?.padding || 4,
        hasRenewal: category?.hasRenewal || false,
        renewalLeadDays: category?.renewalLeadDays ?? 30,
        status: category?.status || 'Active',
        fields: (category?.fields || []).map((f) => ({ key: f.key, label: f.label, type: f.type, required: !!f.required })),
      });
    }
  }, [open, category?.id, reset]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (values) => {
    const taken = new Set(values.fields.map((f) => f.key).filter(Boolean));
    const fieldsOut = values.fields.map((f) => {
      if (f.key) return { key: f.key, label: f.label, type: f.type, required: f.required };
      let base = slug(f.label) || 'field';
      let key = base;
      let n = 2;
      while (taken.has(key)) {
        key = `${base}_${n}`;
        n += 1;
      }
      taken.add(key);
      return { key, label: f.label, type: f.type, required: f.required };
    });
    const payload = { name: values.name, prefix: values.prefix, padding: values.padding, hasRenewal: values.hasRenewal, renewalLeadDays: values.hasRenewal ? values.renewalLeadDays : 0, status: values.status, fields: fieldsOut };
    try {
      const saved = category ? await categoryRepository.update(category.id, payload) : await categoryRepository.create({ ...payload, nextNumber: 1 });
      toast.success(category ? 'Category saved' : 'Category added', { description: values.name });
      onSaved?.(saved);
      onClose();
    } catch (error) {
      toast.error(applyRepoError(error, setError));
    }
  };

  const prefixClash = (p) => categories.some((c) => c.id !== category?.id && c.prefix === p);

  return (
    <Modal
      open={open}
      onClose={onClose}
      testId='category-modal'
      size='lg'
      title={category ? 'Edit document category' : 'New document category'}
      description='Categories decide the numbering, the fields asked when drafting and whether renewals are tracked.'
      footer={
        <>
          <Button variant='secondary' onClick={onClose} data-testid='category-cancel'>
            Cancel
          </Button>
          <Button data-testid='category-save' onClick={handleSubmit(submit)} loading={formState.isSubmitting}>
            {category ? 'Save changes' : 'Add category'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(submit)} className='space-y-5' noValidate>
        <div className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='name' label='Category name' required placeholder='Rent Agreement' className='sm:col-span-2' />
          <FormField control={control} name='prefix' label='Numbering prefix' required transform={(v) => v.toUpperCase().slice(0, 4)} hint={category ? `Changing it affects new numbers only. Next number is ${category.nextNumber}.` : 'Used in document numbers such as RA/2026-27/0001.'} />
          <FormField control={control} name='padding' type='number' label='Number length in digits' />
          <FormField control={control} name='status' type='select' label='Status' options={['Active', 'Archived'].map((s) => ({ value: s, label: s }))} />
          <div />
          <FormField control={control} name='hasRenewal' type='switch' label='Track renewals' hint='Creates a renewal reminder when a document is finalised.' />
          {hasRenewal ? <FormField control={control} name='renewalLeadDays' type='number' label='Remind this many days before the end date' /> : null}
        </div>

        <div>
          <div className='mb-2 flex items-center justify-between'>
            <p className='text-sm font-semibold text-ink'>Fields asked when drafting</p>
            <Button size='sm' variant='secondary' data-testid='category-add-field' icon={Plus} onClick={() => append({ key: '', label: '', type: 'text', required: false })}>
              Add field
            </Button>
          </div>
          {fields.length ? (
            <ul className='space-y-3'>
              {fields.map((f, i) => (
                <li key={f.id} className='grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[1fr_11rem_auto_auto] sm:items-start'>
                  <FormField control={control} name={`fields.${i}.label`} label='Field name' placeholder='Monthly rent' hint={f.key ? `Merge field {{${f.key}}}` : 'The merge field name is created from this name.'} />
                  <FormField control={control} name={`fields.${i}.type`} type='select' label='Type' options={FIELD_TYPES} />
                  <div className='pt-7'>
                    <FormField control={control} name={`fields.${i}.required`} type='switch' label='Required' />
                  </div>
                  <div className='pt-6'>
                    <IconButton icon={Trash2} label={`Remove field ${i + 1}`} onClick={() => remove(i)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Note tone='info'>No custom fields. Documents of this category only use the client details.</Note>
          )}
        </div>
        <PrefixWarning control={control} clash={prefixClash} />
      </form>
    </Modal>
  );
}

function PrefixWarning({ control, clash }) {
  const prefix = useWatch({ control, name: 'prefix' });
  return prefix && clash(prefix) ? <Note tone='warning'>Another category already uses the prefix {prefix}. Numbers stay unique through the sequence, but staff may confuse the two.</Note> : null;
}
