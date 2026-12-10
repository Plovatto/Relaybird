import { fireEvent, screen } from '@testing-library/dom';
import { act } from 'preact/test-utils';
import { useEmbedBridge } from '../src/use-embed-bridge';
import { embedConfig, PUBLIC_KEY } from './fixtures';
import { renderUi } from './render';

const PARENT_ORIGIN = 'https://customer.example';
const config = embedConfig();

type Parent = Window;

function createParent() {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  const parent = frame.contentWindow;
  if (!parent) {
    throw new Error('the test iframe has no window');
  }
  const post = vi.spyOn(parent, 'postMessage').mockImplementation(() => undefined);
  return { parent, post };
}

function Probe({ parent, onOpen }: Readonly<{ parent: Parent; onOpen?: () => void }>) {
  const { requestClose } = useEmbedBridge({ config, publicKey: PUBLIC_KEY, parent, onOpen });
  return (
    <button type="button" onClick={requestClose}>
      close
    </button>
  );
}

function send(parent: Parent, data: unknown, origin = PARENT_ORIGIN) {
  void act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, origin, source: parent }));
  });
}

function sendInit(parent: Parent) {
  send(parent, {
    source: 'relaybird',
    type: 'init',
    publicKey: PUBLIC_KEY,
    pageUrl: `${PARENT_ORIGIN}/pricing`,
  });
}

function setScreenWidth(width: number) {
  Object.defineProperty(window.screen, 'width', { value: width, configurable: true });
}

function setReferrer(value: string) {
  Object.defineProperty(document, 'referrer', { value, configurable: true });
}

beforeEach(() => {
  setScreenWidth(1280);
  setReferrer('');
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('useEmbedBridge', () => {
  it('RF-WID-03 sends ready to the referrer origin when it is allowed', () => {
    setReferrer(`${PARENT_ORIGIN}/pricing`);
    const { parent, post } = createParent();

    renderUi(<Probe parent={parent} />);

    expect(post).toHaveBeenCalledWith({ source: 'relaybird', type: 'ready' }, PARENT_ORIGIN);
  });

  it('RF-WID-03 sends no ready when the referrer is not an allowed host', () => {
    setReferrer('https://evil.example/page');
    const { parent, post } = createParent();

    renderUi(<Probe parent={parent} />);

    expect(post).not.toHaveBeenCalled();
  });

  it('RF-WID-03 init from the parent gets a resize message with the verified origin', () => {
    setScreenWidth(375);
    const { parent, post } = createParent();
    renderUi(<Probe parent={parent} />);

    sendInit(parent);

    expect(post).toHaveBeenCalledWith(
      { source: 'relaybird', type: 'resize', mode: 'full' },
      PARENT_ORIGIN,
    );
  });

  it('RF-WID-11 a wide screen reports panel mode', () => {
    const { parent, post } = createParent();
    renderUi(<Probe parent={parent} />);

    sendInit(parent);

    expect(post).toHaveBeenCalledWith(
      { source: 'relaybird', type: 'resize', mode: 'panel' },
      PARENT_ORIGIN,
    );
  });

  it('RF-WID-03 the bridge ignores messages from other windows', () => {
    const { parent, post } = createParent();
    const stranger = createParent();
    renderUi(<Probe parent={parent} />);

    send(stranger.parent, {
      source: 'relaybird',
      type: 'init',
      publicKey: PUBLIC_KEY,
      pageUrl: `${PARENT_ORIGIN}/`,
    });
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(post).not.toHaveBeenCalled();
  });

  it('RF-WID-11 Escape sends close to the verified origin', () => {
    const { parent, post } = createParent();
    renderUi(<Probe parent={parent} />);
    sendInit(parent);
    post.mockClear();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith({ source: 'relaybird', type: 'close' }, PARENT_ORIGIN);
  });

  it('RF-WID-11 other keys do not send close', () => {
    const { parent, post } = createParent();
    renderUi(<Probe parent={parent} />);
    sendInit(parent);
    post.mockClear();

    fireEvent.keyDown(document, { key: 'Enter' });

    expect(post).not.toHaveBeenCalled();
  });

  it('RF-WID-11 the close button asks the loader to close the panel', () => {
    const { parent, post } = createParent();
    renderUi(<Probe parent={parent} />);
    sendInit(parent);
    post.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'close' }));

    expect(post).toHaveBeenCalledWith({ source: 'relaybird', type: 'close' }, PARENT_ORIGIN);
  });

  it('RF-WID-11 open from the loader reaches the page', () => {
    const onOpen = vi.fn();
    const { parent } = createParent();
    renderUi(<Probe parent={parent} onOpen={onOpen} />);

    send(parent, { source: 'relaybird', type: 'open' });
    expect(onOpen).not.toHaveBeenCalled();

    sendInit(parent);
    send(parent, { source: 'relaybird', type: 'open' });

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('RF-WID-03 stops listening when the page unmounts', () => {
    const onOpen = vi.fn();
    const { parent, post } = createParent();
    const { unmount } = renderUi(<Probe parent={parent} onOpen={onOpen} />);
    sendInit(parent);
    unmount();
    post.mockClear();

    send(parent, { source: 'relaybird', type: 'open' });
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onOpen).not.toHaveBeenCalled();
    expect(post).not.toHaveBeenCalled();
  });
});
