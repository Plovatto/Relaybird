import type { components } from '@relaybird/api-types';

export type PublicWidgetConfig = components['schemas']['PublicWidgetConfig'];

export const PUBLIC_KEY = 'pk_live_Ab3dEfGhIjKlMnOpQrStUvWx';

export function apiWidgetConfig(overrides: Partial<PublicWidgetConfig> = {}): PublicWidgetConfig {
  return {
    organizationName: 'Acme',
    assistantName: 'Aria',
    color: '#2563eb',
    position: 'right',
    launcherLabel: null,
    welcome: { pt: 'Olá! Como posso ajudar?', en: 'Hi! How can I help?' },
    defaultLocale: 'en',
    allowedDomains: ['customer.example'],
    testMode: false,
    showBadge: true,
    handoffEnabled: true,
    ...overrides,
  };
}
