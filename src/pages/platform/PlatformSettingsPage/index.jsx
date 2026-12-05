import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { schema } from './schema';
import PageHeader from '@/components/common/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import Button from '@/components/common/Button';
import QueryBoundary from '@/components/common/QueryBoundary';
import { FormField } from '@/components/forms/FormKit';
import { useAuth } from '@/app/providers/authContext';
import { useQuery } from '@/hooks/useQuery';
import { platformSettingsRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

function SettingsForm({ settings }) {
  const auth = useAuth();
  const { control, handleSubmit, reset, formState } = useForm({ resolver: zodResolver(schema), defaultValues: settings });
  useEffect(() => reset(settings), [settings, reset]);
  const submit = async (values) => {
    const res = await attempt(() => platformSettingsRepository.update(values), 'Platform settings saved');
    if (res.ok) await auth.refreshUser();
  };
  return (
    <form onSubmit={handleSubmit(submit)} className='grid items-start gap-6 2xl:grid-cols-2' noValidate>
      <Card>
        <CardHeader title='General' />
        <CardBody className='grid gap-4 sm:grid-cols-2'>
          <FormField control={control} name='platformName' label='Platform name' required />
          <FormField control={control} name='supportEmail' type='email' label='Support email' required />
          <FormField control={control} name='defaultTimeZone' type='select' label='Default time zone' options={[{ value: 'Asia/Kolkata', label: 'India Standard Time (Asia/Kolkata)' }]} />
          <FormField control={control} name='defaultLocale' type='select' label='Default locale' options={[{ value: 'en-IN', label: 'English (India)' }]} />
          <FormField control={control} name='defaultCurrency' type='select' label='Default currency' options={[{ value: 'INR', label: 'Indian Rupee' }]} />
          <FormField control={control} name='sessionTimeoutMinutes' type='number' label='Session timeout in minutes' hint='Applies once real sign in is added.' />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Security and access' />
        <CardBody className='space-y-5'>
          <FormField control={control} name='requireStrongPasswords' type='switch' label='Require strong passwords' hint='Minimum 8 characters with an uppercase letter and a number.' />
          <FormField control={control} name='allowOrgSelfRegistration' type='switch' label='Allow organisations to register themselves' hint='Keep off so only platform admins create organisations.' />
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Maintenance banner' description='Shown to organisation users when filled in. Leave empty for no banner.' />
        <CardBody>
          <FormField control={control} name='maintenanceMessage' type='textarea' rows={3} placeholder='Planned maintenance on Sunday between 1 and 2 AM.' />
        </CardBody>
      </Card>
      <div className='flex justify-end gap-2 2xl:col-span-2'>
        <Button variant='secondary' data-testid='platform-settings-discard' onClick={() => reset(settings)} disabled={!formState.isDirty}>
          Discard changes
        </Button>
        <Button type='submit' data-testid='platform-settings-save' loading={formState.isSubmitting} disabled={!formState.isDirty}>
          Save settings
        </Button>
      </div>
    </form>
  );
}

export default function PlatformSettingsPage() {
  const query = useQuery(() => platformSettingsRepository.get());
  return (
    <div data-testid='platform-settings-page'>
      <PageHeader title='Platform settings' subtitle='Defaults and policies that apply to every organisation.' />
      <QueryBoundary query={query}>{(settings) => <SettingsForm settings={settings} />}</QueryBoundary>
    </div>
  );
}
