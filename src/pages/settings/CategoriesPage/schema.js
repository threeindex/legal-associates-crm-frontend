import { z } from 'zod';

export const schema = z
  .object({
    name: z.string().trim().min(3, 'Enter the category name'),
    prefix: z.string().trim().toUpperCase().regex(/^[A-Z]{2,4}$/, 'Use 2 to 4 letters'),
    padding: z.coerce.number().int().min(3, 'Use at least 3 digits').max(8, 'Use 8 digits or fewer'),
    hasRenewal: z.boolean(),
    renewalLeadDays: z.coerce.number().int().min(0).max(365),
    status: z.string().min(1),
    fields: z.array(
      z.object({
        key: z.string().optional(),
        label: z.string().trim().min(2, 'Name the field'),
        type: z.string().min(1),
        required: z.boolean(),
      })
    ),
  })
  .superRefine((v, ctx) => {
    const seen = new Set();
    v.fields.forEach((f, i) => {
      const k = f.label.trim().toLowerCase();
      if (seen.has(k)) ctx.addIssue({ code: 'custom', path: ['fields', i, 'label'], message: 'Two fields share this name' });
      seen.add(k);
    });
  });
