import { normalizeDigits } from './sanitize';

export interface WhatsAppPayload {
  whatsappNumber: string;
  productName: string;
  customerName?: string;
  customerPhone?: string;
  message?: string;
}

export function formatWhatsAppPhone(raw: string, defaultCountryCode = '91'): string {
  let digits = normalizeDigits(raw || '');
  if (!digits) return '';
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  if (digits.length === 10) digits = `${defaultCountryCode}${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? digits : '';
}

export function buildWhatsAppMessage(payload: Omit<WhatsAppPayload, 'whatsappNumber'>): string {
  const lines = [
    'Hello, I am interested in your product.',
    `Product: ${payload.productName || 'Product Inquiry'}`,
  ];

  if (payload.customerName) {
    lines.push(`Name: ${payload.customerName}`);
  }
  if (payload.customerPhone) {
    lines.push(`Phone: ${payload.customerPhone}`);
  }
  if (payload.message) {
    lines.push(`Message: ${payload.message}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(payload: WhatsAppPayload): string | null {
  const digits = formatWhatsAppPhone(payload.whatsappNumber || '');
  if (!digits) {
    return null;
  }
  const text = buildWhatsAppMessage(payload);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export function buildAdminFollowUpWhatsAppUrl(params: {
  customerPhone: string;
  customerName: string;
  productName?: string;
}): string | null {
  const digits = formatWhatsAppPhone(params.customerPhone || '');
  if (!digits) return null;
  const productLabel = params.productName?.trim() || 'our product';
  const greeting = params.customerName?.trim() ? `Hello ${params.customerName.trim()},` : 'Hello,';
  const text = `${greeting} thank you for your inquiry regarding ${productLabel}. How may we assist you?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
