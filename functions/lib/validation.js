import { CARD_STATUSES, DOCUMENT_TYPES, ROLES, VISIT_STATUSES, isAllowedCountryCode } from './constants.js';

export function cleanString(value, maxLength = 255) {
  if (value === undefined || value === null) return '';
  return String(value).trim().slice(0, maxLength);
}

export function requireString(body, key, label = key, maxLength = 255) {
  const value = cleanString(body[key], maxLength);
  if (!value) throw new ValidationError(`${label} is required.`);
  return value;
}

export function optionalString(body, key, maxLength = 1000) {
  const value = cleanString(body[key], maxLength);
  return value || null;
}

export function normalizeMobileNumber(value) {
  let number = cleanString(value, 32).replace(/[^0-9]/g, '');
  while (number.startsWith('0') && number.length > 1) {
    number = number.slice(1);
  }
  return number;
}

export function normalizePhone(countryCode, mobileNumber) {
  const cc = cleanString(countryCode, 8);
  if (!isAllowedCountryCode(cc)) {
    throw new ValidationError('Country code is not supported.');
  }
  const mobile = normalizeMobileNumber(mobileNumber);
  if (mobile.length < 5 || mobile.length > 15) {
    throw new ValidationError('Mobile number must contain 5 to 15 digits after the country code.');
  }
  return { country_code: cc, mobile_number: mobile, full_phone: `${cc}${mobile}` };
}

export function validateDocumentType(value) {
  const type = cleanString(value, 32);
  if (!DOCUMENT_TYPES.some((item) => item.value === type)) {
    throw new ValidationError('Document type is not valid.');
  }
  return type;
}

export function validateRole(value, allowed = ROLES) {
  const role = cleanString(value, 32);
  if (!allowed.includes(role)) {
    throw new ValidationError('User role is not valid.');
  }
  return role;
}

export function validateVisitStatus(value, allowAll = true) {
  const status = cleanString(value, 32);
  if (allowAll && (!status || status === 'all')) return 'all';
  if (!VISIT_STATUSES.includes(status)) {
    throw new ValidationError('Visit status is not valid.');
  }
  return status;
}

export function validateCardStatus(value) {
  const status = cleanString(value, 32) || 'available';
  if (!CARD_STATUSES.includes(status)) {
    throw new ValidationError('Access card status is not valid.');
  }
  return status;
}

export function parsePositiveInt(value, fallback = null, max = 500) {
  const number = Number.parseInt(value, 10);
  if (!Number.isFinite(number) || number <= 0) return fallback;
  return Math.min(number, max);
}

export function parseId(value, label = 'ID') {
  const id = Number.parseInt(value, 10);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError(`${label} is not valid.`);
  }
  return id;
}

export function escapeLike(value) {
  return cleanString(value, 100).replace(/[\\%_]/g, (match) => `\\${match}`);
}

export function maskDocument(documentNumber) {
  const value = cleanString(documentNumber, 100);
  if (value.length <= 4) return value ? '****' : '';
  return `${value.slice(0, 3)}${'*'.repeat(Math.max(4, value.length - 6))}${value.slice(-3)}`;
}

export class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
  }
}
