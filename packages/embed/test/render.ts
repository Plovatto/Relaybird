import { type ComponentChild, render } from 'preact';
import { act } from 'preact/test-utils';

const mounted = new Set<HTMLElement>();

function unmount(container: HTMLElement) {
  void act(() => {
    render(null, container);
  });
  container.remove();
  mounted.delete(container);
}

export function renderUi(ui: ComponentChild) {
  const container = document.createElement('div');
  document.body.append(container);
  mounted.add(container);
  void act(() => {
    render(ui, container);
  });
  return { container, unmount: () => unmount(container) };
}

export function cleanupUi() {
  for (const container of [...mounted]) {
    unmount(container);
  }
}
