import { candidateParentOrigins } from '../src/parent-origins';

describe('candidateParentOrigins', () => {
  it('RF-WID-03 uses the nearest ancestor origin and the referrer origin', () => {
    expect(
      candidateParentOrigins({
        ancestorOrigins: ['https://customer.example', 'https://top.example'],
        referrer: 'https://customer.example/pricing?plan=pro',
      }),
    ).toEqual(['https://customer.example']);
    expect(
      candidateParentOrigins({
        ancestorOrigins: ['https://a.example'],
        referrer: 'https://b.example/page',
      }),
    ).toEqual(['https://a.example', 'https://b.example']);
  });

  it('RF-WID-03 works with only the referrer when ancestor origins are unsupported', () => {
    expect(
      candidateParentOrigins({ ancestorOrigins: undefined, referrer: 'https://c.example/x' }),
    ).toEqual(['https://c.example']);
  });

  it('RF-WID-03 yields nothing without a usable hint', () => {
    expect(candidateParentOrigins({ ancestorOrigins: [], referrer: '' })).toEqual([]);
    expect(candidateParentOrigins({ ancestorOrigins: ['null'], referrer: 'not a url' })).toEqual(
      [],
    );
  });
});
