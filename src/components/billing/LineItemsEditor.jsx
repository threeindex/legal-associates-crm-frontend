import { Plus, Trash2 } from 'lucide-react';
import Button, { IconButton } from '@/components/common/Button';
import { TextInput } from '@/components/forms/Inputs';
import { calcLine } from '@/utils/calc';
import { formatINR } from '@/utils/format';

let counter = 0;
export const newLine = (gstRate = 18) => ({ id: `new_${Date.now()}_${counter++}`, description: '', sac: '', qty: 1, rate: '', discountPct: 0, gstRate });

const cell = 'px-2 py-2 align-top';

/** Editable line items. Renders stacked cards on mobile (< md) and a table on tablet/desktop. */
export default function LineItemsEditor({ items, onChange, gstRates = [0, 5, 12, 18, 28], defaultGstRate = 18, taxMode = 'intra', error, disabled }) {
  const set = (id, patch) => onChange(items.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const remove = (id) => onChange(items.filter((it) => it.id !== id));

  return (
    <div>
      {/* Mobile stacked line-item cards (< md) */}
      <div className='space-y-3 md:hidden'>
        {items.map((it, i) => {
          const line = calcLine(it, taxMode);
          const rateOptions = [...new Set([...gstRates, Number(it.gstRate)])].sort((a, b) => a - b);
          return (
            <div key={it.id} className='rounded-xl border border-line bg-slate-50/60 p-3.5'>
              <div className='mb-2.5 flex items-center justify-between gap-2'>
                <span className='text-xs font-bold uppercase tracking-wide text-ink-muted'>Line {i + 1}</span>
                <div className='flex items-center gap-2'>
                  <span className='text-sm font-bold tabular-nums text-ink'>{formatINR(line.total)}</span>
                  {!disabled ? (
                    <IconButton icon={Trash2} label={`Remove line ${i + 1}`} size='sm' disabled={items.length === 1} onClick={() => remove(it.id)} />
                  ) : null}
                </div>
              </div>
              <div className='space-y-2.5'>
                <div>
                  <label className='mb-1 block text-xs font-medium text-ink-muted'>Description</label>
                  <TextInput
                    aria-label={`Description, line ${i + 1}`}
                    value={it.description}
                    disabled={disabled}
                    onChange={(e) => set(it.id, { description: e.target.value })}
                    placeholder='Monthly GST return preparation and filing'
                  />
                </div>
                <div className='grid grid-cols-2 gap-2.5'>
                  <div>
                    <label className='mb-1 block text-xs font-medium text-ink-muted'>SAC</label>
                    <TextInput
                      aria-label={`SAC, line ${i + 1}`}
                      value={it.sac}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { sac: e.target.value.replace(/\D/g, '').slice(0, 8) })}
                      placeholder='998231'
                    />
                  </div>
                  <div>
                    <label className='mb-1 block text-xs font-medium text-ink-muted'>Qty</label>
                    <TextInput
                      aria-label={`Quantity, line ${i + 1}`}
                      type='number'
                      min='0'
                      step='any'
                      value={it.qty}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { qty: e.target.value })}
                    />
                  </div>
                </div>
                <div className='grid grid-cols-3 gap-2.5'>
                  <div>
                    <label className='mb-1 block text-xs font-medium text-ink-muted'>Rate</label>
                    <TextInput
                      aria-label={`Rate, line ${i + 1}`}
                      type='number'
                      min='0'
                      step='0.01'
                      value={it.rate}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { rate: e.target.value })}
                      placeholder='0.00'
                    />
                  </div>
                  <div>
                    <label className='mb-1 block text-xs font-medium text-ink-muted'>Disc. %</label>
                    <TextInput
                      aria-label={`Discount percent, line ${i + 1}`}
                      type='number'
                      min='0'
                      max='100'
                      step='any'
                      value={it.discountPct}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { discountPct: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className='mb-1 block text-xs font-medium text-ink-muted'>GST %</label>
                    <select
                      aria-label={`GST percent, line ${i + 1}`}
                      value={it.gstRate}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { gstRate: Number(e.target.value) })}
                      className='h-10 w-full rounded-lg border border-line-strong bg-white px-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50'
                    >
                      {rateOptions.map((r) => (
                        <option key={r} value={r}>
                          {r}%
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop & tablet table (>= md) */}
      <div className='relative hidden overflow-x-auto rounded-xl border border-line md:block'>
        <table className='w-full min-w-195 text-left text-sm'>
          <thead>
            <tr className='border-b border-line bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-ink-muted'>
              <th className='px-2 py-2.5'>Description</th>
              <th className='w-24 px-2 py-2.5'>SAC</th>
              <th className='w-20 px-2 py-2.5'>Qty</th>
              <th className='w-28 px-2 py-2.5'>Rate</th>
              <th className='w-20 px-2 py-2.5'>Disc. %</th>
              <th className='w-24 px-2 py-2.5'>GST %</th>
              <th className='w-32 px-2 py-2.5 text-right'>Amount</th>
              <th className='w-12 px-2 py-2.5'>
                <span className='sr-only'>Remove</span>
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-line'>
            {items.map((it, i) => {
              const line = calcLine(it, taxMode);
              return (
                <tr key={it.id}>
                  <td className={cell}>
                    <TextInput data-testid={`line-${i}-description`} aria-label={`Description, line ${i + 1}`} value={it.description} disabled={disabled} onChange={(e) => set(it.id, { description: e.target.value })} placeholder='Monthly GST return preparation and filing' />
                  </td>
                  <td className={cell}>
                    <TextInput data-testid={`line-${i}-sac`} aria-label={`SAC, line ${i + 1}`} value={it.sac} disabled={disabled} onChange={(e) => set(it.id, { sac: e.target.value.replace(/\D/g, '').slice(0, 8) })} placeholder='998231' />
                  </td>
                  <td className={cell}>
                    <TextInput data-testid={`line-${i}-qty`} aria-label={`Quantity, line ${i + 1}`} type='number' min='0' step='any' value={it.qty} disabled={disabled} onChange={(e) => set(it.id, { qty: e.target.value })} />
                  </td>
                  <td className={cell}>
                    <TextInput data-testid={`line-${i}-rate`} aria-label={`Rate, line ${i + 1}`} type='number' min='0' step='0.01' value={it.rate} disabled={disabled} onChange={(e) => set(it.id, { rate: e.target.value })} placeholder='0.00' />
                  </td>
                  <td className={cell}>
                    <TextInput aria-label={`Discount percent, line ${i + 1}`} type='number' min='0' max='100' step='any' value={it.discountPct} disabled={disabled} onChange={(e) => set(it.id, { discountPct: e.target.value })} />
                  </td>
                  <td className={cell}>
                    <select
                      aria-label={`GST percent, line ${i + 1}`}
                      value={it.gstRate}
                      disabled={disabled}
                      onChange={(e) => set(it.id, { gstRate: Number(e.target.value) })}
                      className='h-10 w-full rounded-lg border border-line-strong bg-white px-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:bg-slate-50'
                    >
                      {[...new Set([...gstRates, Number(it.gstRate)])].sort((a, b) => a - b).map((r) => (
                        <option key={r} value={r}>
                          {r}%
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className={`${cell} pt-4 text-right font-semibold tabular-nums text-ink`}>{formatINR(line.total)}</td>
                  <td className={cell}>
                    {!disabled ? <IconButton icon={Trash2} label={`Remove line ${i + 1}`} size='sm' disabled={items.length === 1} onClick={() => remove(it.id)} /> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {error ? (
        <p role='alert' className='mt-2 text-xs font-medium text-danger-600'>
          {error}
        </p>
      ) : null}
      {!disabled ? (
        <Button data-testid='line-items-add' className='mt-3' size='sm' variant='secondary' icon={Plus} onClick={() => onChange([...items, newLine(defaultGstRate)])}>
          Add line
        </Button>
      ) : null}
    </div>
  );
}
