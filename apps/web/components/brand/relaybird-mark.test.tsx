import { readFileSync } from 'node:fs';
import { render } from '@testing-library/react';
import { RelaybirdMark } from './relaybird-mark';

describe('RelaybirdMark', () => {
  it('RF-UI-05 the mark is hidden from assistive technology', () => {
    const { container } = render(<RelaybirdMark />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('RF-UI-05 the mark uses theme tokens and no hex colors', () => {
    const source = readFileSync(new URL('./relaybird-mark.tsx', import.meta.url), 'utf8');

    expect(source).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(source).toContain('text-primary');
    expect(source).toContain('currentColor');
  });
});
