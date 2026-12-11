import type { AuditEventType } from '@/lib/api/audit';

export const AUDIT_EVENT_LABEL_KEYS = {
  'auth.login': 'authLogin',
  'auth.login_failed': 'authLoginFailed',
  'invite.created': 'inviteCreated',
  'invite.revoked': 'inviteRevoked',
  'invite.accepted': 'inviteAccepted',
  'member.role_changed': 'memberRoleChanged',
  'member.removed': 'memberRemoved',
  'member.left': 'memberLeft',
  'org.ownership_transferred': 'orgOwnershipTransferred',
  'document.created': 'documentCreated',
  'document.replaced': 'documentReplaced',
  'document.deleted': 'documentDeleted',
  'assistant.updated': 'assistantUpdated',
  'widget.updated': 'widgetUpdated',
  'widget.key_rotated': 'widgetKeyRotated',
  'conversations.exported': 'conversationsExported',
  'billing.checkout_started': 'billingCheckoutStarted',
  'billing.portal_opened': 'billingPortalOpened',
  'billing.plan_changed': 'billingPlanChanged',
  'webhook.created': 'webhookCreated',
  'webhook.updated': 'webhookUpdated',
  'webhook.deleted': 'webhookDeleted',
  'webhook.secret_rotated': 'webhookSecretRotated',
  'webhook.disabled': 'webhookDisabled',
} as const satisfies Record<AuditEventType, string>;

export const AUDIT_EVENT_TYPES = Object.keys(AUDIT_EVENT_LABEL_KEYS) as AuditEventType[];
