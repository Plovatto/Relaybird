import { isHostAllowed, type LoaderConfig } from '@relaybird/loader/config';
import {
  isRelaybirdMessage,
  PROTOCOL_SOURCE,
  type RelaybirdMessage,
  type ResizeMode,
} from '@relaybird/loader/protocol';

export const FULL_SCREEN_BELOW_PX = 480;

export type BridgeTarget = Readonly<{
  postMessage: (message: unknown, targetOrigin: string) => void;
}>;

export type BridgeEvent = Readonly<{ source: unknown; origin: string; data: unknown }>;

export type BridgeInit = Readonly<{ origin: string; pageUrl: string }>;

export type BridgeHandlers = Readonly<{
  onInit?: (init: BridgeInit) => void;
  onOpen?: () => void;
  onClose?: () => void;
}>;

type BridgeOptions = Readonly<{
  parent: BridgeTarget | null;
  config: LoaderConfig;
  publicKey: string;
  handlers?: BridgeHandlers;
}>;

export function resizeModeFor(screenWidth: number): ResizeMode {
  return screenWidth < FULL_SCREEN_BELOW_PX ? 'full' : 'panel';
}

export function isParentOriginAllowed(origin: string, config: LoaderConfig): boolean {
  if (!URL.canParse(origin)) {
    return false;
  }
  const url = new URL(origin);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return false;
  }
  return url.origin === origin && isHostAllowed({ hostname: url.hostname, host: url.host }, config);
}

export function createBridge({ parent, config, publicKey, handlers = {} }: BridgeOptions) {
  let parentOrigin: string | null = null;

  const post = (message: RelaybirdMessage, targetOrigin: string) => {
    parent?.postMessage(message, targetOrigin);
  };

  const sendToParent = (message: RelaybirdMessage): boolean => {
    if (!parent || parentOrigin === null) {
      return false;
    }
    post(message, parentOrigin);
    return true;
  };

  return {
    get parentOrigin() {
      return parentOrigin;
    },

    handleMessage(event: BridgeEvent): void {
      if (!parent || event.source !== parent) {
        return;
      }
      if (!isParentOriginAllowed(event.origin, config)) {
        return;
      }
      if (parentOrigin !== null && event.origin !== parentOrigin) {
        return;
      }
      const message = event.data;
      if (!isRelaybirdMessage(message)) {
        return;
      }
      if (message.type === 'init') {
        if (message.publicKey !== publicKey) {
          return;
        }
        parentOrigin = event.origin;
        handlers.onInit?.({ origin: event.origin, pageUrl: message.pageUrl });
        return;
      }
      if (parentOrigin === null) {
        return;
      }
      if (message.type === 'open') {
        handlers.onOpen?.();
      } else if (message.type === 'close') {
        handlers.onClose?.();
      }
    },

    announceReady(candidateOrigins: readonly string[]): void {
      const message: RelaybirdMessage = { source: PROTOCOL_SOURCE, type: 'ready' };
      if (parentOrigin !== null) {
        post(message, parentOrigin);
        return;
      }
      for (const origin of new Set(candidateOrigins)) {
        if (isParentOriginAllowed(origin, config)) {
          post(message, origin);
        }
      }
    },

    sendClose(): boolean {
      return sendToParent({ source: PROTOCOL_SOURCE, type: 'close' });
    },

    sendUnread(count: number): boolean {
      return sendToParent({ source: PROTOCOL_SOURCE, type: 'unread', count });
    },

    sendResize(mode: ResizeMode): boolean {
      return sendToParent({ source: PROTOCOL_SOURCE, type: 'resize', mode });
    },
  };
}

export type Bridge = ReturnType<typeof createBridge>;
