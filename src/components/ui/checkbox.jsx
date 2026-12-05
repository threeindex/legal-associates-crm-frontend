import { Check, Minus } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { cn } from '@/utils/cn';

/**
 * Shared app checkbox (Radix). Use this instead of native <input type="checkbox">.
 * Supports checked / unchecked / indeterminate via the `checked` prop.
 */
function Checkbox({ className, ...props }) {
  return (
    <CheckboxPrimitive.Root
      data-slot='checkbox'
      className={cn(
        'peer inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border border-line-strong bg-white outline-none transition-colors',
        'focus-visible:ring-2 focus-visible:ring-brand-500/30',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'data-[state=checked]:border-brand-600 data-[state=checked]:bg-brand-600',
        'data-[state=indeterminate]:border-brand-600 data-[state=indeterminate]:bg-brand-600',
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot='checkbox-indicator'
        className='flex items-center justify-center text-white'
      >
        {props.checked === 'indeterminate' ? (
          <Minus className='size-3' strokeWidth={3} />
        ) : (
          <Check className='size-3' strokeWidth={3} />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
