import { invitableRoles } from './invitable-roles';

describe('invitableRoles', () => {
  it.each(['owner', 'admin'] as const)('RN-03 %s can invite admins and agents', (actor) => {
    expect(invitableRoles(actor)).toEqual(['admin', 'agent']);
  });

  it('RN-03 an agent can invite nobody', () => {
    expect(invitableRoles('agent')).toEqual([]);
  });

  it('RN-03 never offers the owner role', () => {
    expect(invitableRoles('owner')).not.toContain('owner');
  });
});
