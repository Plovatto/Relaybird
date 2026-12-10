import type { LoaderConfig } from '@relaybird/loader/config';
import type { ResizeMode } from '@relaybird/loader/protocol';
import { useCallback, useEffect, useRef } from 'preact/hooks';
import {
  type Bridge,
  type BridgeInit,
  type BridgeTarget,
  createBridge,
  resizeModeFor,
} from './bridge';
import { candidateParentOrigins } from './parent-origins';

type UseEmbedBridgeOptions = Readonly<{
  config: LoaderConfig;
  publicKey: string;
  parent?: BridgeTarget | null;
  onInit?: (init: BridgeInit) => void;
  onOpen?: () => void;
  onClose?: () => void;
}>;

function framingParent(): BridgeTarget | null {
  return window.parent === window ? null : window.parent;
}

export function useEmbedBridge({
  config,
  publicKey,
  parent,
  onInit,
  onOpen,
  onClose,
}: UseEmbedBridgeOptions) {
  const bridgeRef = useRef<Bridge | null>(null);
  const onInitRef = useRef(onInit);
  onInitRef.current = onInit;
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    let lastMode: ResizeMode | null = null;
    const bridge: Bridge = createBridge({
      parent: parent === undefined ? framingParent() : parent,
      config,
      publicKey,
      handlers: {
        onInit: (init) => {
          lastMode = resizeModeFor(window.screen.width);
          bridge.sendResize(lastMode);
          onInitRef.current?.(init);
        },
        onOpen: () => onOpenRef.current?.(),
        onClose: () => onCloseRef.current?.(),
      },
    });
    bridgeRef.current = bridge;

    const onMessage = (event: MessageEvent) => {
      bridge.handleMessage({ source: event.source, origin: event.origin, data: event.data });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        bridge.sendClose();
      }
    };
    const onResize = () => {
      const mode = resizeModeFor(window.screen.width);
      if (mode !== lastMode && bridge.sendResize(mode)) {
        lastMode = mode;
      }
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('resize', onResize);
    document.addEventListener('keydown', onKeyDown);
    bridge.announceReady(
      candidateParentOrigins({
        ancestorOrigins: window.location.ancestorOrigins,
        referrer: document.referrer,
      }),
    );

    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('keydown', onKeyDown);
      bridgeRef.current = null;
    };
  }, [config, publicKey, parent]);

  const requestClose = useCallback(() => {
    bridgeRef.current?.sendClose();
  }, []);

  const sendUnread = useCallback((count: number) => {
    bridgeRef.current?.sendUnread(count);
  }, []);

  return { requestClose, sendUnread };
}
