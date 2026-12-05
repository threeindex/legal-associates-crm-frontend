export const CLIENT_TYPES = ['Individual', 'Proprietorship', 'Partnership', 'LLP', 'Company', 'HUF', 'Trust', 'Society', 'Other'];

export const REFERRAL_TYPES = ['Advocate', 'Broker', 'Business partner', 'Existing client', 'Employee', 'Other'];

/** Indian states and union territories with their GST state codes. */
export const INDIAN_STATES = [
  ['Jammu and Kashmir', '01'],
  ['Himachal Pradesh', '02'],
  ['Punjab', '03'],
  ['Chandigarh', '04'],
  ['Uttarakhand', '05'],
  ['Haryana', '06'],
  ['Delhi', '07'],
  ['Rajasthan', '08'],
  ['Uttar Pradesh', '09'],
  ['Bihar', '10'],
  ['Sikkim', '11'],
  ['Arunachal Pradesh', '12'],
  ['Nagaland', '13'],
  ['Manipur', '14'],
  ['Mizoram', '15'],
  ['Tripura', '16'],
  ['Meghalaya', '17'],
  ['Assam', '18'],
  ['West Bengal', '19'],
  ['Jharkhand', '20'],
  ['Odisha', '21'],
  ['Chhattisgarh', '22'],
  ['Madhya Pradesh', '23'],
  ['Gujarat', '24'],
  ['Dadra and Nagar Haveli and Daman and Diu', '26'],
  ['Maharashtra', '27'],
  ['Karnataka', '29'],
  ['Goa', '30'],
  ['Lakshadweep', '31'],
  ['Kerala', '32'],
  ['Tamil Nadu', '33'],
  ['Puducherry', '34'],
  ['Andaman and Nicobar Islands', '35'],
  ['Telangana', '36'],
  ['Andhra Pradesh', '37'],
  ['Ladakh', '38'],
].map(([name, code]) => ({ name, code }));

export const STATE_OPTIONS = INDIAN_STATES.map((s) => ({ value: s.name, label: `${s.name} (${s.code})` }));

export const stateCodeOf = (name) => INDIAN_STATES.find((s) => s.name === name)?.code || '';

export const activeOptions = (rows, labelKey = 'name') =>
  rows.filter((r) => !r.status || r.status === 'Active').map((r) => ({ value: r.id, label: r[labelKey] }));

export const REGISTRATION_TYPES = ['GST Regular', 'GST Composition', 'GST Casual Taxable Person', 'GST Input Service Distributor'];

export const REGISTRATION_STATUSES = ['Active', 'Suspended', 'Cancelled'];

export const PAYMENT_MODES = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Card'];
