type Rule = readonly [RegExp, string];

const BROWSERS: readonly Rule[] = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SYSTEMS: readonly Rule[] = [
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

function match(rules: readonly Rule[], userAgent: string): string | null {
  return rules.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
}

export type UserAgentLabel = Readonly<{ browser: string | null; system: string | null }>;

export function parseUserAgent(userAgent: string | null): UserAgentLabel {
  if (userAgent === null) {
    return { browser: null, system: null };
  }
  return { browser: match(BROWSERS, userAgent), system: match(SYSTEMS, userAgent) };
}
