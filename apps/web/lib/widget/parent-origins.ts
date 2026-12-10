type ParentHints = Readonly<{
  ancestorOrigins?: ArrayLike<string> | undefined;
  referrer: string;
}>;

function originOf(value: string): string | null {
  if (!URL.canParse(value)) {
    return null;
  }
  const { origin } = new URL(value);
  return origin === 'null' ? null : origin;
}

export function candidateParentOrigins({ ancestorOrigins, referrer }: ParentHints): string[] {
  const nearest = ancestorOrigins && ancestorOrigins.length > 0 ? ancestorOrigins[0] : undefined;
  const candidates = [nearest, referrer]
    .map((value) => (value ? originOf(value) : null))
    .filter((origin): origin is string => origin !== null);
  return [...new Set(candidates)];
}
