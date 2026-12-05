import { z } from 'zod';

export const schema = z.object({
  platformName: z.string().trim().min(3, 'Enter the platform name'),
  supportEmail: z.string().trim().min(1, 'Enter a support email').email('Enter a valid email address'),
  defaultTimeZone: z.string().min(1),
  defaultLocale: z.string().min(1),
  defaultCurrency: z.string().min(1),
  sessionTimeoutMinutes: z.coerce.number().int().min(5, 'Use at least 5 minutes').max(480, 'Use 480 minutes or fewer'),
  requireStrongPasswords: z.boolean(),
  allowOrgSelfRegistration: z.boolean(),
  maintenanceMessage: z.string().optional(),
});
