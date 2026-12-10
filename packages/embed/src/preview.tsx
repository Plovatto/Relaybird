import { applyStyles, WIDGET_STYLES } from '@relaybird/loader/ui';
import { render } from 'preact';
import { PreviewWidget } from './components/preview-widget';
import type { MountPreview } from './preview-types';
import { PREVIEW_STYLES, scopeStylesheet } from './preview-styles';

declare const EMBED_STYLESHEET: string;

export type { MountPreview, PreviewHandle, PreviewProps } from './preview-types';

export const mountPreview: MountPreview = (element, props) => {
  const doc = element.ownerDocument;
  const host = doc.createElement('div');
  host.style.height = '100%';
  const shadow = host.attachShadow({ mode: 'open' });
  applyStyles(shadow, WIDGET_STYLES, scopeStylesheet(EMBED_STYLESHEET), PREVIEW_STYLES);
  const mountPoint = doc.createElement('div');
  mountPoint.style.height = '100%';
  shadow.append(mountPoint);
  element.append(host);
  render(<PreviewWidget {...props} />, mountPoint);

  return {
    update(next) {
      render(<PreviewWidget {...next} />, mountPoint);
    },
    unmount() {
      render(null, mountPoint);
      host.remove();
    },
  };
};
