import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter the template name'),
  categoryId: z.string().min(1, 'Choose a category'),
  description: z.string().optional(),
});
