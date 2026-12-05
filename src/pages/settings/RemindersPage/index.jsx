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

const toList = (v) => [...new Set(v.split(',').map((p) => Number(p.trim())))].sort((a, b) => b - a);
const toText = (list = []) => list.join(', ');

function RemindersForm({ settings }) {
  const reminders = settings.reminders;
  const initial = {
    legalRenewalOffsets: toText(reminders.legalRenewalOffsets),
    invoiceReminderOffsets: toText(reminders.invoiceReminderOffsets),
    dashboardWindowDays: reminders.dashboardWindowDays,
    filingDueSoonDays: reminders.filingDueSoonDays,
  };
  const { control, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(schema), defaultValues: initial });
  useEffect(() => reset(initial), [settings]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (v) =>
    attempt(
      () =>
        settingsRepository.updateSection('reminders', {
          legalRenewalOffsets: toList(v.legalRenewalOffsets),
          invoiceReminderOffsets: toList(v.invoiceReminderOffsets),
          dashboardWindowDays: v.dashboardWindowDays,
          filingDueSoonDays: v.filingDueSoonDays,
        }, 'Updated reminder settings.'),
      'Reminder settings saved'
    );

  return (
    <form onSubmit={handleSubmit(submit)} className='grid items-start gap-6 2xl:grid-cols-2' noValidate>
      <Note tone='warning' title='Reminders are shown in the app only' className='2xl:col-span-2'>
        {reminders.note} Changing these numbers changes what appears on dashboards and which items count as due soon.
      </Note>
      <Card>
        <CardHeader title='Legal renewals' description='How many days before the renewal date a reminder is due.' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='legalRenewalOffsets' label='Reminder days before due' hint='Comma separated, for example 30, 15, 7, 1' />
          <FormField control={control} name='dashboardWindowDays' type='number' label='Dashboard window in days' hint='Renewals due within this window count as due soon.' />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Taxation filings' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='filingDueSoonDays' type='number' label='Due soon threshold in days' hint='A filing is due soon when its due date is this close.' />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Invoices' description='Days relative to the due date. Zero means on the due date.' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='invoiceReminderOffsets' label='Reminder days before due' hint='Comma separated, for example 7, 1, 0' />
        </CardBody>
      </Card>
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

export default function RemindersPage() {
  const query = useQuery(() => settingsRepository.get());
  return (
    <div data-testid='settings-reminders-page'>
      <PageHeader title='Reminder settings' subtitle='When items show up as due soon and how early reminders appear.' breadcrumbs={[{ label: 'Settings' }, { label: 'Reminder Settings' }]} />
      <QueryBoundary query={query}>{(settings) => <RemindersForm settings={settings} />}</QueryBoundary>
    </div>
  );
}
