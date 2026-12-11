import type { WidgetLocale } from '@relaybird/loader/config';
import { pickLocale } from '@relaybird/loader/text';

const MAX_HEADER_LENGTH = 1000;
const MAX_LANGUAGES = 20;

type RankedLanguage = Readonly<{ tag: string; weight: number; position: number }>;

function rank(entry: string, position: number): RankedLanguage | null {
  const [tag = '', ...params] = entry.trim().split(';');
  const weightParam = params.map((param) => param.trim()).find((param) => param.startsWith('q='));
  const weight = weightParam === undefined ? 1 : Number(weightParam.slice(2));
  if (tag === '' || !Number.isFinite(weight) || weight <= 0) {
    return null;
  }
  return { tag, weight, position };
}

export function parseRequestedLocale(value: string | null): WidgetLocale | null {
  return value === 'pt' || value === 'en' ? value : null;
}

export function pickEmbedLocale(
  acceptLanguage: string | null | undefined,
  fallback: WidgetLocale,
): WidgetLocale {
  if (!acceptLanguage || acceptLanguage.length > MAX_HEADER_LENGTH) {
    return fallback;
  }
  const ranked = acceptLanguage
    .split(',')
    .slice(0, MAX_LANGUAGES)
    .map(rank)
    .filter((entry): entry is RankedLanguage => entry !== null)
    .sort((a, b) => b.weight - a.weight || a.position - b.position);
  return pickLocale(
    ranked.map((entry) => entry.tag),
    fallback,
  );
}
