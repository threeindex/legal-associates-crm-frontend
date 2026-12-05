import { Plus } from 'lucide-react';
import { useState } from 'react';
import PageHeader from '@/components/common/PageHeader';
import Button from '@/components/common/Button';
import { Card, CardBody, CardHeader } from '@/components/common/Card';
import QueryBoundary from '@/components/common/QueryBoundary';
import { Note } from '@/components/common/States';
import { Toggle } from '@/components/forms/FormKit';
import { Field, TextInput } from '@/components/forms/Inputs';
import { useQuery } from '@/hooks/useQuery';
import { settingsRepository } from '@/services/repositories';
import { attempt } from '@/utils/actions';

const slug = (name) => name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

function Body({ settings }) {
  const modes = settings.paymentModes || [];
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const save = (next, message) => attempt(() => settingsRepository.replaceSection('paymentModes', next, message), 'Payment modes saved');

  const toggle = (mode, enabled) => {
    if (!enabled && modes.filter((m) => m.enabled).length === 1) {
      setError('At least one payment mode must stay enabled.');
      return;
    }
    setError('');
    save(modes.map((m) => (m.id === mode.id ? { ...m, enabled } : m)), `${enabled ? 'Enabled' : 'Disabled'} payment mode ${mode.name}.`);
  };

  const add = async () => {
    const trimmed = name.trim();
    if (trimmed.length < 2) return setError('Enter the name of the payment mode.');
    const id = slug(trimmed);
    if (!id || modes.some((m) => m.id === id || m.name.toLowerCase() === trimmed.toLowerCase())) return setError('A payment mode with this name already exists.');
    setError('');
    const res = await save([...modes, { id, name: trimmed, enabled: true }], `Added payment mode ${trimmed}.`);
    if (res.ok) setName('');
  };

  return (
    <div className='grid items-start gap-6 xl:grid-cols-2'>
      <Note tone='info' className='xl:col-span-2'>
        Agreement fees use exactly one payment mode, chosen from the enabled modes here. Disabling a mode does not change fees that already use it.
      </Note>
      <Card>
        <CardHeader title='Payment modes for agreement fees' />
        <CardBody className='divide-y divide-line'>
          {modes.map((m) => (
            <div key={m.id} className='flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0'>
              <div>
                <p className='font-medium text-ink'>{m.name}</p>
                <p className='text-xs text-ink-muted'>{m.enabled ? 'Available when recording fees' : 'Not offered for new fees'}</p>
              </div>
              <Toggle id={`mode-${m.id}`} checked={m.enabled} onChange={(v) => toggle(m, v)} label={m.enabled ? 'Enabled' : 'Disabled'} />
            </div>
          ))}
        </CardBody>
      </Card>
      <Card>
        <CardHeader title='Add a payment mode' />
        <CardBody>
          <div className='flex flex-wrap items-end gap-3'>
            <Field label='Name' htmlFor='new-mode' error={error} className='min-w-60 flex-1'>
              <TextInput id='new-mode' data-testid='new-mode' value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} invalid={!!error} placeholder='Cheque' />
            </Field>
            <Button data-testid='payment-mode-add' icon={Plus} onClick={add}>
              Add mode
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

export default function PaymentModesPage() {
  const query = useQuery(() => settingsRepository.get());
  return (
    <div data-testid='settings-payment-modes-page'>
      <PageHeader title='Agreement payment modes' subtitle='How agreement fees can be paid.' breadcrumbs={[{ label: 'Settings' }, { label: 'Agreement Payment Modes' }]} />
      <QueryBoundary query={query}>{(settings) => <Body settings={settings} />}</QueryBoundary>
    </div>
  );
}
