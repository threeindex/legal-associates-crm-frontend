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
import { STATE_OPTIONS, stateCodeOf } from '@/utils/constants';

function ProfileForm({ settings }) {
  const profile = settings.profile;
  const { control, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(schema), defaultValues: profile });
  useEffect(() => reset(profile), [profile, reset]);
  const submit = (values) =>
    attempt(() => settingsRepository.updateSection('profile', { ...values, stateCode: stateCodeOf(values.state) }, 'Updated organisation profile.'), 'Organisation profile saved', 'Shown on quotations and invoices from now on.');

  return (
    <form onSubmit={handleSubmit(submit)} className='grid items-start gap-6 2xl:grid-cols-2' noValidate>
      <Note tone='info' className='2xl:col-span-2'>These details print on quotations and invoices. The state decides whether GST is split into CGST and SGST or charged as IGST.</Note>
      {/* Left column stacks Organisation + Tax registration so the shorter cards do not
          leave a gap under Organisation while the taller Address card fills the row. */}
      <div className='grid items-start gap-6'>
        <Card>
          <CardHeader title='Organisation' />
          <CardBody className='grid gap-4 sm:grid-cols-2'>
            <FormField control={control} name='name' label='Organisation name' required className='sm:col-span-2' />
            <FormField control={control} name='tagline' label='Tagline' className='sm:col-span-2' />
            <FormField control={control} name='code' label='Short code' required hint='Used in client codes and references.' transform={(v) => v.toUpperCase()} />
            <FormField control={control} name='website' label='Website' />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title='Tax registration' />
          <CardBody className='grid gap-4 sm:grid-cols-2'>
            <FormField control={control} name='pan' label='PAN' required transform={(v) => v.toUpperCase().slice(0, 10)} />
            <FormField control={control} name='gstin' label='GSTIN' transform={(v) => v.toUpperCase().slice(0, 15)} hint='Leave empty if the organisation is not registered for GST.' />
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title='Address and contact' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='address' type='textarea' rows={2} label='Office address' required className='sm:col-span-2' />
          <FormField control={control} name='city' label='City' required />
          <FormField control={control} name='state' type='select' label='State' required options={STATE_OPTIONS} />
          <FormField control={control} name='pincode' label='Pincode' required transform={(v) => v.replace(/\D/g, '').slice(0, 6)} />
          <FormField control={control} name='phone' type='tel' label='Phone' required />
          <FormField control={control} name='email' type='email' label='Email' required className='sm:col-span-2' />
        </CardBody>
      </Card>
      <div className='flex justify-end gap-2 2xl:col-span-2'>
        <Button variant='secondary' onClick={() => reset(profile)} disabled={!formState.isDirty}>
          Discard changes
        </Button>
        <Button type='submit' loading={formState.isSubmitting} disabled={!formState.isDirty}>
          Save profile
        </Button>
      </div>
    </form>
  );
}

export default function ProfileSettingsPage() {
  const query = useQuery(() => settingsRepository.get());
  return (
    <div data-testid='settings-profile-page' data-tour-id='settings-profile-page'>
      <PageHeader title='Organisation profile' subtitle='Identity and tax details used across the workspace.' breadcrumbs={[{ label: 'Settings' }, { label: 'Organisation Profile' }]} />
      <QueryBoundary query={query}>{(settings) => <ProfileForm settings={settings} />}</QueryBoundary>
    </div>
  );
}
