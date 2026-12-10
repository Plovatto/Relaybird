import { apiWidgetConfig } from '@/test-utils/widget-fixture';
import { parseEmbedConfig } from './config';

describe('parseEmbedConfig', () => {
  it('RF-WID-02 accepts the public config the API returns', () => {
    expect(parseEmbedConfig(apiWidgetConfig())).toMatchObject({
      organizationName: 'Acme',
      assistantName: 'Aria',
      color: '#2563eb',
      defaultLocale: 'en',
      allowedDomains: ['customer.example'],
      showBadge: true,
      welcome: { pt: 'Olá! Como posso ajudar?', en: 'Hi! How can I help?' },
    });
  });

  it('RF-WID-02 rejects values that are not the public config', () => {
    expect(parseEmbedConfig(null)).toBeNull();
    expect(parseEmbedConfig('config')).toBeNull();
    expect(parseEmbedConfig([])).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), color: 'red' })).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), organizationName: '' })).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), assistantName: 7 })).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), welcome: { pt: 'a' } })).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), showBadge: 'yes' })).toBeNull();
    expect(parseEmbedConfig({ ...apiWidgetConfig(), handoffEnabled: undefined })).toBeNull();
  });

  it('SEG-07 drops allowed domain entries that are not plain host sources', () => {
    const config = parseEmbedConfig(
      apiWidgetConfig({
        allowedDomains: ['ok.example', '*.shop.example', "x.example; script-src 'none'", 'a b', ''],
      }),
    );

    expect(config?.allowedDomains).toEqual(['ok.example', '*.shop.example']);
  });

  it('SEG-07 drops allowed domain entries longer than a DNS name', () => {
    const longest = 'a'.repeat(253);
    const config = parseEmbedConfig(
      apiWidgetConfig({ allowedDomains: [longest, `${longest}a`, 'ok.example'] }),
    );

    expect(config?.allowedDomains).toEqual([longest, 'ok.example']);
  });

  it('SEG-07 local entries survive only in test mode', () => {
    const domains = ['customer.example', 'localhost:3000', '127.0.0.1'];

    expect(
      parseEmbedConfig(apiWidgetConfig({ allowedDomains: domains, testMode: true }))
        ?.allowedDomains,
    ).toEqual(domains);
    expect(
      parseEmbedConfig(apiWidgetConfig({ allowedDomains: domains, testMode: false }))
        ?.allowedDomains,
    ).toEqual(['customer.example']);
  });

  it('keeps the parsed config stable when parsed again', () => {
    const once = parseEmbedConfig(apiWidgetConfig({ launcherLabel: '  Help  ' }));

    expect(parseEmbedConfig(once)).toEqual(once);
  });
});
