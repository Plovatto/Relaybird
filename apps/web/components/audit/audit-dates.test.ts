import { dayEndIso, dayStartIso } from './audit-dates';

describe('audit date boundaries', () => {
  it('RF-ORG-11 starts the day at local midnight of the organization time zone', () => {
    expect(dayStartIso('2026-03-10', 'America/Sao_Paulo')).toBe('2026-03-10T03:00:00.000Z');
    expect(dayStartIso('2026-03-10', 'Europe/Lisbon')).toBe('2026-03-10T00:00:00.000Z');
    expect(dayStartIso('2026-07-01', 'Europe/Lisbon')).toBe('2026-06-30T23:00:00.000Z');
  });

  it('RF-ORG-11 ends the day one millisecond before the next local midnight', () => {
    expect(dayEndIso('2026-03-10', 'America/Sao_Paulo')).toBe('2026-03-11T02:59:59.999Z');
    expect(dayEndIso('2026-12-31', 'UTC')).toBe('2026-12-31T23:59:59.999Z');
  });

  it('RF-ORG-11 ignores an empty or malformed day', () => {
    expect(dayStartIso('', 'UTC')).toBeUndefined();
    expect(dayEndIso('10/03/2026', 'UTC')).toBeUndefined();
  });
});
