import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { AUDIT_EVENT_LABEL_KEYS, AUDIT_EVENT_TYPES } from './audit-event-types';

const EVENT_TYPES = [
  'auth.login',
  'auth.login_failed',
  'invite.created',
  'invite.revoked',
  'invite.accepted',
  'member.role_changed',
  'member.removed',
  'member.left',
  'org.ownership_transferred',
  'document.created',
  'document.replaced',
  'document.deleted',
  'assistant.updated',
  'widget.updated',
  'widget.key_rotated',
  'conversations.exported',
  'billing.checkout_started',
  'billing.portal_opened',
  'billing.plan_changed',
  'webhook.created',
  'webhook.updated',
  'webhook.deleted',
  'webhook.secret_rotated',
  'webhook.disabled',
];

describe('audit event types', () => {
  it('RF-ORG-11 covers every audit event type', () => {
    expect([...AUDIT_EVENT_TYPES].sort()).toEqual([...EVENT_TYPES].sort());
  });

  it.each(AUDIT_EVENT_TYPES)('RF-ORG-11 %s has a pt and an en label', (type) => {
    const key = AUDIT_EVENT_LABEL_KEYS[type];

    expect(en.AuditLog.types[key]).toEqual(expect.any(String));
    expect(pt.AuditLog.types[key]).toEqual(expect.any(String));
    expect(en.AuditLog.types[key]).not.toBe('');
    expect(pt.AuditLog.types[key]).not.toBe('');
  });

  it('RF-ORG-11 pt and en label the same set of types', () => {
    expect(Object.keys(pt.AuditLog.types).sort()).toEqual(Object.keys(en.AuditLog.types).sort());
  });
});
