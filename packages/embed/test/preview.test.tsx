import { readFileSync } from 'node:fs';
import path from 'node:path';
import { screen, within } from '@testing-library/dom';
import { act } from 'preact/test-utils';
import { mountPreview } from '../src/preview';
import type { PreviewHandle, PreviewProps } from '../src/preview-types';
import { scopeStylesheet } from '../src/preview-styles';

const embedStylesheet = readFileSync(path.resolve(import.meta.dirname, '../src/embed.css'), 'utf8');

const props: PreviewProps = {
  color: '#2563eb',
  accentForeground: '#ffffff',
  position: 'right',
  launcherLabel: null,
  assistantName: 'Aria',
  organizationName: 'Acme',
  welcome: { en: 'Hello! How can I help?', pt: 'Olá! Como posso ajudar?' },
  showBadge: true,
  locale: 'en',
};

const mounted: { element: HTMLElement; handle: PreviewHandle }[] = [];

function mount(overrides: Partial<PreviewProps> = {}) {
  const element = document.createElement('div');
  document.body.append(element);
  const handle = mountPreview(element, { ...props, ...overrides });
  mounted.push({ element, handle });
  const shadow = element.firstElementChild?.shadowRoot;
  if (!shadow) {
    throw new Error('the preview has no shadow root');
  }
  const mountPoint = shadow.lastElementChild;
  if (!(mountPoint instanceof HTMLElement)) {
    throw new Error('the preview has no mount point');
  }
  return {
    element,
    shadow,
    view: within(mountPoint),
    update: (next: Partial<PreviewProps>) =>
      void act(() => {
        handle.update({ ...props, ...overrides, ...next });
      }),
    unmount: () => handle.unmount(),
  };
}

afterEach(() => {
  for (const { element, handle } of mounted.splice(0)) {
    void act(() => {
      handle.unmount();
    });
    element.remove();
  }
});

describe('scopeStylesheet', () => {
  it('RF-WID-08 moves the document selectors of embed.css onto the shadow host', () => {
    const scoped = scopeStylesheet(embedStylesheet);

    expect(scoped).not.toMatch(/(^|[\s,}])(?::root|html|body|main)(?=[\s,{])/);
    expect(scoped).toContain(':host {');
    expect(scoped).toContain('.rb-panel');
  });

  it('RF-WID-08 keeps the dark palette inside its media query', () => {
    const scoped = scopeStylesheet(embedStylesheet);

    expect(scoped).toMatch(/@media \(prefers-color-scheme: dark\) \{\s*:host \{/);
  });
});

describe('mountPreview', () => {
  it('RF-WID-08 shows the launcher with the default label of the locale', () => {
    const { view } = mount();

    expect(view.getByRole('button', { name: 'Chat with us' })).toBeInTheDocument();
  });

  it('RF-WID-08 shows the translated default label in Portuguese', () => {
    const { view } = mount({ locale: 'pt' });

    expect(view.getByRole('button', { name: 'Fale conosco' })).toBeInTheDocument();
  });

  it('RF-WID-08 shows a custom launcher label', () => {
    const { view } = mount({ launcherLabel: 'Ask us' });

    expect(view.getByRole('button', { name: 'Ask us' })).toBeInTheDocument();
    expect(view.queryByText('Chat with us')).not.toBeInTheDocument();
  });

  it('RF-WID-08 sets the accent color on the launcher and the panel header', () => {
    const { shadow } = mount({ color: '#ff0000', accentForeground: '#111827' });
    const root = shadow.querySelector<HTMLElement>('.r');

    expect(root?.style.getPropertyValue('--c')).toBe('#ff0000');
    expect(root?.style.getPropertyValue('--widget-accent')).toBe('#ff0000');
    expect(root?.style.getPropertyValue('--widget-accent-foreground')).toBe('#111827');
    expect(root?.style.getPropertyValue('--t')).toBe('#000000');
  });

  it('RF-WID-08 shows the open panel with the assistant, the organization and the welcome text', () => {
    const { view } = mount();

    expect(view.getByRole('heading', { level: 1, name: 'Aria' })).toBeInTheDocument();
    expect(view.getByText('Acme')).toBeInTheDocument();
    expect(view.getByText('Hello! How can I help?')).toBeInTheDocument();
    expect(view.getByLabelText('Your message')).toHaveAttribute('readonly');
  });

  it('RF-WID-10 shows the welcome text of the chosen locale', () => {
    const { view } = mount({ locale: 'pt' });

    expect(view.getByText('Olá! Como posso ajudar?')).toBeInTheDocument();
    expect(view.getByLabelText('Sua mensagem')).toBeInTheDocument();
  });

  it('RF-WID-10 shows no bubble when the welcome text is blank', () => {
    const { view } = mount({ welcome: { en: '   ', pt: '' } });

    expect(view.queryByText('Aria', { selector: '.rb-author' })).not.toBeInTheDocument();
  });

  it('SEG-06 renders markup in the welcome text as plain text', () => {
    const { view, shadow } = mount({ welcome: { en: '<img src=x onerror=alert(1)>', pt: '' } });

    expect(view.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(shadow.querySelector('img')).toBeNull();
  });

  it('RF-WID-08 shows the badge only when asked to', () => {
    const shown = mount({ showBadge: true });
    const hidden = mount({ showBadge: false });

    expect(shown.view.getByText('Powered by Relaybird')).toBeInTheDocument();
    expect(hidden.view.queryByText('Powered by Relaybird')).not.toBeInTheDocument();
  });

  it('RF-WID-08 moves to the left side', () => {
    const { shadow } = mount({ position: 'left' });

    expect(shadow.querySelector('.r')).toHaveAttribute('data-side', 'left');
  });

  it('RF-WID-08 follows updates without remounting', () => {
    const { view, shadow, update } = mount();
    const root = shadow.querySelector('.r');

    update({
      color: '#16a34a',
      position: 'left',
      launcherLabel: 'Talk to us',
      welcome: { en: 'Welcome back!', pt: '' },
      showBadge: false,
    });

    expect(shadow.querySelector('.r')).toBe(root);
    expect(view.getByRole('button', { name: 'Talk to us' })).toBeInTheDocument();
    expect(view.getByText('Welcome back!')).toBeInTheDocument();
    expect(view.queryByText('Powered by Relaybird')).not.toBeInTheDocument();
    expect(root).toHaveAttribute('data-side', 'left');
    expect((root as HTMLElement).style.getPropertyValue('--c')).toBe('#16a34a');
  });

  it('RF-WID-08 applies the three stylesheets to the shadow root', () => {
    const { shadow } = mount();
    const adopted = 'adoptedStyleSheets' in shadow ? shadow.adoptedStyleSheets.length : 0;

    expect(adopted + shadow.querySelectorAll('style').length).toBe(3);
  });

  it('RF-WID-08 uses no iframe and no network', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { element } = mount();

    expect(element.querySelector('iframe')).toBeNull();
    expect(element.firstElementChild?.shadowRoot?.querySelector('iframe')).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('RF-WID-08 unmount removes everything it added', () => {
    const { element, unmount } = mount();

    void act(() => {
      unmount();
    });

    expect(element.children).toHaveLength(0);
    expect(screen.queryByText('Aria')).not.toBeInTheDocument();
  });
});
