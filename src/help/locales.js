/** Languages used for Help Center, page tours, and Getting Started copy. */
export const HELP_LOCALES = ['en', 'hi', 'gu'];

export const HELP_LOCALE_LABELS = {
  en: 'Eng',
  hi: 'हिं',
  gu: 'ગુ',
};

export const HELP_LOCALE_FULL = {
  en: 'English',
  hi: 'हिन्दी',
  gu: 'ગુજરાતી',
};

/** Pick a string from `{ en, hi, gu }` (or a plain string) for the active locale. */
export function pick(locale, value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  const lang = HELP_LOCALES.includes(locale) ? locale : 'en';
  return value[lang] || value.en || '';
}

export function normalizeHelpLocale(lang) {
  const code = String(lang || '')
    .toLowerCase()
    .split('-')[0];
  return HELP_LOCALES.includes(code) ? code : 'en';
}
