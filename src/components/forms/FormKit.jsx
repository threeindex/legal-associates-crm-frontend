import { useController } from 'react-hook-form';
import { Switch } from '@/components/ui/switch';
import { Field, TextInput, Textarea } from './Inputs';
import { MultiSelect, Select } from './Select';
import ComboboxField from './ComboboxField';
import { cn } from '@/utils/cn';

export function Toggle({ checked, onChange, label, description, disabled, id }) {
  return (
    <div className='flex items-start justify-between gap-4'>
      {label ? (
        <label htmlFor={id} className='min-w-0'>
          <span className='block text-sm font-semibold text-ink'>{label}</span>
          {description ? <span className='mt-0.5 block text-xs text-ink-muted'>{description}</span> : null}
        </label>
      ) : null}
      <Switch id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </div>
  );
}

/**
 * One component for every field type, wired to React Hook Form.
 * type: text | email | tel | number | date | money | textarea | select | multiselect | combobox | switch
 */
export function FormField({
  control,
  name,
  label,
  type = 'text',
  options = [],
  placeholder,
  hint,
  required,
  disabled,
  className,
  inputClassName,
  rows,
  onCreate,
  createLabel,
  transform,
  allowClear,
  action,
  testId,
  ...rest
}) {
  const { field, fieldState } = useController({ control, name });
  const error = fieldState.error?.message;
  const id = `f-${name.replace(/\./g, '-')}`;
  const dataTestId = testId || `field-${name.replace(/\./g, '-')}`;

  let input;
  switch (type) {
    case 'textarea':
      input = (
        <Textarea
          id={id}
          rows={rows}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          data-testid={dataTestId}
          {...field}
          value={field.value ?? ''}
        />
      );
      break;
    case 'select':
      input = (
        <Select
          id={id}
          options={options}
          value={field.value}
          onChange={field.onChange}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          allowClear={allowClear}
          data-testid={dataTestId}
        />
      );
      break;
    case 'multiselect':
      input = (
        <MultiSelect
          id={id}
          options={options}
          value={field.value || []}
          onChange={field.onChange}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          data-testid={dataTestId}
        />
      );
      break;
    case 'combobox':
      input = (
        <ComboboxField
          id={id}
          options={options}
          value={field.value}
          onChange={field.onChange}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          onCreate={onCreate}
          createLabel={createLabel}
          data-testid={dataTestId}
        />
      );
      break;
    case 'switch':
      return (
        <div className={className} data-testid={dataTestId}>
          <Toggle id={id} checked={!!field.value} onChange={field.onChange} label={label} description={hint} disabled={disabled} />
          {error ? <p className='mt-1 text-xs font-medium text-danger-600'>{error}</p> : null}
        </div>
      );
    case 'money':
      input = (
        <TextInput
          id={id}
          type='number'
          inputMode='decimal'
          min='0'
          step='0.01'
          prefix={'\u20B9'}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          value={field.value ?? ''}
          onChange={(e) => field.onChange(e.target.value === '' ? '' : e.target.value)}
          data-testid={dataTestId}
        />
      );
      break;
    case 'number':
      input = (
        <TextInput
          id={id}
          type='number'
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          value={field.value ?? ''}
          onChange={(e) => field.onChange(e.target.value === '' ? '' : e.target.value)}
          data-testid={dataTestId}
          {...rest}
        />
      );
      break;
    default:
      input = (
        <TextInput
          id={id}
          type={type}
          invalid={!!error}
          disabled={disabled}
          placeholder={placeholder}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          value={field.value ?? ''}
          onChange={(e) => field.onChange(transform ? transform(e.target.value) : e.target.value)}
          className={inputClassName}
          data-testid={dataTestId}
          {...rest}
        />
      );
  }

  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required} className={className} action={action}>
      {input}
    </Field>
  );
}

/** Maps repository validation errors onto React Hook Form fields and returns the message. */
export function applyRepoError(error, setError) {
  if (error?.fields) {
    Object.entries(error.fields).forEach(([key, message]) => {
      try {
        setError(key, { type: 'server', message });
      } catch {
        // field not present in this form
      }
    });
  }
  return error?.message || 'Something went wrong.';
}
