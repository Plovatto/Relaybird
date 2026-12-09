import type { WidgetLocale } from './config';

export interface LoaderText {
  launcherLabel: string;
  unread: string;
  panelTitle: string;
}

export const LOADER_TEXT: Record<WidgetLocale, LoaderText> = {
  en: { launcherLabel: 'Chat with us', unread: 'unread messages', panelTitle: 'Support chat' },
  pt: {
    launcherLabel: 'Fale conosco',
    unread: 'mensagens não lidas',
    panelTitle: 'Chat de suporte',
  },
};

export function pickLocale(languages: readonly string[], fallback: WidgetLocale): WidgetLocale {
  for (const language of languages) {
    const code = language.slice(0, 2).toLowerCase();
    if (code === 'pt' || code === 'en') {
      return code;
    }
  }
  return fallback;
}
