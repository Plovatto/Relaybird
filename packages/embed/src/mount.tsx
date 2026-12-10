import { render } from 'preact';
import { EMBED_BOOTSTRAP_ID, EMBED_ROOT_ID, parseEmbedBootstrap } from './bootstrap';
import { EmbedChat } from './components/embed-chat';
import { WIDGET_DICTIONARY } from './dictionary';

export function mountEmbed(doc: Document): boolean {
  const root = doc.getElementById(EMBED_ROOT_ID);
  const bootstrap = parseEmbedBootstrap(doc.getElementById(EMBED_BOOTSTRAP_ID)?.textContent);
  if (!root || !bootstrap) {
    return false;
  }
  render(
    <EmbedChat
      config={bootstrap.config}
      publicKey={bootstrap.publicKey}
      locale={bootstrap.locale}
      dictionary={WIDGET_DICTIONARY[bootstrap.locale]}
      siteUrl={bootstrap.siteUrl}
      apiUrl={bootstrap.apiUrl}
    />,
    root,
  );
  return true;
}
