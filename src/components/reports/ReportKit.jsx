import PageHeader from '@/components/common/PageHeader';
import Tabs from '@/components/common/Tabs';
import { Select } from '@/components/forms/Select';
import { PERIODS } from '@/utils/period';

/** Period filter shared by every report screen. */
export function PeriodSelect({ value, onChange, label = 'Period' }) {
  return (
    <div className='flex items-center gap-2'>
      <label htmlFor='report-period' className='text-[13px] font-semibold text-ink-soft'>
        {label}
      </label>
      <div className='w-48'>
        <Select id='report-period' value={value} onChange={onChange} options={PERIODS} />
      </div>
    </div>
  );
}

/** Shared compact shell for tabbed report pages (Legal, Taxation, Organisation). */
export function ReportPageShell({ title, subtitle, breadcrumbs, period, onPeriodChange, tabs, tab, onTabChange, children }) {
  return (
    <>
      <PageHeader
        compact
        title={title}
        subtitle={subtitle}
        breadcrumbs={breadcrumbs}
        actions={onPeriodChange ? <PeriodSelect value={period} onChange={onPeriodChange} /> : null}
      />
      {tabs?.length ? <Tabs className='mb-5' value={tab} onChange={onTabChange} tabs={tabs} /> : null}
      {children}
    </>
  );
}

/** Titled block that holds one report table. */
export function ReportBlock({ title, description, actions, children }) {
  return (
    <section className='space-y-3'>
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div>
          <h2 className='text-lg font-semibold text-ink'>{title}</h2>
          {description ? <p className='text-[13px] text-ink-muted'>{description}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}
