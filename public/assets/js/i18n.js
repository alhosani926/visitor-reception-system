const dictionaries = {
  en: {
    systemName: 'Visitor Reception & Access Management System',
    systemSubtitle: 'Guest registration, reception approval, and access card management',
    language: 'Language',
    english: 'English',
    arabic: 'العربية',
    submit: 'Submit',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    search: 'Search',
    refresh: 'Refresh',
    exportCsv: 'Export CSV',
    logout: 'Logout',
    login: 'Login',
    username: 'Username',
    password: 'Password',
    name: 'Name',
    role: 'Role',
    status: 'Status',
    actions: 'Actions',
    createdAt: 'Created',
    updatedAt: 'Updated',
    active: 'Active',
    inactive: 'Inactive',
    enabled: 'Enabled',
    disabled: 'Disabled',
    yes: 'Yes',
    no: 'No',
    adminLogin: 'Admin Login',
    receptionLogin: 'Reception Login',
    securityLogin: 'Security Login',
    firstAdminSetup: 'First Admin Setup',
    setupHint: 'Create the first administrator account. If a setup key is configured, enter it below.',
    setupKey: 'Setup key',
    createAdmin: 'Create admin',
    dashboard: 'Dashboard',
    users: 'Users',
    reports: 'Reports',
    settings: 'Settings',
    visitorRecords: 'Visitor records',
    visitHistory: 'Visit history',
    accessCards: 'Access cards',
    receptionScreens: 'Reception screens',
    hosts: 'Hosts / Employees',
    auditLogs: 'Audit logs',
    guestRegistration: 'Visitor Registration',
    guestIntro: 'Please enter your details. Your request will wait for reception confirmation.',
    countryCode: 'Country code',
    mobileNumber: 'Mobile number',
    phoneHint: 'Enter the number after the country code only. Example: 501234567',
    fullName: 'Full name',
    documentType: 'Document type',
    documentNumber: 'Document number',
    companyName: 'Company name',
    personBeingVisited: 'Person being visited',
    purpose: 'Purpose of visit',
    notes: 'Notes',
    optionalNotes: 'Optional notes',
    screen: 'Reception screen',
    selectScreen: 'Select screen',
    submitRegistration: 'Submit registration',
    returningVisitorFound: 'Returning visitor found. Please confirm the auto-filled details.',
    thankYouWait: 'Thank you. Please wait for reception confirmation.',
    adminDashboard: 'Admin Dashboard',
    receptionDashboard: 'Reception Dashboard',
    securityDashboard: 'Security Dashboard',
    pendingVisitors: 'Pending visitors',
    currentVisitors: 'Current visitors inside',
    checkedOutVisitors: 'Checked-out visitors',
    rejectedVisitors: 'Rejected visitors',
    visitorsToday: 'Visitors today',
    insideNow: 'Inside now',
    checkedOutToday: 'Checked out today',
    rejectedToday: 'Rejected today',
    recentVisits: 'Recent visits',
    pendingRequests: 'Pending requests',
    searchPlaceholder: 'Name, phone, document, card, or host',
    allStatuses: 'All statuses',
    pending: 'Pending',
    inside: 'Inside',
    checked_out: 'Checked out',
    rejected: 'Rejected',
    approve: 'Confirm entrance',
    reject: 'Reject',
    checkout: 'Check out',
    printBadge: 'Print pass',
    accessCardNumber: 'Access card number',
    receptionistNotes: 'Receptionist notes',
    rejectionReason: 'Rejection reason',
    approvedBy: 'Approved by',
    rejectedBy: 'Rejected by',
    submittedAt: 'Submitted at',
    checkInTime: 'Check-in time',
    checkOutTime: 'Check-out time',
    visitor: 'Visitor',
    phone: 'Phone',
    document: 'Document',
    company: 'Company',
    host: 'Host',
    card: 'Card',
    screenCode: 'Screen',
    createUser: 'Create user',
    resetPassword: 'Reset password',
    disable: 'Disable',
    enable: 'Enable',
    receptionist: 'Receptionist',
    security: 'Security',
    admin: 'Admin',
    addAccessCard: 'Add access card',
    label: 'Label',
    available: 'Available',
    in_use: 'In use',
    addScreen: 'Add screen',
    code: 'Code',
    englishName: 'English name',
    arabicName: 'Arabic name',
    receptionArea: 'Reception area',
    screenNumber: 'Screen number',
    addHost: 'Add host',
    department: 'Department',
    email: 'Email',
    fromDate: 'From',
    toDate: 'To',
    filter: 'Filter',
    noData: 'No records found.',
    loading: 'Loading...',
    required: 'Required',
    actionCompleted: 'Action completed.',
    qrComingSoon: 'QR verification will be connected in a future phase.',
    badgeTitle: 'Visitor Pass',
    dateTime: 'Date / Time',
    adminSetupExists: 'An admin user already exists. Please log in.',
    passwordPolicy: 'Minimum 10 characters, with letters and numbers.',
    emiratesId: 'Emirates ID',
    passport: 'Passport'
  },
  ar: {
    systemName: 'نظام استقبال وإدارة دخول الزوار',
    systemSubtitle: 'تسجيل الزوار، موافقة الاستقبال، وإدارة بطاقات الدخول',
    language: 'اللغة',
    english: 'English',
    arabic: 'العربية',
    submit: 'إرسال',
    save: 'حفظ',
    cancel: 'إلغاء',
    close: 'إغلاق',
    search: 'بحث',
    refresh: 'تحديث',
    exportCsv: 'تصدير CSV',
    logout: 'تسجيل الخروج',
    login: 'تسجيل الدخول',
    username: 'اسم المستخدم',
    password: 'كلمة المرور',
    name: 'الاسم',
    role: 'الدور',
    status: 'الحالة',
    actions: 'الإجراءات',
    createdAt: 'تاريخ الإنشاء',
    updatedAt: 'تاريخ التحديث',
    active: 'نشط',
    inactive: 'غير نشط',
    enabled: 'مفعل',
    disabled: 'معطل',
    yes: 'نعم',
    no: 'لا',
    adminLogin: 'دخول المدير',
    receptionLogin: 'دخول موظف الاستقبال',
    securityLogin: 'دخول الأمن',
    firstAdminSetup: 'إنشاء المدير الأول',
    setupHint: 'أنشئ حساب المدير الأول. إذا تم إعداد مفتاح التهيئة، يرجى إدخاله أدناه.',
    setupKey: 'مفتاح التهيئة',
    createAdmin: 'إنشاء المدير',
    dashboard: 'لوحة التحكم',
    users: 'المستخدمون',
    reports: 'التقارير',
    settings: 'الإعدادات',
    visitorRecords: 'سجلات الزوار',
    visitHistory: 'سجل الزيارات',
    accessCards: 'بطاقات الدخول',
    receptionScreens: 'شاشات الاستقبال',
    hosts: 'الموظفون المراد زيارتهم',
    auditLogs: 'سجل التدقيق',
    guestRegistration: 'تسجيل الزائر',
    guestIntro: 'يرجى إدخال بياناتك. سيبقى الطلب بانتظار تأكيد موظف الاستقبال.',
    countryCode: 'رمز الدولة',
    mobileNumber: 'رقم الهاتف المتحرك',
    phoneHint: 'أدخل الرقم بعد رمز الدولة فقط. مثال: 501234567',
    fullName: 'الاسم الكامل',
    documentType: 'نوع الوثيقة',
    documentNumber: 'رقم الوثيقة',
    companyName: 'اسم الشركة',
    personBeingVisited: 'الشخص المراد زيارته',
    purpose: 'الغرض من الزيارة',
    notes: 'ملاحظات',
    optionalNotes: 'ملاحظات اختيارية',
    screen: 'شاشة الاستقبال',
    selectScreen: 'اختر الشاشة',
    submitRegistration: 'إرسال التسجيل',
    returningVisitorFound: 'تم العثور على زائر سابق. يرجى تأكيد البيانات المعبأة تلقائياً.',
    thankYouWait: 'شكراً لك. يرجى انتظار تأكيد موظف الاستقبال.',
    adminDashboard: 'لوحة المدير',
    receptionDashboard: 'لوحة الاستقبال',
    securityDashboard: 'لوحة الأمن',
    pendingVisitors: 'الزوار بانتظار الموافقة',
    currentVisitors: 'الزوار الموجودون حالياً',
    checkedOutVisitors: 'الزوار الذين غادروا',
    rejectedVisitors: 'الطلبات المرفوضة',
    visitorsToday: 'زوار اليوم',
    insideNow: 'داخل المبنى الآن',
    checkedOutToday: 'غادروا اليوم',
    rejectedToday: 'مرفوض اليوم',
    recentVisits: 'أحدث الزيارات',
    pendingRequests: 'الطلبات المعلقة',
    searchPlaceholder: 'الاسم أو الهاتف أو الوثيقة أو البطاقة أو المستضيف',
    allStatuses: 'كل الحالات',
    pending: 'قيد الانتظار',
    inside: 'داخل المبنى',
    checked_out: 'تم الخروج',
    rejected: 'مرفوض',
    approve: 'تأكيد الدخول',
    reject: 'رفض',
    checkout: 'تسجيل الخروج',
    printBadge: 'طباعة التصريح',
    accessCardNumber: 'رقم بطاقة الدخول',
    receptionistNotes: 'ملاحظات موظف الاستقبال',
    rejectionReason: 'سبب الرفض',
    approvedBy: 'تمت الموافقة بواسطة',
    rejectedBy: 'تم الرفض بواسطة',
    submittedAt: 'وقت الإرسال',
    checkInTime: 'وقت الدخول',
    checkOutTime: 'وقت الخروج',
    visitor: 'الزائر',
    phone: 'الهاتف',
    document: 'الوثيقة',
    company: 'الشركة',
    host: 'المستضيف',
    card: 'البطاقة',
    screenCode: 'الشاشة',
    createUser: 'إنشاء مستخدم',
    resetPassword: 'إعادة تعيين كلمة المرور',
    disable: 'تعطيل',
    enable: 'تفعيل',
    receptionist: 'موظف استقبال',
    security: 'الأمن',
    admin: 'مدير',
    addAccessCard: 'إضافة بطاقة دخول',
    label: 'التسمية',
    available: 'متاحة',
    in_use: 'قيد الاستخدام',
    addScreen: 'إضافة شاشة',
    code: 'الرمز',
    englishName: 'الاسم بالإنجليزية',
    arabicName: 'الاسم بالعربية',
    receptionArea: 'منطقة الاستقبال',
    screenNumber: 'رقم الشاشة',
    addHost: 'إضافة موظف',
    department: 'القسم',
    email: 'البريد الإلكتروني',
    fromDate: 'من',
    toDate: 'إلى',
    filter: 'تصفية',
    noData: 'لا توجد سجلات.',
    loading: 'جار التحميل...',
    required: 'مطلوب',
    actionCompleted: 'تم تنفيذ الإجراء.',
    qrComingSoon: 'سيتم ربط التحقق من رمز QR في مرحلة لاحقة.',
    badgeTitle: 'تصريح زائر',
    dateTime: 'التاريخ / الوقت',
    adminSetupExists: 'يوجد مدير بالفعل. يرجى تسجيل الدخول.',
    passwordPolicy: '10 أحرف على الأقل، مع أحرف وأرقام.',
    emiratesId: 'الهوية الإماراتية',
    passport: 'جواز السفر'
  }
};

