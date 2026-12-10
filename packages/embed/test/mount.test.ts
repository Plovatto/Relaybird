import { screen } from '@testing-library/dom';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import {
  EMBED_BOOTSTRAP_ID,
  EMBED_ROOT_ID,
  type EmbedBootstrap,
  serializeEmbedBootstrap,
} from '../src/bootstrap';
import { mountEmbed } from '../src/mount';
import { embedConfig, PUBLIC_KEY } from './fixtures';

function writeDocument(bootstrapText: string | null) {
  const root = document.createElement('main');
  root.id = EMBED_ROOT_ID;
  document.body.append(root);
  if (bootstrapText !== null) {
    const data = document.createElement('script');
    data.type = 'application/json';
    data.id = EMBED_BOOTSTRAP_ID;
    data.textContent = bootstrapText;
    document.body.append(data);
  }
  return root;
}

function mount() {
  let mounted = false;
  void act(() => {
    mounted = mountEmbed(document);
  });
  return mounted;
}

const bootstrap: EmbedBootstrap = {
  publicKey: PUBLIC_KEY,
  locale: 'pt',
  siteUrl: 'https://relaybird.example',
  config: embedConfig({ showBadge: true }),
};

afterEach(() => {
  const root = document.getElementById(EMBED_ROOT_ID);
  if (root) {
    void act(() => {
      render(null, root);
    });
  }
  document.body.innerHTML = '';
});

describe('mountEmbed', () => {
  it('RF-WID-02 renders the panel from the server bootstrap in its locale', () => {
    writeDocument(serializeEmbedBootstrap(bootstrap));

    expect(mount()).toBe(true);
    expect(screen.getByRole('heading', { level: 1, name: 'Aria' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Sua mensagem' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Desenvolvido por Relaybird' })).toHaveAttribute(
      'href',
      'https://relaybird.example',
    );
  });

  it('RN-19 renders nothing without a valid bootstrap', () => {
    const root = writeDocument('{"publicKey":"x"}');

    expect(mount()).toBe(false);
    expect(root).toBeEmptyDOMElement();
  });

  it('renders nothing when the bootstrap is missing', () => {
    const root = writeDocument(null);

    expect(mount()).toBe(false);
    expect(root).toBeEmptyDOMElement();
  });
});
