export function configFixture(overrides: Record<string, unknown> = {}) {
  return {
    organizationName: 'Acme',
    assistantName: 'Aria',
    color: '#2563eb',
    position: 'right',
    launcherLabel: null,
    welcome: { pt: 'Olá', en: 'Hello' },
    defaultLocale: 'en',
    allowedDomains: ['customer.example'],
    testMode: false,
    showBadge: true,
    handoffEnabled: true,
    ...overrides,
  };
}
