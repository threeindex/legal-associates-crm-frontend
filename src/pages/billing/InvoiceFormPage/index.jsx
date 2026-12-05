import { useMemo, useState } from 'react';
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
import { useLookups } from '@/hooks/useLookups';
import { useQuery } from '@/hooks/useQuery';
import { invoiceRepository } from '@/services/repositories';
import { calcDocument, gstModeFor } from '@/utils/calc';
import { addDays, today } from '@/utils/format';

function InvoiceForm({ initial }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const lookups = useLookups();
  const billing = lookups.settings?.billing;
  const defaultGst = billing?.defaultGstRate ?? 18;
  const orgCode = lookups.settings?.profile?.stateCode;
  const editing = !!initial;
  const locked = editing && initial.status === 'Issued';
  const [items, setItems] = useState(() => (initial?.items?.length ? initial.items : [newLine(defaultGst)]));
  const [itemError, setItemError] = useState('');

  const { control, handleSubmit, setValue, setError, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      clientId: initial?.clientId || params.get('client') || '',
      invoiceDate: initial?.invoiceDate || today(),
      dueDate: initial?.dueDate || addDays(today(), 15),
      taxMode: initial?.taxMode || 'intra',
      paymentTerms: initial?.paymentTerms ?? billing?.paymentTerms ?? '',
      notes: initial?.notes || '',
    },
  });
  const taxMode = useWatch({ control, name: 'taxMode' });
  const totals = useMemo(() => calcDocument({ items, taxMode }), [items, taxMode]);

  const submit = async (values) => {
    setItemError('');
    try {
      let saved;
      if (!editing) saved = await invoiceRepository.create({ ...values, items });
      else if (locked) saved = await invoiceRepository.update(initial.id, { invoiceDate: values.invoiceDate, dueDate: values.dueDate, paymentTerms: values.paymentTerms, notes: values.notes });
      else saved = await invoiceRepository.update(initial.id, { ...values, items });
      toast.success(editing ? 'Invoice saved' : 'Invoice created as a draft', { description: saved.number });
      navigate(`/billing/invoices/${saved.id}`);
    } catch (error) {
      if (error?.fields?.items) setItemError(error.fields.items);
      toast.error(applyRepoError(error, setError));
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className='space-y-6'>
      {locked ? (
        <Note tone='warning' title='This invoice is issued'>
          Items, client and GST treatment are locked. You can still change dates, payment terms and notes. Each edit is recorded in the activity trail.
        </Note>
      ) : null}
      <Card>
        <CardHeader title='Invoice details' />
        <CardBody className='grid gap-4 md:grid-cols-2'>
          <div className='md:col-span-2'>
            <ClientPickerField control={control} required disabled={editing} onPicked={(c) => c && setValue('taxMode', gstModeFor(orgCode, c.stateCode))} />
          </div>
          <FormField control={control} name='invoiceDate' type='date' label='Invoice date' required />
          <FormField control={control} name='dueDate' type='date' label='Due date' required />
          <FormField
            control={control}
            name='taxMode'
            type='select'
            label='GST treatment'
            disabled={locked}
            options={[
              { value: 'intra', label: 'Same state, CGST and SGST' },
              { value: 'inter', label: 'Other state, IGST' },
            ]}
            hint='Suggested from the client state. You can change it.'
          />
          <FormField control={control} name='paymentTerms' label='Payment terms' />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title='Items' description='Quantities, rates, discounts and GST are calculated line by line.' />
        <CardBody className='space-y-5'>
          <LineItemsEditor items={items} onChange={setItems} gstRates={billing?.gstRates} defaultGstRate={defaultGst} taxMode={taxMode} error={itemError} disabled={locked} />
          <TotalsSummary totals={totals} taxMode={taxMode} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader title='Notes' />
        <CardBody>
          <FormField control={control} name='notes' type='textarea' rows={3} label='Note shown on the invoice' placeholder='Covers returns up to the previous quarter' />
        </CardBody>
      </Card>

      <div className='flex flex-wrap justify-end gap-2'>
        <Button variant='secondary' data-testid='invoice-cancel' onClick={() => navigate(editing ? `/billing/invoices/${initial.id}` : '/billing/invoices')}>
          Cancel
        </Button>
        <Button type='submit' data-testid='invoice-save' loading={formState.isSubmitting}>
          {editing ? 'Save changes' : 'Save as draft'}
        </Button>
      </div>
    </form>
  );
}

export default function InvoiceFormPage() {
  const { id } = useParams();
  const query = useQuery(() => (id ? invoiceRepository.getById(id) : Promise.resolve(null)), [id]);
  return (
    <div data-testid='invoice-form-page'>
      <PageHeader
        title={id ? 'Edit invoice' : 'New invoice'}
        breadcrumbs={[{ label: 'Billing' }, { label: 'Invoices', to: '/billing/invoices' }, { label: id ? 'Edit' : 'New' }]}
      />
      <QueryBoundary query={query}>
        {(inv) => {
          if (id && !inv) return <NotFoundState title='Invoice not found' backTo='/billing/invoices' backLabel='Back to invoices' />;
          if (inv?.status === 'Cancelled') return <Note tone='warning' title='This invoice is cancelled and cannot be edited.' />;
          return <InvoiceForm key={inv?.id || 'new'} initial={inv} />;
        }}
      </QueryBoundary>
    </div>
  );
}