export function currentLang() {
  try {
    const saved = localStorage.getItem('vras_lang');
    return saved === 'ar' ? 'ar' : 'en';
  } catch (_error) {
    return 'en';
  }
}

export function setLang(lang) {
  const next = lang === 'ar' ? 'ar' : 'en';
  try {
    localStorage.setItem('vras_lang', next);
  } catch (_error) {
    // Ignore storage errors; language will still apply for this page render.
  }
  applyI18n();
}

export function t(key, vars = {}) {
  const lang = currentLang();
  let text = dictionaries[lang][key] || dictionaries.en[key] || key;
  for (const [name, value] of Object.entries(vars)) {
    text = text.replaceAll(`{${name}}`, value);
  }
  return text;
}

export function applyI18n(root = document) {
  const lang = currentLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.body?.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');

  root.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    node.setAttribute('placeholder', t(node.dataset.i18nPlaceholder));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((node) => {
    node.setAttribute('title', t(node.dataset.i18nTitle));
  });
  root.querySelectorAll('[data-lang]').forEach((button) => {
    button.classList.toggle('active', button.dataset.lang === lang);
  });
}

export function setupLanguageSwitcher(root = document) {
  root.querySelectorAll('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => setLang(button.dataset.lang));
  });
  applyI18n(root);
}

export function statusLabel(status) {
  return t(status || 'status');
}

export function roleLabel(role) {
  return t(role || 'role');
}
