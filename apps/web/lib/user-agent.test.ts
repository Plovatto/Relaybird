import { parseUserAgent } from './user-agent';

const CHROME_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const SAFARI_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const FIREFOX_LINUX = 'Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0';

describe('parseUserAgent', () => {
  it.each([
    [CHROME_WINDOWS, { browser: 'Chrome', system: 'Windows' }],
    [SAFARI_IOS, { browser: 'Safari', system: 'iOS' }],
    [FIREFOX_LINUX, { browser: 'Firefox', system: 'Linux' }],
    ['curl/8.0', { browser: null, system: null }],
    [null, { browser: null, system: null }],
  ])('RF-AUTH-05 labels %s', (userAgent, expected) => {
    expect(parseUserAgent(userAgent)).toEqual(expected);
  });
});
