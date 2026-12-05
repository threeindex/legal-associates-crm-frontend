import { cn } from '@/utils/cn';
import { Tabs as UiTabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

/**
 * Underline tabs on the shadcn Tabs primitive (Radix). Keyboard arrows move between tabs.
 * tabs: [{ id, label, icon, count, hidden }]
 */
export default function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn('border-b border-line', className)}>
      <UiTabs value={value} onValueChange={onChange}>
        <TabsList
          variant='line'
          className='no-scrollbar group-data-[orientation=horizontal]/tabs:h-auto -mb-px h-auto w-full justify-start gap-0 overflow-x-auto rounded-none bg-transparent p-0'
        >
          {tabs
            .filter((t) => !t.hidden)
            .map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className='group h-auto flex-none gap-1.5 whitespace-nowrap rounded-none border-0 border-b-2 border-transparent bg-transparent px-3.5 py-3 text-[13px] font-semibold text-ink-muted shadow-none after:hidden hover:border-line-strong hover:text-ink focus-visible:bg-brand-50/60 focus-visible:ring-0 focus-visible:!outline-none data-[state=active]:border-brand data-[state=active]:bg-transparent data-[state=active]:text-brand data-[state=active]:shadow-none sm:gap-2 sm:px-4 sm:text-sm'
              >
                {tab.icon ? <tab.icon size={15} className='sm:h-4 sm:w-4' /> : null}
                {tab.label}
                {tab.count !== undefined ? (
                  <span className='rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 group-data-[state=active]:bg-brand-100 group-data-[state=active]:text-brand sm:text-xs'>
                    {tab.count}
                  </span>
                ) : null}
              </TabsTrigger>
            ))}
        </TabsList>
      </UiTabs>
    </div>
  );
}

/** Pill style segmented control for compact filters. */
export function Segmented({ options, value, onChange, className, testIdPrefix }) {
  return (
    <div
      data-testid={testIdPrefix ? `${testIdPrefix}-segmented` : undefined}
      className={cn('no-scrollbar inline-flex max-w-full overflow-x-auto rounded-full border border-line bg-white p-1', className)}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type='button'
          data-testid={testIdPrefix ? `${testIdPrefix}-${o.value}` : undefined}
          onClick={() => onChange(o.value)}
          className={cn(
            'whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:px-3.5 sm:text-[13px]',
            value === o.value ? 'bg-brand text-white shadow-sm' : 'text-ink-soft hover:bg-slate-100'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
