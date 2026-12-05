import { z } from 'zod';

export const schema = z.object({
  name: z.string().trim().min(3, 'Enter a name for the message'),
  category: z.string().min(1, 'Choose a category'),
  body: z.string().trim().min(10, 'Write the message text'),
});
