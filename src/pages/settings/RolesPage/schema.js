import { z } from 'zod';

export const nameSchema = z.object({
  name: z.string().trim().min(3, 'Enter the role name'),
  description: z.string().optional(),
});
