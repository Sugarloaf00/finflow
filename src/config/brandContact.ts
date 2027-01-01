/**
 * FinFlow Public Brand Contact Details
 *
 * Keeps the founder's personal developer Gmail completely private (used only
 * for internal developer login bypass). Public support links and outgoing
 * emails use the dedicated FinFlow brand email configured via VITE_SUPPORT_EMAIL.
 */

const configuredSupportEmail = (
  (import.meta.env?.VITE_SUPPORT_EMAIL as string | undefined) || ''
).trim();

export const BRAND_NAME = 'FinFlow Simple Money';
export const BRAND_SUPPORT_EMAIL = configuredSupportEmail || 'Heinrichvandermerwe40@gmail.com';
export const BRAND_WHATSAPP_DISPLAY = '081 534 9663';
export const BRAND_WHATSAPP_URL = 'https://wa.me/27815349663';
export const BRAND_PHONE_HREF = 'tel:+27815349663';
export const BRAND_SITE_URL = 'https://finflow-za.web.app';
export const BRAND_APP_URL = 'https://finflow-za.web.app/app';
