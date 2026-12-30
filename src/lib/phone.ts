export type PhoneDeliveryChannel = 'sms' | 'whatsapp';

export interface CountryDialCode {
  code: string;
  dial: string;
  name: string;
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  {code: 'KE', dial: '+254', name: 'Kenya'},
  {code: 'TZ', dial: '+255', name: 'Tanzania'},
  {code: 'UG', dial: '+256', name: 'Uganda'},
  {code: 'RW', dial: '+250', name: 'Rwanda'},
  {code: 'ET', dial: '+251', name: 'Ethiopia'},
  {code: 'ZA', dial: '+27', name: 'South Africa'},
  {code: 'NG', dial: '+234', name: 'Nigeria'},
  {code: 'GH', dial: '+233', name: 'Ghana'},
  {code: 'ZM', dial: '+260', name: 'Zambia'},
  {code: 'ZW', dial: '+263', name: 'Zimbabwe'},
  {code: 'MW', dial: '+265', name: 'Malawi'},
  {code: 'BW', dial: '+267', name: 'Botswana'},
  {code: 'CD', dial: '+243', name: 'DR Congo'},
  {code: 'EG', dial: '+20', name: 'Egypt'},
  {code: 'US', dial: '+1', name: 'United States / Canada'},
  {code: 'GB', dial: '+44', name: 'United Kingdom'},
  {code: 'DE', dial: '+49', name: 'Germany'},
  {code: 'FR', dial: '+33', name: 'France'},
  {code: 'ES', dial: '+34', name: 'Spain'},
  {code: 'PT', dial: '+351', name: 'Portugal'},
  {code: 'IT', dial: '+39', name: 'Italy'},
  {code: 'NL', dial: '+31', name: 'Netherlands'},
  {code: 'SE', dial: '+46', name: 'Sweden'},
  {code: 'NO', dial: '+47', name: 'Norway'},
  {code: 'PL', dial: '+48', name: 'Poland'},
  {code: 'RO', dial: '+40', name: 'Romania'},
  {code: 'IN', dial: '+91', name: 'India'},
  {code: 'PH', dial: '+63', name: 'Philippines'},
  {code: 'ID', dial: '+62', name: 'Indonesia'},
  {code: 'MY', dial: '+60', name: 'Malaysia'},
  {code: 'KR', dial: '+82', name: 'South Korea'},
  {code: 'JP', dial: '+81', name: 'Japan'},
  {code: 'CN', dial: '+86', name: 'China'},
  {code: 'AE', dial: '+971', name: 'United Arab Emirates'},
  {code: 'AU', dial: '+61', name: 'Australia'},
  {code: 'NZ', dial: '+64', name: 'New Zealand'},
  {code: 'PG', dial: '+675', name: 'Papua New Guinea'},
  {code: 'FJ', dial: '+679', name: 'Fiji'},
  {code: 'BR', dial: '+55', name: 'Brazil'},
  {code: 'MX', dial: '+52', name: 'Mexico'},
  {code: 'AR', dial: '+54', name: 'Argentina'},
  {code: 'CO', dial: '+57', name: 'Colombia'},
  {code: 'PE', dial: '+51', name: 'Peru'},
  {code: 'JM', dial: '+1876', name: 'Jamaica'},
];

const E164_RE = /^\+[1-9][0-9]{6,14}$/;

export function isValidE164Phone(value: string): boolean {
  return E164_RE.test(value.trim());
}

/**
 * Normalizes either a full international number (+...) or a dial code + local number
 * into strict E.164 format. Returns null if invalid.
 */
export function normalizePhoneToE164(dialCode: string, localInput: string): string | null {
  const raw = localInput.trim();
  if (!raw) return null;

  let candidate: string;
  if (raw.startsWith('+')) {
    candidate = '+' + raw.slice(1).replace(/\D/g, '');
  } else {
    const cleanDial = '+' + dialCode.replace(/\D/g, '');
    // Strip trunk prefix zeros when combined with country dial code
    const cleanLocal = raw.replace(/\D/g, '').replace(/^0+/, '');
    if (!cleanLocal) return null;
    candidate = `${cleanDial}${cleanLocal}`;
  }

  return E164_RE.test(candidate) ? candidate : null;
}

export function maskPhoneNumber(e164?: string | null): string {
  if (!e164) return '';
  const clean = e164.trim();
  if (clean.length < 7) return clean;
  const prefix = clean.slice(0, Math.min(4, clean.length - 4));
  const suffix = clean.slice(-4);
  return `${prefix} •••• ${suffix}`;
}

export function channelLabel(channel?: PhoneDeliveryChannel | null): string {
  return channel === 'whatsapp' ? 'WhatsApp' : 'SMS';
}
