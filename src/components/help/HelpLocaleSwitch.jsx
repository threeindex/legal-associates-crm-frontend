import { cn } from '@/utils/cn';
import { HELP_LOCALES, HELP_LOCALE_LABELS } from '@/help';

/** Compact Eng | हिं | ગુ switch for help and tour cards. */
export default function HelpLocaleSwitch({ value, onChange, className, size = 'sm' }) {
  return (
    <div
      role='group'
      aria-label='Language'
      className={cn(
        'inline-flex rounded-lg border border-line bg-white p-0.5 shadow-xs',
        size === 'sm' ? 'text-[11px]' : 'text-xs',
        className
      )}
    >
      {HELP_LOCALES.map((code) => {
        const active = value === code;
        return (
          <button
            key={code}
            type='button'
            data-testid={`help-locale-${code}`}
            aria-pressed={active}
            onClick={() => onChange(code)}
            className={cn(
              'rounded-md px-2 font-semibold transition-colors',
              size === 'sm' ? 'py-0.5' : 'py-1',
              active ? 'bg-brand-600 text-white' : 'text-ink-muted hover:bg-slate-50 hover:text-ink'
            )}
          >
            {HELP_LOCALE_LABELS[code]}
          </button>
        );
      })}
    </div>
  );
}
