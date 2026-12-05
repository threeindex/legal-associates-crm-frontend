import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the department name'),
  code: z.string().trim().min(2, 'Enter a short code').max(6, 'Use 6 characters or fewer'),
  description: z.string().optional(),
});
