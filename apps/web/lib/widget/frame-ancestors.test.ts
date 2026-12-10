import { frameAncestorsFor, UNAVAILABLE_FRAME_ANCESTORS } from './frame-ancestors';

describe('frameAncestorsFor', () => {
  it('SEG-07 lists only the allowed domains outside test mode', () => {
    expect(
      frameAncestorsFor({
        allowedDomains: ['customer.example', '*.shop.example'],
        testMode: false,
      }),
    ).toEqual(['customer.example', '*.shop.example']);
  });

  it('SEG-07 test mode adds the localhost sources', () => {
    expect(frameAncestorsFor({ allowedDomains: ['customer.example'], testMode: true })).toEqual([
      'customer.example',
      'http://localhost:*',
      'http://127.0.0.1:*',
    ]);
  });

  it('RN-19 no domains outside test mode leaves nothing to frame it', () => {
    expect(frameAncestorsFor({ allowedDomains: [], testMode: false })).toEqual([]);
  });

  it('keeps each source once', () => {
    expect(
      frameAncestorsFor({ allowedDomains: ['a.example', 'a.example'], testMode: false }),
    ).toEqual(['a.example']);
  });

  it('the unavailable page can be framed anywhere', () => {
    expect(UNAVAILABLE_FRAME_ANCESTORS).toEqual(['*']);
  });
});
