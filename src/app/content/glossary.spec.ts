import { CONCEPTS, MISSIONS } from './catalog';
import { GLOSSARY, GLOSSARY_BY_TERM, glossaryKey, glossaryLinks } from './glossary';

/** Every string anywhere in a piece of content, with the path it was found at. */
function* strings(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === 'string') {
    yield [path, value];
  } else if (Array.isArray(value)) {
    for (const [i, item] of value.entries()) yield* strings(item, `${path}[${i}]`);
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) yield* strings(item, `${path}.${key}`);
  }
}

describe('glossary', () => {
  it('defines each term once, as a lowercase key with a plain definition', () => {
    const seen = new Set<string>();
    for (const entry of GLOSSARY) {
      expect(entry.term, entry.term).toBe(glossaryKey(entry.term));
      expect(seen.has(entry.term), `duplicate term "${entry.term}"`).toBe(false);
      expect(entry.short.trim().length, entry.term).toBeGreaterThan(10);
      seen.add(entry.term);
    }
  });

  it('defines every term that lesson text links to with [[term]]', () => {
    const missing: string[] = [];
    for (const content of [...MISSIONS, ...CONCEPTS]) {
      for (const [path, text] of strings(content, content.id)) {
        for (const term of glossaryLinks(text)) {
          if (!GLOSSARY_BY_TERM.has(term)) missing.push(`${path}: [[${term}]]`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('reads the term after the bar in [[shown|term]]', () => {
    expect(glossaryLinks('An [[ARP]] reply and [[MAC addresses|mac address]].')).toEqual([
      'arp',
      'mac address',
    ]);
  });
});
