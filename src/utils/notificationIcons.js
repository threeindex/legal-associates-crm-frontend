import { BellRing, FileText, Landmark, ReceiptIndianRupee, UserCheck } from 'lucide-react';

/** Icon per notification category, shared by the notification popover and the Notifications page. */
export const NOTIFICATION_ICONS = {
  Renewal: BellRing,
  Filing: Landmark,
  Invoice: ReceiptIndianRupee,
  Assignment: UserCheck,
  Document: FileText,
};
