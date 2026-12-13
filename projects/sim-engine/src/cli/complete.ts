/**
 * Command completion shared by every dialect: Tab completion, suggestion lists and IOS `?` help.
 * A command is described by a pattern of keywords and `<placeholders>`; a final `<...>` takes
 * the rest of the line. Keywords may be abbreviated while typing, like IOS (`sh ip int br`).
 */

export interface CompletionEntry {
  readonly pattern: readonly string[];
  /** Full syntax, e.g. `ip address <ip> <mask>`. */
  readonly usage: string;
  /** One line on what it does. */
  readonly summary: string;
  /** Values offered for placeholders, keyed by pattern index (e.g. interface names). */
  readonly values?: Readonly<Record<number, readonly string[]>>;
}

export interface CompletionCandidate {
  /** The word to insert. Empty for argument placeholders and for "the command is complete". */
  readonly text: string;
  /** `keyword` and `value` can be inserted; `argument` and `end` are shown only. */
  readonly kind: 'keyword' | 'value' | 'argument' | 'end';
  /** What to show: the keyword, the `<placeholder>`, or `<cr>`. */
  readonly label: string;
  readonly usage: string;
  readonly summary: string;
}

export interface CompletionResult {
  readonly candidates: readonly CompletionCandidate[];
  /** Text to append to the line on Tab (may be empty). */
  readonly common: string;
}

export const EMPTY_COMPLETION: CompletionResult = { candidates: [], common: '' };

export function isPlaceholder(word: string): boolean {
  return word.startsWith('<');
}

/** Splits a line into the finished tokens and the word being typed ('' after a space). */
export function splitLine(line: string): { tokens: string[]; partial: string } {
  const words = line.trimStart().split(/\s+/);
  const endsWithSpace = line === '' || /\s$/.test(line);
  const partial = endsWithSpace ? '' : (words.pop() ?? '');
  return { tokens: words.filter((w) => w !== ''), partial };
}

/** Splits an IOS-style help string (`usage   summary`) on its first run of 2+ spaces. */
export function splitHelp(help: string): { usage: string; summary: string } {
  const match = /^(.*?\S)\s{2,}(\S.*)$/.exec(help.trim());
  return match
    ? { usage: match[1] ?? '', summary: match[2] ?? '' }
    : { usage: help.trim(), summary: '' };
}

function keywordMatches(word: string, token: string): boolean {
  return word.startsWith(token.toLowerCase());
}

/** Candidates for the next word after `tokens`, filtered by the `partial` being typed. */
export function complete(
  entries: readonly CompletionEntry[],
  tokens: readonly string[],
  partial: string,
): CompletionResult {
  const byLabel = new Map<string, { candidate: CompletionCandidate; usages: string[] }>();
  const lowerPartial = partial.toLowerCase();

  const add = (candidate: CompletionCandidate): void => {
    const key = `${candidate.kind}:${candidate.label}`;
    const existing = byLabel.get(key);
    if (existing) {
      if (!existing.usages.includes(candidate.usage)) existing.usages.push(candidate.usage);
      return;
    }
    byLabel.set(key, { candidate, usages: [candidate.usage] });
  };

  for (const entry of entries) {
    const position = matchPrefix(entry.pattern, tokens);
    if (position === null) continue;
    const word = entry.pattern[position];
    if (word === undefined) {
      if (partial === '') {
        add({ text: '', kind: 'end', label: '<cr>', usage: entry.usage, summary: entry.summary });
      }
      continue;
    }
    if (isPlaceholder(word)) {
      const values = entry.values?.[position] ?? [];
      for (const value of values) {
        if (value.toLowerCase().startsWith(lowerPartial)) {
          add({
            text: value,
            kind: 'value',
            label: value,
            usage: entry.usage,
            summary: entry.summary,
          });
        }
      }
      add({ text: '', kind: 'argument', label: word, usage: entry.usage, summary: entry.summary });
      continue;
    }
    if (keywordMatches(word, partial)) {
      add({ text: word, kind: 'keyword', label: word, usage: entry.usage, summary: entry.summary });
    }
  }

  // A word shared by several commands lists their forms, so the full syntax is always visible.
  const candidates = [...byLabel.values()]
    .map(({ candidate, usages }) =>
      usages.length === 1 || candidate.kind !== 'keyword'
        ? candidate
        : {
            ...candidate,
            usage: usages.slice(0, 3).join(' · ') + (usages.length > 3 ? ' · …' : ''),
            summary: `${usages.length} commands`,
          },
    )
    .sort(orderCandidates);
  return { candidates, common: commonSuffix(candidates, partial) };
}

/** Index of the pattern word that comes after `tokens`, or null if the tokens don't fit. */
function matchPrefix(pattern: readonly string[], tokens: readonly string[]): number | null {
  for (let i = 0; i < tokens.length; i++) {
    const word = pattern[i];
    if (word === undefined) return null;
    if (word === '<...>') return null; // Free text: nothing more to suggest.
    if (isPlaceholder(word)) continue;
    if (!keywordMatches(word, tokens[i] ?? '')) return null;
  }
  return tokens.length;
}

const KIND_ORDER: Readonly<Record<CompletionCandidate['kind'], number>> = {
  keyword: 0,
  value: 1,
  argument: 2,
  end: 3,
};

function orderCandidates(a: CompletionCandidate, b: CompletionCandidate): number {
  return KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.label.localeCompare(b.label);
}

function commonSuffix(candidates: readonly CompletionCandidate[], partial: string): string {
  const insertable = candidates.filter((c) => c.kind === 'keyword' || c.kind === 'value');
  if (insertable.length === 0) return '';
  const texts = insertable.map((c) => c.text);
  let shared = texts[0] ?? '';
  for (const text of texts) {
    while (!text.toLowerCase().startsWith(shared.toLowerCase())) shared = shared.slice(0, -1);
  }
  const onlyChoice = insertable.length === 1 && candidates.length === 1;
  if (shared.length < partial.length) return '';
  const rest = shared.slice(partial.length);
  return onlyChoice ? `${rest} ` : rest;
}

/** IOS-style `?` output for a set of candidates. */
export function formatHelp(result: CompletionResult): string[] {
  if (result.candidates.length === 0) return ['% Unrecognized command'];
  return result.candidates.map((c) => {
    const detail = c.kind === 'end' ? '' : c.summary || c.usage;
    return `  ${c.label.padEnd(22)} ${detail}`.trimEnd();
  });
}
