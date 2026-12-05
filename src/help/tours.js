/**
 * Page tours. Each step targets a `data-tour-id` on the page.
 * Title/body are `{ en, hi, gu }` teach-style strings for non-tech users.
 *
 * Optional `access(auth)` on a tour: skip the whole tour if the user cannot use the page.
 * Optional `when(auth)` on a step: hide that step when the control is not available to them.
 */

const can = (auth, key) => Boolean(auth?.can?.(key));
const canModule = (auth, module) => Boolean(auth?.canAccessModule?.(module));

export const PAGE_TOURS = [
  {
    id: 'dashboard',
    routeMatch: (path) => path === '/',
    steps: [
      {
        id: 'welcome',
        target: 'dashboard-header',
        title: {
          en: 'This is your home screen',
          hi: 'यह आपकी होम स्क्रीन है',
          gu: 'આ તમારી હોમ સ્ક્રીન છે',
        },
        body: {
          en: 'Every morning, start here. The greeting and organisation name remind you which office you are working in.',
          hi: 'हर सुबह यहीं से शुरू करें। अभिवादन और संगठन का नाम बताता है आप किस ऑफिस में हैं।',
          gu: 'દર સવારે અહીંથી શરૂ કરો. અભિવાદન અને સંસ્થાનું નામ યાદ અપાવે છે કે તમે કયા ઓફિસમાં છો.',
        },
      },
      {
        id: 'stats',
        target: 'dashboard-stats',
        title: {
          en: 'Numbers that need your eye',
          hi: 'वे संख्याएँ जो ध्यान माँगती हैं',
          gu: 'જે સંખ્યાઓ ધ્યાન માંગે છે',
        },
        body: {
          en: 'These boxes show what your role can see — clients, renewals, filings or unpaid bills. Tap a box to open the full list.',
          hi: 'ये बॉक्स वही दिखाते हैं जो आपकी भूमिका देख सकती है — क्लाइंट, नवीनीकरण, फाइलिंग या बकाया बिल। पूरी सूची के लिए बॉक्स पर क्लिक करें।',
          gu: 'આ બોક્સ તમારી ભૂમિકા જોઈ શકે તે જ બતાવે છે — ક્લાયન્ટ, રિન્યુઅલ, ફાઇલિંગ કે બાકી બિલ. પૂરી યાદી માટે બોક્સ પર ક્લિક કરો.',
        },
      },
      {
        id: 'actions',
        target: 'dashboard-actions',
        when: (auth) =>
          can(auth, 'parties.create') ||
          (can(auth, 'legal.documents.create') && canModule(auth, 'legal')) ||
          can(auth, 'billing.invoices.create'),
        title: {
          en: 'Start a common task',
          hi: 'एक आम काम शुरू करें',
          gu: 'એક સામાન્ય કામ શરૂ કરો',
        },
        body: {
          en: 'These buttons start work you are allowed to do — for example a new client, document or invoice — without hunting through menus.',
          hi: 'ये बटन वही काम शुरू करते हैं जो आपको करने की अनुमति है — जैसे नया क्लाइंट, दस्तावेज़ या इनवॉइस।',
          gu: 'આ બટનો તમને કરવાની છૂટ હોય તે કામ શરૂ કરે છે — જેમ કે નવો ક્લાયન્ટ, દસ્તાવેજ કે ઇન્વોઇસ.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Help is always at the top right',
          hi: 'सहायता हमेशा ऊपर दाएँ है',
          gu: 'મદદ હંમેશા ઉપર જમણે છે',
        },
        body: {
          en: 'Tap the Help icon any time for plain guides, or to restart this tour in English, Hindi or Gujarati.',
          hi: 'कभी भी Help आइकन दबाएँ — सरल गाइड या यह टूर Eng / हिं / ગુ में फिर चलाएँ।',
          gu: 'ક્યારેય Help આઇકન દબાવો — સરળ માર્ગદર્શિકા અથવા આ ટૂર Eng / હિં / ગુમાં ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'clients',
    routeMatch: (path) => path === '/clients' || path.startsWith('/legal/clients') || path.startsWith('/taxation/clients'),
    access: (auth) => can(auth, 'parties.view'),
    steps: [
      {
        id: 'list',
        target: 'clients-page',
        title: {
          en: 'Your shared client list',
          hi: 'आपकी साझा क्लाइंट सूची',
          gu: 'તમારી સામાન્ય ક્લાયન્ટ યાદી',
        },
        body: {
          en: 'Everyone in the office uses this same list. Legal and Taxation both look here, so a client is typed only once.',
          hi: 'पूरा ऑफिस यही सूची उपयोग करता है। Legal और Taxation दोनों यहीं देखते हैं — क्लाइंट एक बार लिखें।',
          gu: 'આખું ઓફિસ આ જ યાદી વાપરે છે. Legal અને Taxation બંને અહીં જુએ છે — ક્લાયન્ટ એક જ વાર લખો.',
        },
      },
      {
        id: 'add',
        target: 'clients-add',
        when: (auth) => can(auth, 'parties.create'),
        title: {
          en: 'Add a new client',
          hi: 'नया क्लाइंट जोड़ें',
          gu: 'નવો ક્લાયન્ટ ઉમેરો',
        },
        body: {
          en: 'Press this button. A side panel opens on the right. Fill the starred fields, then Save. You can edit the card later.',
          hi: 'यह बटन दबाएँ। दाएँ साइड पैनल खुलेगा। तारे वाले फ़ील्ड भरें, Save करें। बाद में कार्ड संपादित कर सकते हैं।',
          gu: 'આ બટન દબાવો. જમણી સાઇડ પેનલ ખુલશે. તારા વાળા ફીલ્ડ ભરો, Save કરો. પછીથી કાર્ડ સુધારી શકો.',
        },
      },
      {
        id: 'search',
        target: 'clients-search',
        title: {
          en: 'Find someone quickly',
          hi: 'किसी को जल्दी खोजें',
          gu: 'કોઈને ઝડપથી શોધો',
        },
        body: {
          en: 'Type a name or phone number in the search box. Filters narrow the list by type, status or branch.',
          hi: 'खोज बॉक्स में नाम या फ़ोन लिखें। फ़िल्टर प्रकार, स्थिति या शाखा से सूची छोटा करते हैं।',
          gu: 'શોધ બોક્સમાં નામ કે ફોન લખો. ફિલ્ટર પ્રકાર, સ્થિતિ કે શાખા પ્રમાણે યાદી ઘટાડે છે.',
        },
      },
    ],
  },
  {
    id: 'legal-dashboard',
    routeMatch: (path) => path === '/legal' || path === '/legal/',
    access: (auth) => canModule(auth, 'legal'),
    steps: [
      {
        id: 'welcome',
        target: 'legal-dashboard',
        title: {
          en: 'Legal department home',
          hi: 'Legal विभाग का होम',
          gu: 'Legal વિભાગનું હોમ',
        },
        body: {
          en: 'Start here for legal work. Drafts, reviews, renewals and fees that need a call show up as count boxes.',
          hi: 'कानूनी काम यहीं से शुरू करें। ड्राफ्ट, समीक्षा, नवीनीकरण और शुल्क बॉक्स में दिखते हैं।',
          gu: 'કાનૂની કામ અહીંથી શરૂ કરો. ડ્રાફ્ટ, સમીક્ષા, રિન્યુઅલ અને ફી બોક્સમાં દેખાય છે.',
        },
      },
      {
        id: 'stats',
        target: 'legal-dashboard-stats',
        title: {
          en: 'What needs attention today',
          hi: 'आज किस पर ध्यान दें',
          gu: 'આજે શેના પર ધ્યાન આપવું',
        },
        body: {
          en: 'Tap a box to open the matching list — for example drafts or upcoming renewals.',
          hi: 'बॉक्स पर टैप करें — ड्राफ्ट या आने वाले नवीनीकरण की सूची खुलेगी।',
          gu: 'બોક્સ પર ટૅપ કરો — ડ્રાફ્ટ કે આવનારા રિન્યુઅલની યાદી ખુલશે.',
        },
      },
      {
        id: 'new-doc',
        target: 'legal-dashboard-new',
        when: (auth) => can(auth, 'legal.documents.create'),
        title: {
          en: 'Start a new legal document',
          hi: 'नया कानूनी दस्तावेज़ शुरू करें',
          gu: 'નવો કાનૂની દસ્તાવેજ શરૂ કરો',
        },
        body: {
          en: 'Use New document when a client needs a paper. You will pick the client and a published template.',
          hi: 'क्लाइंट को पत्र चाहिए तो New document दबाएँ। क्लाइंट और प्रकाशित टेम्पलेट चुनेंगे।',
          gu: 'ક્લાયન્ટને કાગળ જોઈએ તો New document દબાવો. ક્લાયન્ટ અને પ્રકાશિત ટેમ્પલેટ પસંદ કરશો.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Help is always at the top right',
          hi: 'सहायता हमेशा ऊपर दाएँ है',
          gu: 'મદદ હંમેશા ઉપર જમણે છે',
        },
        body: {
          en: 'Restart this tour or open plain guides from the Help icon any time.',
          hi: 'Help आइकन से यह टूर फिर चलाएँ या सरल गाइड खोलें।',
          gu: 'Help આઇકનથી આ ટૂર ફરી ચલાવો અથવા સરળ માર્ગદર્શિકા ખોલો.',
        },
      },
    ],
  },
  {
    id: 'legal-documents',
    routeMatch: (path) => path.startsWith('/legal/documents'),
    access: (auth) => canModule(auth, 'legal') && can(auth, 'legal.documents.view'),
    steps: [
      {
        id: 'list',
        target: 'documents-page',
        title: {
          en: 'All legal papers in one list',
          hi: 'सभी कानूनी पत्र एक सूची में',
          gu: 'બધા કાનૂની કાગળ એક યાદીમાં',
        },
        body: {
          en: 'Each row is one document for one client. Status tells you if it is still a draft or already final.',
          hi: 'हर पंक्ति एक क्लाइंट का एक दस्तावेज़ है। स्थिति बताती है ड्राफ्ट है या फाइनल।',
          gu: 'દરેક હરોળ એક ક્લાયન્ટનો એક દસ્તાવેજ છે. સ્થિતિ કહે છે કે ડ્રાફ્ટ છે કે ફાઇનલ.',
        },
      },
      {
        id: 'new',
        target: 'documents-new',
        when: (auth) => can(auth, 'legal.documents.create'),
        title: {
          en: 'Start a new document',
          hi: 'नया दस्तावेज़ शुरू करें',
          gu: 'નવો દસ્તાવેજ શરૂ કરો',
        },
        body: {
          en: 'Choose the client and a published template. The app prepares a draft you can edit before marking Final.',
          hi: 'क्लाइंट और प्रकाशित टेम्पलेट चुनें। ऐप ड्राफ्ट बनाता है — Final से पहले संपादित करें।',
          gu: 'ક્લાયન્ટ અને પ્રકાશિત ટેમ્પલેટ પસંદ કરો. એપ ડ્રાફ્ટ બનાવે છે — Final પહેલાં સુધારો.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top-right icon any time, or restart this tour from the Help Center article.',
          hi: 'ऊपर दाएँ Help आइकन से कभी भी खोलें, या Help Center लेख से यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણા Help આઇકનથી ક્યારેય ખોલો, અથવા Help Center લેખથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'legal-templates',
    routeMatch: (path) => path === '/legal/templates' || path === '/legal/templates/',
    access: (auth) => canModule(auth, 'legal') && can(auth, 'legal.templates.view'),
    steps: [
      {
        id: 'list',
        target: 'templates-header',
        title: {
          en: 'Templates are the wording bank',
          hi: 'टेम्पलेट शब्दों का बैंक हैं',
          gu: 'ટેમ્પલેટ શબ્દોની બૅન્ક છે',
        },
        body: {
          en: 'Every new document picks a published template. Drafts stay private until someone publishes them.',
          hi: 'हर नया दस्तावेज़ प्रकाशित टेम्पलेट चुनता है। ड्राफ्ट प्रकाशित होने तक निजी रहते हैं।',
          gu: 'દરેક નવો દસ્તાવેજ પ્રકાશિત ટેમ્પલેટ પસંદ કરે છે. ડ્રાફ્ટ પ્રકાશિત થાય ત્યાં સુધી ખાનગી રહે.',
        },
      },
      {
        id: 'categories',
        target: 'templates-status-filters',
        title: {
          en: 'Filter by draft or published',
          hi: 'ड्राफ्ट या प्रकाशित से छानें',
          gu: 'ડ્રાફ્ટ કે પ્રકાશિતથી ફિલ્ટર કરો',
        },
        body: {
          en: 'Use these chips to see only Published, Draft or Unpublished templates. Categories are in the left rail.',
          hi: 'इन चिप्स से केवल Published, Draft या Unpublished देखें। श्रेणियाँ बाएँ रेल में हैं।',
          gu: 'આ ચિપ્સથી ફક્ત Published, Draft કે Unpublished જુઓ. શ્રેણીઓ ડાબી રેલમાં છે.',
        },
      },
      {
        id: 'new',
        target: 'templates-new',
        when: (auth) => can(auth, 'legal.templates.create'),
        title: {
          en: 'Add a new template',
          hi: 'नया टेम्पलेट जोड़ें',
          gu: 'નવું ટેમ્પલેટ ઉમેરો',
        },
        body: {
          en: 'Create a draft, write the wording, then publish when the office is ready to use it on documents.',
          hi: 'ड्राफ्ट बनाएँ, शब्द लिखें, ऑफिस तैयार हो तो प्रकाशित करें ताकि दस्तावेज़ों पर लगे।',
          gu: 'ડ્રાફ્ટ બનાવો, લખાણ લખો, ઓફિસ તૈયાર હોય ત્યારે પ્રકાશિત કરો જેથી દસ્તાવેજ પર વપરાય.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top right any time to restart this tour.',
          hi: 'ऊपर दाएँ Help से कभी भी यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણે Helpથી ક્યારેય આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'legal-renewals',
    routeMatch: (path) => path.startsWith('/legal/renewals'),
    access: (auth) => canModule(auth, 'legal') && can(auth, 'legal.renewals.view'),
    steps: [
      {
        id: 'list',
        target: 'renewals-page',
        title: {
          en: 'Agreements that need a follow-up',
          hi: 'समझौते जिन्हें फॉलो-अप चाहिए',
          gu: 'કરારો કે જેને ફૉલો-અપ જોઈએ',
        },
        body: {
          en: 'When a final document has an end date, it appears here so someone can call the client or renew in time.',
          hi: 'फाइनल दस्तावेज़ की अंतिम तारीख होने पर वह यहाँ आता है — समय पर कॉल या नवीनीकरण के लिए।',
          gu: 'ફાઇનલ દસ્તાવેજની અંતિમ તારીખ હોય ત્યારે અહીં આવે — સમયસર કૉલ કે રિન્યુ માટે.',
        },
      },
      {
        id: 'kpis',
        target: 'renewals-kpis',
        title: {
          en: 'Filter by how urgent it is',
          hi: 'जरूरत के अनुसार छानें',
          gu: 'જરૂર પ્રમાણે ફિલ્ટર કરો',
        },
        body: {
          en: 'Tap Overdue or Due soon to shrink the list. Open a row for notes, snooze or WhatsApp wording.',
          hi: 'Overdue या Due soon टैप करें। पंक्ति खोलकर नोट, स्नूज़ या WhatsApp ड्राफ्ट देखें।',
          gu: 'Overdue કે Due soon ટૅપ કરો. હરોળ ખોલીને નોંધ, સ્નૂઝ કે WhatsApp ડ્રાફ્ટ જુઓ.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Help is always at the top right',
          hi: 'सहायता हमेशा ऊपर दाएँ है',
          gu: 'મદદ હંમેશા ઉપર જમણે છે',
        },
        body: {
          en: 'Restart this tour from Help whenever a new colleague joins the renewal queue.',
          hi: 'नया साथी नवीनीकरण कतार में आए तो Help से यह टूर फिर चलाएँ।',
          gu: 'નવો સાથી રિન્યુઅલ કતારમાં આવે તો Helpથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'legal-reports',
    routeMatch: (path) => path.startsWith('/legal/reports'),
    access: (auth) => canModule(auth, 'legal') && can(auth, 'reports.view'),
    steps: [
      {
        id: 'page',
        target: 'legal-reports-page',
        title: {
          en: 'Legal reports for the office',
          hi: 'ऑफिस के लिए Legal रिपोर्ट',
          gu: 'ઓફિસ માટે Legal રિપોર્ટ',
        },
        body: {
          en: 'Switch tabs for documents, renewals or agreement fees. Change the period at the top before you export.',
          hi: 'दस्तावेज़, नवीनीकरण या शुल्क के लिए टैब बदलें। निर्यात से पहले ऊपर अवधि चुनें।',
          gu: 'દસ્તાવેજ, રિન્યુઅલ કે ફી માટે ટૅબ બદલો. એક્સપોર્ટ પહેલાં ઉપર અવધિ પસંદ કરો.',
        },
      },
      {
        id: 'period',
        target: 'legal-reports-period',
        title: {
          en: 'Pick the date window',
          hi: 'तारीख की खिड़की चुनें',
          gu: 'તારીખની વિંડો પસંદ કરો',
        },
        body: {
          en: 'This month, last quarter or all time — the tables refresh to match. Export to CSV when your role allows.',
          hi: 'इस महीने, पिछली तिमाही या सब — तालिकाएँ उसी अनुसार बदलती हैं। अनुमति हो तो CSV निर्यात करें।',
          gu: 'આ મહિનો, છેલ્લી ત્રિમાસિક કે બધું — કોષ્ટકો તે પ્રમાણે બદલાય. છૂટ હોય તો CSV એક્સપોર્ટ કરો.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top right to restart this tour.',
          hi: 'ऊपर दाएँ Help से यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણે Helpથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'billing',
    routeMatch: (path) => path.startsWith('/billing'),
    access: (auth) => can(auth, 'billing.quotations.view') || can(auth, 'billing.invoices.view'),
    steps: [
      {
        id: 'quotes',
        target: 'quotations-page',
        when: (auth) => can(auth, 'billing.quotations.view'),
        title: {
          en: 'Quotations are price offers',
          hi: 'कोटेशन कीमत का प्रस्ताव है',
          gu: 'કોટેશન કિંમતની ઓફર છે',
        },
        body: {
          en: 'Create a quotation when you want to propose fees. After the client accepts, convert it into an invoice.',
          hi: 'शुल्क प्रस्तावित करने के लिए कोटेशन बनाएँ। क्लाइंट स्वीकारे तो इनवॉइस में बदलें।',
          gu: 'ફી પ્રસ્તાવિત કરવા કોટેશન બનાવો. ક્લાયન્ટ સ્વીકારે તો ઇન્વોઇસમાં બદલો.',
        },
      },
      {
        id: 'new-quote',
        target: 'quotations-new',
        when: (auth) => can(auth, 'billing.quotations.create'),
        title: {
          en: 'Make a new quotation',
          hi: 'नया कोटेशन बनाएँ',
          gu: 'નવું કોટેશન બનાવો',
        },
        body: {
          en: 'Pick the client, add line items (rows of work), check the tax, then save. You can send or print later.',
          hi: 'क्लाइंट चुनें, लाइन आइटम जोड़ें, कर जाँचें, सहेजें। बाद में भेज या प्रिंट कर सकते हैं।',
          gu: 'ક્લાયન્ટ પસંદ કરો, લાઇન આઇટમ ઉમેરો, ટેક્સ તપાસો, સાચવો. પછીથી મોકલી કે પ્રિન્ટ કરી શકો.',
        },
      },
      {
        id: 'path',
        target: 'tour-help',
        title: {
          en: 'Remember the money path',
          hi: 'पैसे का रास्ता याद रखें',
          gu: 'પૈસાનો માર્ગ યાદ રાખો',
        },
        body: {
          en: 'Quotation → accepted → Invoice → Payment. Open Help (top right) for the full article if you want to read slowly.',
          hi: 'कोटेशन → स्वीकार → इनवॉइस → भुगतान। धीरे पढ़ने के लिए ऊपर दाएँ Help खोलें।',
          gu: 'કોટેશન → સ્વીકાર → ઇન્વોઇસ → પેમેન્ટ. ધીમે વાંચવા ઉપર જમણે Help ખોલો.',
        },
      },
    ],
  },
  {
    id: 'tax-dashboard',
    routeMatch: (path) => path === '/taxation' || path === '/taxation/',
    access: (auth) => canModule(auth, 'taxation'),
    steps: [
      {
        id: 'welcome',
        target: 'tax-dashboard',
        title: {
          en: 'Taxation department home',
          hi: 'Taxation विभाग का होम',
          gu: 'Taxation વિભાગનું હોમ',
        },
        body: {
          en: 'See overdue filings, due-soon work and what was filed this month before you dig into the full list.',
          hi: 'पूरी सूची खोलने से पहले Overdue, जल्द देय और इस महीने Filed काम देखें।',
          gu: 'પૂરી યાદી ખોલતા પહેલાં Overdue, જલ્દી બાકી અને આ મહિને Filed કામ જુઓ.',
        },
      },
      {
        id: 'stats',
        target: 'tax-dashboard-stats',
        title: {
          en: 'Counts that need your eye',
          hi: 'संख्याएँ जो ध्यान माँगती हैं',
          gu: 'સંખ્યાઓ જે ધ્યાન માંગે છે',
        },
        body: {
          en: 'Tap a box to jump into Filing Management with that status already filtered.',
          hi: 'बॉक्स टैप करें — Filing Management उसी स्थिति के फ़िल्टर के साथ खुलेगा।',
          gu: 'બોક્સ ટૅપ કરો — Filing Management તે જ સ્થિતિના ફિલ્ટર સાથે ખુલશે.',
        },
      },
      {
        id: 'actions',
        target: 'tax-dashboard-actions',
        when: (auth) => can(auth, 'taxation.filings.create') || can(auth, 'taxation.clients.create'),
        title: {
          en: 'Keep tasks and clients ready',
          hi: 'कार्य और क्लाइंट तैयार रखें',
          gu: 'કાર્ય અને ક્લાયન્ટ તૈયાર રાખો',
        },
        body: {
          en: 'Generate tasks refreshes due filings from schedules. Add tax client starts a profile for someone new.',
          hi: 'Generate tasks शेड्यूल से देय फाइलिंग ताज़ा करता है। Add tax client नए क्लाइंट का प्रोफ़ाइल शुरू करता है।',
          gu: 'Generate tasks શેડ્યૂલથી બાકી ફાઇલિંગ તાજું કરે. Add tax client નવા ક્લાયન્ટનું પ્રોફાઇલ શરૂ કરે.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Help is always at the top right',
          hi: 'सहायता हमेशा ऊपर दाएँ है',
          gu: 'મદદ હંમેશા ઉપર જમણે છે',
        },
        body: {
          en: 'Restart this tour or read the tax filings guide from Help any time.',
          hi: 'Help से यह टूर फिर चलाएँ या टैक्स फाइलिंग गाइड पढ़ें।',
          gu: 'Helpથી આ ટૂર ફરી ચલાવો અથવા ટેક્સ ફાઇલિંગ માર્ગદર્શિકા વાંચો.',
        },
      },
    ],
  },
  {
    id: 'tax-registrations',
    routeMatch: (path) => path.startsWith('/taxation/registrations'),
    access: (auth) => canModule(auth, 'taxation') && can(auth, 'taxation.clients.view'),
    steps: [
      {
        id: 'list',
        target: 'registrations-page',
        title: {
          en: 'GST and other registrations',
          hi: 'GST और अन्य रजिस्ट्रेशन',
          gu: 'GST અને અન્ય રજિસ્ટ્રેશન',
        },
        body: {
          en: 'Each row is a registration on a tax client. Schedules attached here create the recurring filing tasks.',
          hi: 'हर पंक्ति टैक्स क्लाइंट का रजिस्ट्रेशन है। यहाँ लगे शेड्यूल आवर्ती फाइलिंग बनाते हैं।',
          gu: 'દરેક હરોળ ટેક્સ ક્લાયન્ટનું રજિસ્ટ્રેશન છે. અહીં જોડાયેલા શેડ્યૂલ નિયમિત ફાઇલિંગ બનાવે છે.',
        },
      },
      {
        id: 'new',
        target: 'registrations-new',
        when: (auth) => can(auth, 'taxation.clients.create'),
        title: {
          en: 'Add a registration',
          hi: 'रजिस्ट्रेशन जोड़ें',
          gu: 'રજિસ્ટ્રેશન ઉમેરો',
        },
        body: {
          en: 'Create a tax profile on the client first, then add the GST (or other) registration number here.',
          hi: 'पहले क्लाइंट पर टैक्स प्रोफ़ाइल बनाएँ, फिर यहाँ GST (या अन्य) नंबर जोड़ें।',
          gu: 'પહેલા ક્લાયન્ટ પર ટેક્સ પ્રોફાઇલ બનાવો, પછી અહીં GST (કે અન્ય) નંબર ઉમેરો.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top right to restart this tour.',
          hi: 'ऊपर दाएँ Help से यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણે Helpથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'tax-filings',
    routeMatch: (path) => path.startsWith('/taxation/filings'),
    access: (auth) => canModule(auth, 'taxation') && can(auth, 'taxation.filings.view'),
    steps: [
      {
        id: 'list',
        target: 'filings-page',
        title: {
          en: 'Filings that need action',
          hi: 'फाइलिंग जिन्हें काम चाहिए',
          gu: 'ફાઇલિંગ જેને કામ જોઈએ',
        },
        body: {
          en: 'This list shows returns and filings with due dates. Overdue items need attention first.',
          hi: 'यह सूची देय तिथियों वाली रिटर्न/फाइलिंग दिखाती है। पहले Overdue पर ध्यान दें।',
          gu: 'આ યાદી નિયત તારીખવાળી રિટર્ન/ફાઇલિંગ બતાવે છે. પહેલા Overdue પર ધ્યાન આપો.',
        },
      },
      {
        id: 'status',
        target: 'filings-filters',
        title: {
          en: 'Filter by how urgent it is',
          hi: 'जरूरत के अनुसार छानें',
          gu: 'જરૂર પ્રમાણે ફિલ્ટર કરો',
        },
        body: {
          en: 'Use status filters to see only overdue, due soon, or already filed items.',
          hi: 'स्थिति फ़िल्टर से केवल विलंबित, जल्द देय, या पहले से Filed आइटम देखें।',
          gu: 'સ્થિતિ ફિલ્ટરથી ફક્ત મોડાં, જલ્દી બાકી, અથવા Filed વસ્તુઓ જુઓ.',
        },
      },
      {
        id: 'calendar',
        target: 'filings-calendar',
        title: {
          en: 'Prefer a month view?',
          hi: 'महीने का दृश्य चाहिए?',
          gu: 'મહિનાનું વ્યૂ જોઈએ?',
        },
        body: {
          en: 'Open Calendar view to see due dates on a grid, then come back here for the full table.',
          hi: 'Calendar view से देय तिथियाँ ग्रिड में देखें, पूरी तालिका के लिए यहीं लौटें।',
          gu: 'Calendar viewથી નિયત તારીખો ગ્રિડમાં જુઓ, પૂરી કોષ્ટક માટે અહીં પાછા આવો.',
        },
      },
      {
        id: 'mark',
        target: 'tour-help',
        when: (auth) => can(auth, 'taxation.filings.edit') || can(auth, 'taxation.filings.create'),
        title: {
          en: 'When the work is submitted',
          hi: 'जब काम जमा हो जाए',
          gu: 'જ્યારે કામ જમા થઈ જાય',
        },
        body: {
          en: 'Open the filing and mark it Filed. Enter the acknowledgement number so your office keeps proof.',
          hi: 'फाइलिंग खोलें और Filed करें। acknowledgement नंबर लिखें ताकि सबूत रहे।',
          gu: 'ફાઇલિંગ ખોલો અને Filed કરો. acknowledgement નંબર લખો જેથી પુરાવો રહે.',
        },
      },
    ],
  },
  {
    id: 'tax-calendar',
    routeMatch: (path) => path.startsWith('/taxation/calendar'),
    access: (auth) => canModule(auth, 'taxation') && can(auth, 'taxation.filings.view'),
    steps: [
      {
        id: 'page',
        target: 'filing-calendar-page',
        title: {
          en: 'Due dates on a calendar',
          hi: 'कैलेंडर पर देय तिथियाँ',
          gu: 'કૅલેન્ડર પર નિયત તારીખો',
        },
        body: {
          en: 'Each chip is a filing due that day. Tap it to open details and mark progress.',
          hi: 'हर चिप उस दिन देय फाइलिंग है। विवरण खोलने और प्रगति दर्ज करने के लिए टैप करें।',
          gu: 'દરેક ચિપ તે દિવસે બાકી ફાઇલિંગ છે. વિગત ખોલવા અને પ્રગતિ નોંધવા ટૅપ કરો.',
        },
      },
      {
        id: 'nav',
        target: 'filing-calendar-nav',
        title: {
          en: 'Move month by month',
          hi: 'महीना-दर-महीना घूमें',
          gu: 'મહિનેથી મહિને ફરો',
        },
        body: {
          en: 'Use the arrows or This month. Filter by assignee when one person owns the queue.',
          hi: 'तीर या This month उपयोग करें। एक व्यक्ति की कतार हो तो असाइनी से फ़िल्टर करें।',
          gu: 'તીર અથવા This month વાપરો. એક વ્યક્તિની કતાર હોય તો અસાઇનીથી ફિલ્ટર કરો.',
        },
      },
      {
        id: 'list',
        target: 'filing-calendar-list',
        title: {
          en: 'Prefer a table instead?',
          hi: 'तालिका चाहिए?',
          gu: 'કોષ્ટક જોઈએ?',
        },
        body: {
          en: 'List view opens Filing Management with search, filters and export.',
          hi: 'List view Filing Management खोलता है — खोज, फ़िल्टर और निर्यात के साथ।',
          gu: 'List view Filing Management ખોલે છે — શોધ, ફિલ્ટર અને એક્સપોર્ટ સાથે.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top right to restart this tour.',
          hi: 'ऊपर दाएँ Help से यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણે Helpથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'tax-reports',
    routeMatch: (path) => path.startsWith('/taxation/reports'),
    access: (auth) => canModule(auth, 'taxation') && can(auth, 'reports.view'),
    steps: [
      {
        id: 'page',
        target: 'tax-reports-page',
        title: {
          en: 'Compliance at a glance',
          hi: 'अनुपालन एक नज़र में',
          gu: 'અનુપાલન એક નજરે',
        },
        body: {
          en: 'See on-time vs late filings, then drill by filing type, client or overdue list.',
          hi: 'समय पर बनाम विलंबित फाइलिंग देखें, फिर प्रकार, क्लाइंट या Overdue सूची खोलें।',
          gu: 'સમયસર વિરુદ્ધ મોડી ફાઇલિંગ જુઓ, પછી પ્રકાર, ક્લાયન્ટ કે Overdue યાદી ખોલો.',
        },
      },
      {
        id: 'period',
        target: 'tax-reports-period',
        title: {
          en: 'Pick the date window',
          hi: 'तारीख की खिड़की चुनें',
          gu: 'તારીખની વિંડો પસંદ કરો',
        },
        body: {
          en: 'Change the period before you export. Figures cover tasks that have already fallen due.',
          hi: 'निर्यात से पहले अवधि बदलें। आँकड़े उन्हीं कार्यों के हैं जिनकी देय तिथि बीत चुकी।',
          gu: 'એક્સપોર્ટ પહેલાં અવધિ બદલો. આંકડા એ કાર્યોના છે જેમની નિયત તારીખ વીતી ગઈ.',
        },
      },
      {
        id: 'help',
        target: 'tour-help',
        title: {
          en: 'Need this explanation again?',
          hi: 'फिर से समझना हो?',
          gu: 'ફરી સમજવું હોય?',
        },
        body: {
          en: 'Open Help from the top right to restart this tour.',
          hi: 'ऊपर दाएँ Help से यह टूर फिर चलाएँ।',
          gu: 'ઉપર જમણે Helpથી આ ટૂર ફરી ચલાવો.',
        },
      },
    ],
  },
  {
    id: 'settings',
    routeMatch: (path) => path.startsWith('/settings'),
    access: (auth) =>
      can(auth, 'settings.organisation.manage') ||
      can(auth, 'settings.users.manage') ||
      can(auth, 'settings.branches.manage') ||
      can(auth, 'settings.roles.manage') ||
      can(auth, 'settings.audit.view'),
    steps: [
      {
        id: 'rail',
        target: 'settings-rail',
        title: {
          en: 'Settings are grouped by topic',
          hi: 'सेटिंग्स विषय के अनुसार समूह में हैं',
          gu: 'સેટિંગ્સ વિષય પ્રમાણે જૂથમાં છે',
        },
        body: {
          en: 'Use the left rail to jump between the areas your role can manage — profile, people, billing or system tools.',
          hi: 'बाएँ रेल से वही क्षेत्र खोलें जो आपकी भूमिका संभाल सकती है — प्रोफ़ाइल, लोग, बिलिंग या सिस्टम।',
          gu: 'ડાબી રેલથી તમારી ભૂમિકા સંભાળી શકે તે જ વિસ્તાર ખોલો — પ્રોફાઇલ, લોકો, બિલિંગ કે સિસ્ટમ.',
        },
      },
      {
        id: 'profile',
        target: 'settings-profile-page',
        when: (auth) => can(auth, 'settings.organisation.manage'),
        title: {
          en: 'Organisation profile prints on bills',
          hi: 'संगठन प्रोफ़ाइल बिल पर छपती है',
          gu: 'સંસ્થા પ્રોફાઇલ બિલ પર છપાય છે',
        },
        body: {
          en: 'Save the legal name, address, PAN and GSTIN carefully. Quotations and invoices use these details.',
          hi: 'कानूनी नाम, पता, PAN और GSTIN ध्यान से सहेजें। कोटेशन और इनवॉइस इन्हीं विवरणों का उपयोग करते हैं।',
          gu: 'કાનૂની નામ, સરનામું, PAN અને GSTIN કાળજીપૂર્વક સાચવો. કોટેશન અને ઇન્વોઇસ આ જ વિગતો વાપરે છે.',
        },
      },
      {
        id: 'next',
        target: 'tour-help',
        when: (auth) => can(auth, 'settings.users.manage') || can(auth, 'settings.branches.manage'),
        title: {
          en: 'Then branches and people',
          hi: 'फिर शाखाएँ और लोग',
          gu: 'પછી શાખાઓ અને લોકો',
        },
        body: {
          en: 'Add a branch, invite users, and check payment modes when your role allows it. Help (top right) explains each step.',
          hi: 'अनुमति हो तो शाखा जोड़ें, उपयोगकर्ता आमंत्रित करें, भुगतान तरीके जाँचें। ऊपर दाएँ Help हर कदम समझाता है।',
          gu: 'છૂટ હોય તો શાખા ઉમેરો, વપરાશકર્તા આમંત્રિત કરો, ચુકવણી રીતો તપાસો. ઉપર જમણે Help દરેક પગલું સમજાવે છે.',
        },
      },
    ],
  },
];

/** Keep only steps the current user is allowed to see. */
export function filterTourForAuth(tour, auth) {
  if (!tour) return null;
  if (typeof tour.access === 'function' && !tour.access(auth)) return null;
  const steps = (tour.steps || []).filter((step) => {
    if (typeof step.when !== 'function') return true;
    try {
      return Boolean(step.when(auth));
    } catch {
      return false;
    }
  });
  if (!steps.length) return null;
  return { ...tour, steps };
}

export function getTour(id, auth) {
  const raw = PAGE_TOURS.find((t) => t.id === id) || null;
  return auth ? filterTourForAuth(raw, auth) : raw;
}

export function tourForPath(pathname, auth) {
  const path = pathname || '/';
  const raw = PAGE_TOURS.find((t) => t.routeMatch(path)) || null;
  return auth ? filterTourForAuth(raw, auth) : raw;
}
