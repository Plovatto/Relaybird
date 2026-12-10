import type { WidgetLocale, WidgetSide } from '@relaybird/loader/config';

export type PreviewProps = Readonly<{
  color: string;
  accentForeground: string;
  position: WidgetSide;
  launcherLabel: string | null;
  assistantName: string;
  organizationName: string;
  welcome: Readonly<Record<WidgetLocale, string>>;
  showBadge: boolean;
  locale: WidgetLocale;
}>;

export type PreviewHandle = Readonly<{
  update: (props: PreviewProps) => void;
  unmount: () => void;
}>;

export type MountPreview = (element: HTMLElement, props: PreviewProps) => PreviewHandle;

export declare const mountPreview: MountPreview;
