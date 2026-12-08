import { canManageMember } from './can-manage-member';

describe('canManageMember', () => {
  it.each([
    ['owner', 'admin', true],
    ['owner', 'agent', true],
    ['admin', 'agent', true],
    ['admin', 'admin', false],
    ['admin', 'owner', false],
    ['agent', 'agent', false],
    ['owner', 'owner', false],
  ] as const)('RN-02 %s managing %s is %s', (actor, target, expected) => {
    expect(canManageMember(actor, target, false)).toBe(expected);
  });

  it('RN-02 nobody manages their own membership', () => {
    expect(canManageMember('owner', 'admin', true)).toBe(false);
  });
});
