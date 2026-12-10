import CatchAllPage from './page';

const { notFound } = vi.hoisted(() => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

vi.mock('next/navigation', () => ({ notFound }));

describe('CatchAllPage', () => {
  it('RF-UI-03 triggers the localized not-found page for unknown paths', () => {
    expect(() => CatchAllPage()).toThrow('NEXT_NOT_FOUND');
    expect(notFound).toHaveBeenCalledOnce();
  });
});
