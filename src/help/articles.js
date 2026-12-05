/**
 * Teach-style Help Center articles for non-technical users.
 * Each string field is `{ en, hi, gu }`. Body is an array of paragraphs.
 */
export const HELP_ARTICLES = [
  {
    slug: 'getting-started',
    topic: 'basics',
    relatedTour: 'dashboard',
    relatedPath: '/',
    title: {
      en: 'Your first day in this app',
      hi: 'इस ऐप में आपका पहला दिन',
      gu: 'આ એપમાં તમારો પહેલો દિવસ',
    },
    summary: {
      en: 'A calm walkthrough of the home screen so you know where to look each morning.',
      hi: 'होम स्क्रीन की सरल समझ — हर सुबह कहाँ देखें।',
      gu: 'હોમ સ્ક્રીનની સરળ સમજ — દર સવારે ક્યાં જોવું.',
    },
    body: [
      {
        en: 'This app keeps client work for Legal, Taxation and Billing in one place. You do not need to be a computer expert. Think of each menu item as a filing cabinet for one kind of work.',
        hi: 'यह ऐप Legal, Taxation और Billing का काम एक जगह रखता है। कंप्यूटर विशेषज्ञ होने की ज़रूरत नहीं। हर मेनू आइटम एक अलग फ़ाइल कैबिनेट की तरह है।',
        gu: 'આ એપ Legal, Taxation અને Billingનું કામ એક જગ્યાએ રાખે છે. કમ્પ્યુટર નિષ્ણાત હોવું જરૂરી નથી. દરેક મેન્યૂ એક અલગ ફાઇલ કેબિનેટ જેવું છે.',
      },
      {
        en: 'Start on the Dashboard. The coloured boxes show counts that need attention: renewals, filings, unpaid invoices. The buttons at the top start common tasks: new client, new document, new invoice.',
        hi: 'Dashboard से शुरू करें। रंगीन बॉक्स दिखाते हैं कि क्या ध्यान माँगता है: नवीनीकरण, फाइलिंग, बकाया बिल। ऊपर के बटन आम काम शुरू करते हैं।',
        gu: 'Dashboardથી શરૂ કરો. રંગીન બોક્સ બતાવે છે કે શું ધ્યાન માંગે છે: રિન્યુઅલ, ફાઇલિંગ, બાકી ઇન્વોઇસ. ઉપરના બટનો સામાન્ય કામ શરૂ કરે છે.',
      },
      {
        en: 'If you get lost, open Help from the top-right icon. You can also run a short page tour that points at the buttons on the screen and explains them in English, Hindi or Gujarati. The first time you open a screen, that tour starts on its own.',
        hi: 'अगर आप खो जाएँ, ऊपर दाएँ Help आइकन खोलें। पेज टूर भी चला सकते हैं — स्क्रीन के बटन पर उँगली रखेगा और Eng / हिं / ગુ में समझाएगा। किसी स्क्रीन पर पहली बार आने पर टूर अपने आप शुरू होता है।',
        gu: 'જો અટવાઈ જાઓ તો ઉપર જમણે Help આઇકન ખોલો. પેજ ટૂર પણ ચલાવી શકો — સ્ક્રીનના બટનો પર નિશાની કરી Eng / હિં / ગુમાં સમજાવશે. કોઈ સ્ક્રીન પર પહેલી વાર આવો ત્યારે ટૂર પોતે શરૂ થાય છે.',
      },
    ],
  },
  {
    slug: 'clients',
    topic: 'clients',
    relatedTour: 'clients',
    relatedPath: '/clients',
    title: {
      en: 'Clients: enter a person or company once',
      hi: 'Clients: व्यक्ति या कंपनी एक बार दर्ज करें',
      gu: 'Clients: વ્યક્તિ કે કંપની એક વાર નોંધો',
    },
    summary: {
      en: 'One shared client list for Legal and Taxation. Add carefully; everyone else reuses the same record.',
      hi: 'Legal और Taxation की साझा सूची। ध्यान से जोड़ें; बाकी सब उसी रिकॉर्ड का उपयोग करते हैं।',
      gu: 'Legal અને Taxationની સામાન્ય યાદી. કાળજીપૂર્વક ઉમેરો; બીજા બધા એ જ રેકોર્ડ વાપરે છે.',
    },
    body: [
      {
        en: 'A “client” is anyone you do legal or tax work for — a person or a company. You type their name, contact details and tax IDs once. Later, documents and filings link back to this same card.',
        hi: '“क्लाइंट” वह व्यक्ति या कंपनी है जिसके लिए आप कानूनी या कर काम करते हैं। नाम, संपर्क और टैक्स ID एक बार लिखें। बाद में दस्तावेज़ और फाइलिंग इसी कार्ड से जुड़ते हैं।',
        gu: '“ક્લાયન્ટ” એ વ્યક્તિ કે કંપની છે જેના માટે તમે કાનૂની કે કર કામ કરો છો. નામ, સંપર્ક અને ટેક્સ ID એક વાર લખો. પછી દસ્તાવેજ અને ફાઇલિંગ આ જ કાર્ડ સાથે જોડાય છે.',
      },
      {
        en: 'Press “Add client” (or “New client”). A side panel opens. Fill the required fields marked with a star, then Save. You can open the client later to edit or assign an owner.',
        hi: '“Add client” दबाएँ। साइड पैनल खुलेगा। तारे वाले ज़रूरी फ़ील्ड भरें, फिर Save। बाद में खोलकर संपादित या मालिक बदल सकते हैं।',
        gu: '“Add client” દબાવો. સાઇડ પેનલ ખુલશે. તારા વાળા જરૂરી ફીલ્ડ ભરો, પછી Save. પછીથી ખોલીને સુધારી કે માલિક બદલી શકો.',
      },
      {
        en: 'Use search and filters when the list grows. “Archived” clients stay in history but are hidden from day-to-day work.',
        hi: 'सूची बढ़ने पर खोज और फ़िल्टर उपयोग करें। Archived क्लाइंट इतिहास में रहते हैं, रोज़मर्रा की सूची से छिप जाते हैं।',
        gu: 'યાદી વધે ત્યારે શોધ અને ફિલ્ટર વાપરો. Archived ક્લાયન્ટ ઇતિહાસમાં રહે છે, રોજિંદા કામમાંથી છુપાય છે.',
      },
    ],
  },
  {
    slug: 'legal-documents',
    topic: 'legal',
    relatedTour: 'legal-documents',
    relatedPath: '/legal/documents',
    title: {
      en: 'Legal documents: draft to final',
      hi: 'कानूनी दस्तावेज़: ड्राफ्ट से फाइनल तक',
      gu: 'કાનૂની દસ્તાવેજ: ડ્રાફ્ટથી ફાઇનલ સુધી',
    },
    summary: {
      en: 'Create papers from a published template, fill details, then mark Final when ready.',
      hi: 'प्रकाशित टेम्पलेट से पत्र बनाएँ, विवरण भरें, तैयार होने पर Final करें।',
      gu: 'પ્રકાશિત ટેમ્પલેટથી કાગળ બનાવો, વિગત ભરો, તૈયાર થાય ત્યારે Final કરો.',
    },
    body: [
      {
        en: 'Legal documents start from a template your office has approved. That keeps wording consistent. Choose the client, pick a published template, and the app prepares a draft for you.',
        hi: 'कानूनी दस्तावेज़ ऑफिस द्वारा स्वीकृत टेम्पलेट से शुरू होते हैं। शब्दों में एकरूपता रहती है। क्लाइंट चुनें, प्रकाशित टेम्पलेट लें — ऐप ड्राफ्ट तैयार करता है।',
        gu: 'કાનૂની દસ્તાવેજ ઓફિસે મંજૂર કરેલા ટેમ્પલેટથી શરૂ થાય છે. શબ્દોમાં એકરૂપતા રહે. ક્લાયન્ટ પસંદ કરો, પ્રકાશિત ટેમ્પલેટ લો — એપ ડ્રાફ્ટ તૈયાર કરે છે.',
      },
      {
        en: 'While status is Draft you can edit the text. When the paper is correct, mark it Final. Final papers can be renewed later from the Renewals list when the end date approaches.',
        hi: 'स्थिति Draft हो तो पाठ संपादित कर सकते हैं। सही होने पर Final करें। अंतिम तारीख नज़दीक आने पर Renewals सूची से नवीनीकरण कर सकते हैं।',
        gu: 'સ્થિતિ Draft હોય ત્યારે લખાણ સુધારી શકો. સાચું થાય ત્યારે Final કરો. અંતિમ તારીખ નજીક આવે ત્યારે Renewals યાદીમાંથી રિન્યુ કરી શકો.',
      },
      {
        en: 'If the list is empty, create the first document with “New document”, or ask an Organisation Admin to publish a template first.',
        hi: 'सूची खाली हो तो “New document” से पहला दस्तावेज़ बनाएँ, या Admin से टेम्पलेट प्रकाशित करवाएँ।',
        gu: 'યાદી ખાલી હોય તો “New document”થી પહેલો દસ્તાવેજ બનાવો, અથવા Adminને ટેમ્પલેટ પ્રકાશિત કરાવો.',
      },
    ],
  },
  {
    slug: 'billing-quote-to-cash',
    topic: 'billing',
    relatedTour: 'billing',
    relatedPath: '/billing/quotations',
    title: {
      en: 'Billing: quotation to invoice to payment',
      hi: 'बिलिंग: कोटेशन से बिल से भुगतान',
      gu: 'બિલિંગ: કોટેશનથી ઇન્વોઇસથી ચુકવણી',
    },
    summary: {
      en: 'Offer a quotation, convert it when accepted, then record money received.',
      hi: 'कोटेशन दें, स्वीकार होने पर बिल बनाएँ, फिर प्राप्त पैसे दर्ज करें।',
      gu: 'કોટેશન આપો, સ્વીકાર થાય ત્યારે ઇન્વોઇસ બનાવો, પછી મળેલા પૈસા નોંધો.',
    },
    body: [
      {
        en: 'A quotation is a price offer you send to a client. An invoice is the formal bill after they accept. A payment is the money you mark as received against that bill.',
        hi: 'कोटेशन क्लाइंट को भेजी गई कीमत का प्रस्ताव है। इनवॉइस स्वीकार के बाद का औपचारिक बिल है। भुगतान उस बिल के विरुद्ध मिला पैसा है।',
        gu: 'કોટેશન ક્લાયન્ટને મોકલેલી કિંમતની ઓફર છે. ઇન્વોઇસ સ્વીકાર પછીનું ઔપચારિક બિલ છે. પેમેન્ટ તે બિલ સામે મળેલા પૈસા છે.',
      },
      {
        en: 'Usual path: create a quotation → client accepts → convert to invoice → record payment. You can also create an invoice directly when there was no quotation.',
        hi: 'आम रास्ता: कोटेशन बनाएँ → क्लाइंट स्वीकारे → इनवॉइस में बदलें → भुगतान दर्ज करें। बिना कोटेशन के सीधा इनवॉइस भी बना सकते हैं।',
        gu: 'સામાન્ય માર્ગ: કોટેશન બનાવો → ક્લાયન્ટ સ્વીકારે → ઇન્વોઇસમાં બદલો → પેમેન્ટ નોંધો. કોટેશન વગર સીધું ઇન્વોઇસ પણ બનાવી શકો.',
      },
      {
        en: 'Line items are the rows of work or fees. Tax is calculated from the rates your office set under Settings. Ask an Organisation Admin if GST numbers look wrong.',
        hi: 'लाइन आइटम काम या शुल्क की पंक्तियाँ हैं। कर Settings में तय दरों से लगता है। GST गलत लगे तो Organisation Admin से पूछें।',
        gu: 'લાઇન આઇટમ કામ કે ફીની હરોળ છે. ટેક્સ Settingsમાં નક્કી દરથી લાગે છે. GST ખોટું લાગે તો Organisation Adminને પૂછો.',
      },
    ],
  },
  {
    slug: 'tax-filings',
    topic: 'taxation',
    relatedTour: 'tax-filings',
    relatedPath: '/taxation/filings',
    title: {
      en: 'Tax filings: what is due and what is late',
      hi: 'टैक्स फाइलिंग: क्या देय है, क्या विलंबित',
      gu: 'ટેક્સ ફાઇલિંગ: શું બાકી છે, શું મોડું',
    },
    summary: {
      en: 'Track each return or filing by due date. Mark Filed when the work is submitted.',
      hi: 'हर रिटर्न/फाइलिंग को देय तिथि से ट्रैक करें। जमा होने पर Filed करें।',
      gu: 'દરેક રિટર્ન/ફાઇલિંગને નિયત તારીખથી ટ્રેક કરો. જમા થાય ત્યારે Filed કરો.',
    },
    body: [
      {
        en: 'Before filings appear, the client needs a tax profile and a registration (for example GST). Then you schedule the recurring returns. The Filings page lists what is open.',
        hi: 'फाइलिंग दिखने से पहले क्लाइंट का टैक्स प्रोफ़ाइल और रजिस्ट्रेशन (जैसे GST) चाहिए। फिर आवर्ती रिटर्न शेड्यूल करें। Filings पेज खुली चीज़ें दिखाता है।',
        gu: 'ફાઇલિંગ દેખાય તે પહેલાં ક્લાયન્ટનું ટેક્સ પ્રોફાઇલ અને રજિસ્ટ્રેશન (જેમ કે GST) જોઈએ. પછી નિયમિત રિટર્ન શેડ્યૂલ કરો. Filings પેજ ખુલ્લી વસ્તુઓ બતાવે છે.',
      },
      {
        en: '“Due soon” means the deadline is near. “Overdue” means the deadline has passed and the item still needs action. Open a row to enter acknowledgement details when you mark Filed.',
        hi: '“Due soon” = समय नज़दीक। “Overdue” = समय बीत चुका, काम बाकी। Filed करते समय acknowledgement विवरण दर्ज करें।',
        gu: '“Due soon” = સમય નજીક. “Overdue” = સમય વીતી ગયો, કામ બાકી. Filed કરતી વખતે acknowledgement વિગત લખો.',
      },
    ],
  },
  {
    slug: 'org-setup',
    topic: 'settings',
    relatedTour: 'settings',
    relatedPath: '/settings/profile',
    title: {
      en: 'Set up your organisation (for admins)',
      hi: 'संगठन सेटअप (एडमिन के लिए)',
      gu: 'સંસ્થા સેટઅપ (એડમિન માટે)',
    },
    summary: {
      en: 'Profile, branches, people and payment modes — do these before day-to-day work.',
      hi: 'प्रोफ़ाइल, शाखाएँ, लोग और भुगतान तरीके — रोज़ाना काम से पहले।',
      gu: 'પ્રોફાઇલ, શાખાઓ, લોકો અને ચુકવણી રીતો — રોજિંદા કામ પહેલાં.',
    },
    body: [
      {
        en: 'Organisation Admin should finish setup early. Open Settings from the left menu. First save the organisation profile (name, address, PAN, GSTIN). These print on quotations and invoices.',
        hi: 'Organisation Admin को जल्दी सेटअप पूरा करना चाहिए। Settings खोलें। पहले संगठन प्रोफ़ाइल सहेजें (नाम, पता, PAN, GSTIN)। ये कोटेशन और बिल पर छपते हैं।',
        gu: 'Organisation Adminએ વહેલું સેટઅપ પૂરું કરવું જોઈએ. Settings ખોલો. પહેલા સંસ્થા પ્રોફાઇલ સાચવો (નામ, સરનામું, PAN, GSTIN). આ કોટેશન અને ઇન્વોઇસ પર છપાય છે.',
      },
      {
        en: 'Add at least one branch and link departments. Invite colleagues under Users. Check Billing settings and payment modes so money can be recorded correctly.',
        hi: 'कम से कम एक शाखा जोड़ें और विभाग लिंक करें। Users में सहयोगियों को आमंत्रित करें। Billing सेटिंग्स और भुगतान तरीके जाँचें।',
        gu: 'ઓછામાં ઓછી એક શાખા ઉમેરો અને વિભાગો લિંક કરો. Usersમાં સહકર્મીઓને આમંત્રિત કરો. Billing સેટિંગ્સ અને ચુકવણી રીતો તપાસો.',
      },
      {
        en: 'When the Getting Started checklist on the Dashboard is complete, your office is ready for clients and documents.',
        hi: 'Dashboard पर Getting Started सूची पूरी होने पर ऑफिस क्लाइंट और दस्तावेज़ों के लिए तैयार है।',
        gu: 'Dashboard પર Getting Started યાદી પૂરી થાય ત્યારે ઓફિસ ક્લાયન્ટ અને દસ્તાવેજ માટે તૈયાર છે.',
      },
    ],
  },
];

export function getArticle(slug) {
  return HELP_ARTICLES.find((a) => a.slug === slug) || null;
}

export function searchArticles(query) {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  if (!q) return HELP_ARTICLES;
  return HELP_ARTICLES.filter((a) => {
    const hay = [a.slug, a.topic, a.title?.en, a.title?.hi, a.title?.gu, a.summary?.en, a.summary?.hi, a.summary?.gu]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}
