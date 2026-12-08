import en from '@/messages/en.json';
import pt from '@/messages/pt.json';
import { API_ERROR_CODES, NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE } from './error-codes';

describe('api error messages', () => {
  it.each([
    ['en', en],
    ['pt', pt],
  ])('RF-UI-04 %s covers every stable error code', (_locale, messages) => {
    const codes = [...API_ERROR_CODES, NETWORK_ERROR_CODE, UNKNOWN_ERROR_CODE];

    expect(Object.keys(messages.Errors).sort()).toEqual([...codes].sort());
    codes.forEach((code) => {
      expect(messages.Errors[code as keyof typeof messages.Errors]).not.toBe('');
    });
  });
});
