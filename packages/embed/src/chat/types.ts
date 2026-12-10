import type { components } from '@relaybird/api-types';

type Schemas = components['schemas'];

export type VisitorMessage = Schemas['SendWidgetMessageResponse']['message'];
export type Citation = VisitorMessage['citations'][number];
export type ConversationStatus = Schemas['SendWidgetMessageResponse']['status'];
export type SendMessageBody = Schemas['SendWidgetMessageBody'];
export type SendMessageResponse = Schemas['SendWidgetMessageResponse'];
export type ConversationResponse = Schemas['WidgetConversationResponse'];
export type FeedbackValue = NonNullable<VisitorMessage['feedback']>;
export type FeedbackBody = Schemas['WidgetFeedbackBody'];
export type HandoffBody = Schemas['WidgetHandoffBody'];
export type HandoffReason = NonNullable<HandoffBody['reason']>;
export type HandoffResponse = Schemas['WidgetHandoffResponse'];
export type ContactBody = Schemas['WidgetContactBody'];
export type SessionBody = Schemas['CreateVisitorSessionBody'];
export type SessionResponse = Schemas['VisitorSessionResponse'];

export const MESSAGE_MAX_LENGTH = 1000;
