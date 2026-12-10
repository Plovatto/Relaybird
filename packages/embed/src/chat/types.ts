import type { components } from '@relaybird/api-types';

type Schemas = components['schemas'];

export type VisitorMessage = Schemas['SendWidgetMessageResponse']['message'];
export type Citation = VisitorMessage['citations'][number];
export type ConversationStatus = Schemas['SendWidgetMessageResponse']['status'];
export type SendMessageBody = Schemas['SendWidgetMessageBody'];
export type SendMessageResponse = Schemas['SendWidgetMessageResponse'];
export type ConversationResponse = Schemas['WidgetConversationResponse'];
export type SessionBody = Schemas['CreateVisitorSessionBody'];
export type SessionResponse = Schemas['VisitorSessionResponse'];

export const MESSAGE_MAX_LENGTH = 1000;
