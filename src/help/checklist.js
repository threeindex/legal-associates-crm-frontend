/**
 * Getting Started checklist items for organisation admins.
 * `doneWhen` keys are resolved by GettingStartedCard against live signals.
 */
export const GETTING_STARTED_ITEMS = [
  {
    id: 'profile',
    doneWhen: 'hasOrgProfile',
    to: '/settings/profile',
    helpSlug: 'org-setup',
    tourId: 'settings',
    title: {
      en: 'Save your organisation profile',
      hi: 'संगठन प्रोफ़ाइल सहेजें',
      gu: 'સંસ્થા પ્રોફાઇલ સાચવો',
    },
    hint: {
      en: 'Name, address, PAN and GSTIN appear on quotations and invoices.',
      hi: 'नाम, पता, PAN और GSTIN कोटेशन और बिल पर दिखते हैं।',
      gu: 'નામ, સરનામું, PAN અને GSTIN કોટેશન અને બિલ પર દેખાય છે.',
    },
  },
  {
    id: 'branch',
    doneWhen: 'hasBranch',
    to: '/settings/branches',
    helpSlug: 'org-setup',
    title: {
      en: 'Add your first branch',
      hi: 'पहली शाखा जोड़ें',
      gu: 'પહેલી શાખા ઉમેરો',
    },
    hint: {
      en: 'A branch is an office location. Link departments so Legal and Tax can work.',
      hi: 'शाखा ऑफिस स्थान है। विभाग लिंक करें ताकि Legal और Tax काम कर सकें।',
      gu: 'શાખા ઓફિસ સ્થાન છે. વિભાગો લિંક કરો જેથી Legal અને Tax કામ કરી શકે.',
    },
  },
  {
    id: 'users',
    doneWhen: 'hasExtraUser',
    to: '/settings/users',
    helpSlug: 'org-setup',
    title: {
      en: 'Invite a colleague',
      hi: 'सहयोगी को आमंत्रित करें',
      gu: 'સહકર્મીને આમંત્રિત કરો',
    },
    hint: {
      en: 'Send an invite so someone else can sign in and share the work.',
      hi: 'आमंत्रण भेजें ताकि कोई और साइन इन कर काम बाँट सके।',
      gu: 'આમંત્રણ મોકલો જેથી બીજું કોઈ સાઇન ઇન કરી કામ વહેંચી શકે.',
    },
  },
  {
    id: 'client',
    doneWhen: 'hasClient',
    to: '/clients?new=1',
    helpSlug: 'clients',
    tourId: 'clients',
    title: {
      en: 'Add your first client',
      hi: 'पहला क्लाइंट जोड़ें',
      gu: 'પહેલો ક્લાયન્ટ ઉમેરો',
    },
    hint: {
      en: 'Enter the person or company once. Legal and Taxation will reuse this card.',
      hi: 'व्यक्ति या कंपनी एक बार दर्ज करें। Legal और Taxation यही कार्ड उपयोग करेंगे।',
      gu: 'વ્યક્તિ કે કંપની એક વાર નોંધો. Legal અને Taxation આ જ કાર્ડ વાપરશે.',
    },
  },
  {
    id: 'tour-home',
    doneWhen: 'sawDashboardTour',
    to: '/',
    helpSlug: 'getting-started',
    tourId: 'dashboard',
    title: {
      en: 'Take the home screen tour',
      hi: 'होम स्क्रीन का टूर लें',
      gu: 'હોમ સ્ક્રીનનો ટૂર લો',
    },
    hint: {
      en: 'A short guided walk in English, Hindi or Gujarati.',
      hi: 'Eng / हिं / ગુ में छोटा निर्देशित दौरा।',
      gu: 'Eng / હિં / ગુમાં ટૂંકો માર્ગદર્શિત ટૂર.',
    },
  },
];

export const CHECKLIST_INTRO = {
  title: {
    en: 'Getting started',
    hi: 'शुरुआत करें',
    gu: 'શરૂઆત કરો',
  },
  body: {
    en: 'Follow these steps once so your office is ready. Tick marks appear when each step is done. You can hide this list when you finish.',
    hi: 'ऑफिस तैयार करने के लिए ये कदम एक बार पूरा करें। पूरा होने पर टिक दिखेगा। समाप्त होने पर सूची छिपा सकते हैं।',
    gu: 'ઓફિસ તૈયાર કરવા આ પગલાં એક વાર પૂરા કરો. પૂરું થાય ત્યારે ટિક દેખાશે. પૂરું થયા પછી યાદી છુપાવી શકો.',
  },
  learnBasics: {
    en: 'Learn the basics',
    hi: 'मूल बातें सीखें',
    gu: 'મૂળ વાતો શીખો',
  },
  dismiss: {
    en: 'Hide this checklist',
    hi: 'यह सूची छिपाएँ',
    gu: 'આ યાદી છુપાવો',
  },
  showMe: {
    en: 'Show me',
    hi: 'दिखाएँ',
    gu: 'બતાવો',
  },
  open: {
    en: 'Open',
    hi: 'खोलें',
    gu: 'ખોલો',
  },
};
