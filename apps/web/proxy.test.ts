import { NextRequest } from 'next/server';
import proxy from './proxy';

async function redirectLocationFor(acceptLanguage?: string) {
  const headers = acceptLanguage ? { 'accept-language': acceptLanguage } : undefined;
  const response = await proxy(new NextRequest('http://localhost:3000/', { headers }));
  return new URL(response.headers.get('location') ?? '').pathname;
}

describe('proxy', () => {
  it('redirects to /pt when Accept-Language prefers Portuguese', async () => {
    expect(await redirectLocationFor('pt-BR,pt;q=0.9')).toBe('/pt');
  });

  it('redirects to /en when Accept-Language prefers English', async () => {
    expect(await redirectLocationFor('en-US,en;q=0.9')).toBe('/en');
  });

  it('redirects to /en when Accept-Language is an unsupported language', async () => {
    expect(await redirectLocationFor('fr')).toBe('/en');
  });

  it('redirects to /en when there is no Accept-Language header', async () => {
    expect(await redirectLocationFor()).toBe('/en');
  });
});
