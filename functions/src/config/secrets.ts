import { defineSecret } from 'firebase-functions/params';

// Secret handles are declared centrally and must only be bound to functions
// that actually use them. No secret values or fallbacks belong in source code.
export const externalSecrets = {
  emailProviderApiKey: defineSecret('EMAIL_PROVIDER_API_KEY'),
  whatsappProviderToken: defineSecret('WHATSAPP_PROVIDER_TOKEN'),
  smsProviderApiKey: defineSecret('SMS_PROVIDER_API_KEY'),
  aiProviderApiKey: defineSecret('AI_PROVIDER_API_KEY'),
  paymentProviderSecret: defineSecret('PAYMENT_PROVIDER_SECRET'),
} as const;
