import en from './en.json';
import pt from './pt.json';

type Tree = { [key: string]: string | Tree };

function flattenKeys(tree: Tree, prefix = ''): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? [path] : flattenKeys(value, path);
  });
}

describe('messages', () => {
  it('RNF-08 pt and en message files have the same keys', () => {
    expect(flattenKeys(pt).sort()).toEqual(flattenKeys(en).sort());
  });
});
