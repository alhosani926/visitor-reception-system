export const COUNTRY_CODES = [
  { code: '+971', en: 'United Arab Emirates', ar: 'الإمارات العربية المتحدة' },
  { code: '+966', en: 'Saudi Arabia', ar: 'المملكة العربية السعودية' },
  { code: '+965', en: 'Kuwait', ar: 'الكويت' },
  { code: '+973', en: 'Bahrain', ar: 'البحرين' },
  { code: '+974', en: 'Qatar', ar: 'قطر' },
  { code: '+968', en: 'Oman', ar: 'عُمان' },
  { code: '+20', en: 'Egypt', ar: 'مصر' },
  { code: '+91', en: 'India', ar: 'الهند' },
  { code: '+92', en: 'Pakistan', ar: 'باكستان' },
  { code: '+63', en: 'Philippines', ar: 'الفلبين' },
  { code: '+44', en: 'United Kingdom', ar: 'المملكة المتحدة' },
  { code: '+1', en: 'United States / Canada', ar: 'الولايات المتحدة / كندا' },
  { code: '+49', en: 'Germany', ar: 'ألمانيا' },
  { code: '+33', en: 'France', ar: 'فرنسا' },
  { code: '+39', en: 'Italy', ar: 'إيطاليا' },
  { code: '+34', en: 'Spain', ar: 'إسبانيا' },
  { code: '+86', en: 'China', ar: 'الصين' },
  { code: '+81', en: 'Japan', ar: 'اليابان' },
  { code: '+82', en: 'South Korea', ar: 'كوريا الجنوبية' },
  { code: '+61', en: 'Australia', ar: 'أستراليا' },
  { code: '+27', en: 'South Africa', ar: 'جنوب أفريقيا' }
];

export const DOCUMENT_TYPES = [
  { value: 'emirates_id', en: 'Emirates ID', ar: 'الهوية الإماراتية' },
  { value: 'passport', en: 'Passport', ar: 'جواز السفر' }
];

export const ROLES = ['admin', 'receptionist', 'security'];
export const VISIT_STATUSES = ['pending', 'inside', 'checked_out', 'rejected'];
export const CARD_STATUSES = ['available', 'in_use', 'inactive'];

export function isAllowedCountryCode(code) {
  return COUNTRY_CODES.some((item) => item.code === code);
}
