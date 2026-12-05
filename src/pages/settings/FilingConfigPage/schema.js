import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(2, 'Enter the filing name'),
  description: z.string().optional(),
  defaultFrequency: z.string().min(1),
  dueMonthsAfterEnd: z.coerce.number().int().min(0, 'Use 0 or more').max(18, 'Use 18 or fewer'),
  dueDay: z.coerce.number().int().min(1, 'Use a day from 1 to 31').max(31, 'Use a day from 1 to 31'),
  status: z.string().min(1),
});
