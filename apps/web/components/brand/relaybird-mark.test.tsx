import { render } from '@testing-library/react';
import { RelaybirdMark } from './relaybird-mark';

describe('RelaybirdMark', () => {
  it('RF-UI-05 the mark is hidden from assistive technology', () => {
    const { container } = render(<RelaybirdMark />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('RF-UI-05 the mark uses theme tokens and no hex colors', () => {
    const { container } = render(<RelaybirdMark />);

    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(container.querySelector('svg')).toHaveClass('text-primary');
    expect(container.querySelector('rect')).toHaveAttribute('fill', 'currentColor');
    expect(container.querySelector('path')).toHaveClass('fill-primary-foreground');
  });
});
