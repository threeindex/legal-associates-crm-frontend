import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note } from '@/components/common/States';
import { FormField } from '@/components/forms/FormKit';
import { useQuery } from '@/hooks/useQuery';
import { settingsRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';
import { financialYearOf, pad } from '@/utils/format';

function BillingForm({ settings }) {
  const b = settings.billing;
  const initial = {
    bankName: b.bankName,
    accountName: b.accountName,
    accountNumber: b.accountNumber,
    ifsc: b.ifsc,
    paymentTerms: b.paymentTerms,
    invoiceFooter: b.invoiceFooter,
    gstRates: b.gstRates.join(', '),
    defaultGstRate: b.defaultGstRate,
    quotationPrefix: b.numbering.quotation.prefix,
    quotationNext: b.numbering.quotation.next,
    invoicePrefix: b.numbering.invoice.prefix,
    invoiceNext: b.numbering.invoice.next,
  };
  const { control, handleSubmit, reset, watch, setError, formState } = useForm({ resolver: zodResolver(schema), defaultValues: initial });
  useEffect(() => reset(initial), [settings]); // eslint-disable-line react-hooks/exhaustive-deps
  const [qp, qn, ip, inn] = watch(['quotationPrefix', 'quotationNext', 'invoicePrefix', 'invoiceNext']);

  const submit = async (v) => {
    const res = await attempt(
      () =>
        settingsRepository.updateSection(
          'billing',
          {
            bankName: v.bankName,
            accountName: v.accountName,
            accountNumber: v.accountNumber,
            ifsc: v.ifsc,
            paymentTerms: v.paymentTerms,
            invoiceFooter: v.invoiceFooter,
            gstRates: [...new Set(v.gstRates.split(',').map((p) => Number(p.trim())))].sort((a, c) => a - c),
            defaultGstRate: Number(v.defaultGstRate),
            numbering: {
              quotation: { ...b.numbering.quotation, prefix: v.quotationPrefix.toUpperCase(), next: v.quotationNext },
              invoice: { ...b.numbering.invoice, prefix: v.invoicePrefix.toUpperCase(), next: v.invoiceNext },
            },
          },
          'Updated billing settings.'
        ),
      'Billing settings saved'
    );
    if (!res.ok) setError('root', { message: res.error?.message });
  };

  const sample = (prefix, next, padding) => `${(prefix || '').toUpperCase()}/${financialYearOf()}/${pad(Number(next) || 1, padding || 4)}`;

  return (
    <form onSubmit={handleSubmit(submit)} className='grid items-start gap-6 2xl:grid-cols-2' noValidate>
      <Card>
        <CardHeader title='Bank details' description='Printed on every invoice.' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='accountName' label='Account holder' required />
          <FormField control={control} name='bankName' label='Bank name' required />
          <FormField control={control} name='accountNumber' label='Account number' required transform={(v) => v.replace(/\D/g, '').slice(0, 18)} />
          <FormField control={control} name='ifsc' label='IFSC' required transform={(v) => v.toUpperCase().slice(0, 11)} />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Tax' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='gstRates' label='GST rates offered' hint='Comma separated percentages, for example 0, 5, 12, 18, 28' />
          <FormField control={control} name='defaultGstRate' type='number' label='Default GST rate' hint='Applied to new line items.' />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Numbering' description='Numbers include the financial year and never repeat.' />
        <CardBody className='space-y-4'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField control={control} name='quotationPrefix' label='Quotation prefix' transform={(v) => v.toUpperCase()} />
            <FormField control={control} name='quotationNext' type='number' label='Next quotation number' hint={`Next one looks like ${sample(qp, qn, b.numbering.quotation.padding)}`} />
            <FormField control={control} name='invoicePrefix' label='Invoice prefix' transform={(v) => v.toUpperCase()} />
            <FormField control={control} name='invoiceNext' type='number' label='Next invoice number' hint={`Next one looks like ${sample(ip, inn, b.numbering.invoice.padding)}`} />
          </div>
          <Note tone='warning'>Lowering a next number can create a duplicate of a number already issued. Only change it if you are sure.</Note>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Invoice wording' />
        <CardBody className='space-y-4'>
          <FormField control={control} name='paymentTerms' label='Default payment terms' required />
          <FormField control={control} name='invoiceFooter' type='textarea' rows={2} label='Footer line' />
        </CardBody>
      </Card>
      {formState.errors.root ? <p className='text-sm 2xl:col-span-2 font-medium text-danger-600'>{formState.errors.root.message}</p> : null}
      <div className='flex justify-end gap-2 2xl:col-span-2'>
        <Button variant='secondary' onClick={() => reset(initial)} disabled={!formState.isDirty}>
          Discard changes
        </Button>
        <Button type='submit' loading={formState.isSubmitting} disabled={!formState.isDirty}>
          Save settings
        </Button>
      </div>
    </form>
  );
}

export default function BillingSettingsPage() {
  const query = useQuery(() => settingsRepository.get());
  return (
    <div data-testid='settings-billing-page'>
      <PageHeader title='Billing settings' subtitle='Bank details, GST rates and numbering for quotations and invoices.' breadcrumbs={[{ label: 'Settings' }, { label: 'Billing Settings' }]} />
      <QueryBoundary query={query}>{(settings) => <BillingForm settings={settings} />}</QueryBoundary>
    </div>
  );
}
