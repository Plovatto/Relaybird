'use client';

import type { PreviewHandle, PreviewProps } from '@relaybird/embed/preview';
import { useEffect, useRef } from 'react';

type WidgetPreviewProps = Readonly<{ props: PreviewProps }>;

export function WidgetPreview({ props }: WidgetPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<PreviewHandle | null>(null);
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
    handleRef.current?.update(props);
  }, [props]);

  useEffect(() => {
    let cancelled = false;
    void import('@relaybird/embed/preview').then(({ mountPreview }) => {
      const container = containerRef.current;
      if (cancelled || !container) {
        return;
      }
      handleRef.current = mountPreview(container, propsRef.current);
    });
    return () => {
      cancelled = true;
      handleRef.current?.unmount();
      handleRef.current = null;
    };
  }, []);

  return <div ref={containerRef} inert data-widget-preview="" className="h-[34rem]" />;
}
