import type { components } from '@relaybird/api-types';
import type { VisitorMessage } from '../src/chat/types';
import { type EmbedConfig, parseEmbedConfig } from '../src/config';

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

export function embedConfig(overrides: Partial<PublicWidgetConfig> = {}): EmbedConfig {
  const config = parseEmbedConfig(apiWidgetConfig(overrides));
  if (!config) {
    throw new Error('the widget config fixture is invalid');
  }
  return config;
}

export function visitorMessage(overrides: Partial<VisitorMessage> = {}): VisitorMessage {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    conversationId: '22222222-2222-4222-8222-222222222222',
    authorType: 'ai',
    authorName: null,
    content: 'Orders ship within two business days.',
    status: 'final',
    citations: [],
    offerHandoff: false,
    canRate: false,
    feedback: null,
    createdAt: '2026-12-10T12:00:00.000Z',
    ...overrides,
  };
}
