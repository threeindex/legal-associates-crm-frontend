import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import { toast } from 'sonner';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note, NotFoundState } from '@/components/common/States';
import ClientPickerField from '@/components/clients/ClientPickerField';
import LineItemsEditor, { newLine } from '@/components/billing/LineItemsEditor';
import TotalsSummary from '@/components/billing/TotalsSummary';
import { FormField, applyRepoError } from '@/components/forms/FormKit';
import { useAuth } from '@/app/providers/authContext';
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { quotationRepository } from '@/services/repositories';
import { calcDocument, gstModeFor } from '@/utils/calc';
import { addDays, today } from '@/utils/format';
import { defaultQuotationDepartment } from '@/utils/prefill';

function QuotationForm({ initial }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const auth = useAuth();
  const lookups = useLookups();
  const gstRates = lookups.settings?.billing?.gstRates;
  const defaultGst = lookups.settings?.billing?.defaultGstRate ?? 18;
  const orgCode = lookups.settings?.profile?.stateCode;
  const editing = !!initial;
  const [items, setItems] = useState(() => (initial?.items?.length ? initial.items : [newLine(defaultGst)]));
  const [itemError, setItemError] = useState('');

  const { control, handleSubmit, setValue, getValues, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      clientId: initial?.clientId || params.get('client') || '',
      department: initial?.department || defaultQuotationDepartment(auth.user?.departmentIds),
      date: initial?.date || today(),
      expiryDate: initial?.expiryDate || addDays(today(), 30),
      taxMode: initial?.taxMode || 'intra',
      notes: initial?.notes || '',
      terms: initial?.terms || '',
    },
  });
  const taxMode = useWatch({ control, name: 'taxMode' });
  const paymentTerms = lookups.settings?.billing?.paymentTerms || '';
  const termsDirty = formState.dirtyFields.terms;

  useEffect(() => {
    if (initial || termsDirty || !paymentTerms || getValues('terms')) return;
    setValue('terms', paymentTerms);
  }, [initial, termsDirty, paymentTerms, getValues, setValue]);
  const totals = useMemo(() => calcDocument({ items, taxMode }), [items, taxMode]);

  const submit = async (values) => {
    setItemError('');
    try {
      const saved = editing ? await quotationRepository.update(initial.id, { ...values, items }) : await quotationRepository.create({ ...values, items });
      toast.success(editing ? 'Quotation saved' : 'Quotation created', { description: saved.number });
      navigate(`/billing/quotations/${saved.id}`);
    } catch (error) {
      if (error?.fields?.items) setItemError(error.fields.items);
      toast.error(applyRepoError(error, setError));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className='space-y-6'>
      <Card>
        <CardHeader title='Quotation details' />
        <CardBody className='grid gap-4 md:grid-cols-2'>
          <div className='md:col-span-2'>
            <ClientPickerField
              control={control}
              required
              disabled={editing}
              hint={editing ? 'The client cannot be changed after the quotation is created.' : undefined}
              onPicked={(c) => c && setValue('taxMode', gstModeFor(orgCode, c.stateCode))}
            />
          </div>
          <FormField control={control} name='department' type='select' label='For department' options={['Legal', 'Taxation'].map((d) => ({ value: d, label: d }))} />
          <FormField
            control={control}
            name='taxMode'
            type='select'
            label='GST treatment'
            options={[
              { value: 'intra', label: 'Same state, CGST and SGST' },
              { value: 'inter', label: 'Other state, IGST' },
            ]}
            hint='Suggested from the client state. You can change it.'
          />
          <FormField control={control} name='date' type='date' label='Quotation date' required />
          <FormField control={control} name='expiryDate' type='date' label='Valid until' required />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title='Items' description='Describe each service with its quantity, rate and GST.' />
        <CardBody className='space-y-5'>
          <LineItemsEditor items={items} onChange={setItems} gstRates={gstRates} defaultGstRate={defaultGst} taxMode={taxMode} error={itemError} />
          <TotalsSummary totals={totals} taxMode={taxMode} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title='Notes and terms' />
        <CardBody className='grid gap-4 md:grid-cols-2'>
          <FormField control={control} name='notes' type='textarea' rows={4} label='Notes for the client' placeholder='Scope, assumptions and exclusions' />
          <FormField control={control} name='terms' type='textarea' rows={4} label='Terms' placeholder='Fifty percent advance, balance on completion' />
        </CardBody>
      </Card>

      <Note tone='info'>Saving keeps the quotation as a draft. Nothing is sent to the client from this demo.</Note>
      <div className='flex flex-wrap justify-end gap-2'>
        <Button variant='secondary' data-testid='quotation-cancel' onClick={() => navigate(editing ? `/billing/quotations/${initial.id}` : '/billing/quotations')}>
          Cancel
        </Button>
        <Button type='submit' data-testid='quotation-save' loading={formState.isSubmitting}>
          {editing ? 'Save changes' : 'Create quotation'}
        </Button>
      </div>
    </form>
  );
}

export default function QuotationFormPage() {
  const { id } = useParams();
  const query = useQuery(() => (id ? quotationRepository.getById(id) : Promise.resolve(null)), [id]);
  return (
    <div data-testid='quotation-form-page'>
      <PageHeader
        title={id ? 'Edit quotation' : 'New quotation'}
        breadcrumbs={[{ label: 'Billing' }, { label: 'Quotations', to: '/billing/quotations' }, { label: id ? 'Edit' : 'New' }]}
      />
      <QueryBoundary query={query}>
        {(q) => {
          if (id && !q) return <NotFoundState title='Quotation not found' backTo='/billing/quotations' backLabel='Back to quotations' />;
          if (q && ['Accepted', 'Converted'].includes(q.status)) {
            return (
              <Note tone='warning' title='This quotation is locked'>
                Accepted and converted quotations cannot be edited. Create a new quotation if the fees changed.
              </Note>
            );
          }
          return <QuotationForm key={q?.id || 'new'} initial={q} />;
        }}
      </QueryBoundary>
    </div>
  );
}
