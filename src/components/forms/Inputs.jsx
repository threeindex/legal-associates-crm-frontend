import { forwardRef } from 'react';
import { cn } from '@/utils/cn';
import { Input } from '@/components/ui/input';
import { Textarea as UiTextarea } from '@/components/ui/textarea';
import DatePicker from './DatePicker';
import { inputClasses } from './inputStyles';

export { inputClasses };

export function Field({ label, htmlFor, error, hint, required, className, children, action }) {
  return (
    <div className={cn('min-w-0', className)}>
      {label ? (
        <div className='mb-1.5 flex items-center justify-between gap-2'>
          <label htmlFor={htmlFor} className='text-[13px] font-semibold text-ink'>
            {label}
            {required ? <span className='ml-0.5 text-danger-600'>*</span> : null}
          </label>
          {action}
        </div>
      ) : null}
      {children}
      {error ? (
        <p role='alert' className='mt-1 text-xs font-medium text-danger-600'>
          {error}
        </p>
      ) : hint ? (
        <p className='mt-1 text-xs text-ink-muted'>{hint}</p>
      ) : null}
    </div>
  );
}

export const TextInput = forwardRef(function TextInput({ invalid, className, prefix, suffix, ...props }, ref) {
  // Every date field in the app goes through here, so they all get the calendar picker.
  // It keeps the native contract: ISO yyyy-mm-dd value and onChange({ target: { value } }).
  if (props.type === 'date') return <DatePicker ref={ref} invalid={invalid} className={className} {...props} />;
  if (prefix || suffix) {
    return (
      <div className='relative'>
        {prefix ? <span className='pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-muted'>{prefix}</span> : null}
        <Input ref={ref} className={cn(inputClasses(invalid), 'h-10', prefix && 'pl-8', suffix && 'pr-10', className)} {...props} />
        {suffix ? <span className='absolute inset-y-0 right-3 flex items-center text-sm text-ink-muted'>{suffix}</span> : null}
      </div>
    );
  }
  return <Input ref={ref} className={cn(inputClasses(invalid), 'h-10', className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ invalid, className, rows = 4, ...props }, ref) {
  return (
    <UiTextarea
      ref={ref}
      rows={rows}
      className={cn(inputClasses(invalid), 'min-h-0 py-2.5 leading-relaxed', className)}
      {...props}
    />
  );
});
