import { useMemo, useState } from 'react';
import { useController } from 'react-hook-form';
import { Field } from '@/components/forms/Inputs';
import ComboboxField from '@/components/forms/ComboboxField';
import ClientFormDrawer from './ClientFormDrawer';
import { useLookups } from '@/hooks/useLookups';
import { useAuth } from '@/app/providers/authContext';

/** Search the shared Client Master, or add a client inline without leaving the form. */
export default function ClientPickerField({ control, name = 'clientId', label = 'Client', required, departmentId, disabled, hint, onPicked, allowCreate = true }) {
  const auth = useAuth();
  const { field, fieldState } = useController({ control, name });
  const { clients } = useLookups({ clients: true });
  const [drawer, setDrawer] = useState({ open: false, name: '' });

  const options = useMemo(
    () =>
      auth
        .scopeClients(clients)
        .filter((c) => c.status === 'Active' || c.id === field.value)
        .map((c) => ({
          value: c.id,
          label: c.name,
          description: `${c.clientCode}, ${c.city}${c.pan ? `, ${c.pan}` : ''}`,
          keywords: `${c.clientCode} ${c.pan} ${c.gstin} ${c.mobile}`,
        })),
    [clients, auth, field.value]
  );

  return (
    <>
      <Field label={label} htmlFor={`f-${name}`} error={fieldState.error?.message} hint={hint} required={required}>
        <ComboboxField
          id={`f-${name}`}
          options={options}
          value={field.value}
          onChange={(v) => {
            field.onChange(v);
            onPicked?.(clients.find((c) => c.id === v) || null);
          }}
          invalid={!!fieldState.error}
          disabled={disabled}
          placeholder='Name, PAN, GSTIN or mobile'
          data-testid={`field-${name.replace(/\./g, '-')}`}
          onCreate={allowCreate && auth.can('parties.create') ? (query) => setDrawer({ open: true, name: query }) : undefined}
          createLabel='Add new client'
        />
      </Field>
      <ClientFormDrawer
        open={drawer.open}
        departmentId={departmentId}
        defaults={{ name: drawer.name }}
        onClose={() => setDrawer({ open: false, name: '' })}
        onSaved={(client) => {
          field.onChange(client.id);
          onPicked?.(client);
        }}
      />
    </>
  );
}
