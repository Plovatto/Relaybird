import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';
import en from '@/messages/en.json';
import { downloadTextFile } from './download-text-file';
import { RecoveryCodes } from './recovery-codes';

vi.mock('./download-text-file', () => ({ downloadTextFile: vi.fn() }));

const codes = ['ABCDE-23456', 'FGHJK-78923', 'MNPQR-23456'];

function Harness() {
  const [saved, setSaved] = useState(false);
  return (
    <NextIntlClientProvider locale="en" messages={en}>
      <RecoveryCodes codes={codes} saved={saved} onSavedChange={setSaved} />
    </NextIntlClientProvider>
  );
}

describe('RecoveryCodes', () => {
  it('lists every code', () => {
    render(<Harness />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(codes);
  });

  it('copy writes all codes to the clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy all' }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(codes.join('\n')));
    expect(await screen.findByRole('status')).toHaveTextContent('Codes copied');
  });

  it('tells the user when copying fails', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Copy all' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Could not copy');
  });

  it('download produces a txt file with one code per line', () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Download .txt' }));

    expect(downloadTextFile).toHaveBeenCalledWith(
      'relaybird-recovery-codes.txt',
      `${codes.join('\n')}\n`,
    );
  });

  it('reports the saved checkbox state', () => {
    render(<Harness />);
    const checkbox = screen.getByRole('checkbox', { name: 'I saved my codes' });

    expect(checkbox).not.toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });
});
