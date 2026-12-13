import { GlossaryEntry } from '../learning/mission.model';
import { W0_GLOSSARY } from './w0/w0-glossary';
import { W1_GLOSSARY } from './w1/w1-glossary';
import { W2_GLOSSARY } from './w2/w2-glossary';
import { W3_GLOSSARY } from './w3/w3-glossary';
import { W4_GLOSSARY } from './w4/w4-glossary';
import { W5_GLOSSARY } from './w5/w5-glossary';
import { W6_GLOSSARY } from './w6/w6-glossary';
import { W7_GLOSSARY } from './w7/w7-glossary';
import { W8_GLOSSARY } from './w8/w8-glossary';
import { W9_GLOSSARY } from './w9/w9-glossary';

/** Every world's glossary. A term is defined once and can be linked from any world. */
export const GLOSSARY: readonly GlossaryEntry[] = [
  ...W0_GLOSSARY,
  ...W1_GLOSSARY,
  ...W2_GLOSSARY,
  ...W3_GLOSSARY,
  ...W4_GLOSSARY,
  ...W5_GLOSSARY,
  ...W6_GLOSSARY,
  ...W7_GLOSSARY,
  ...W8_GLOSSARY,
  ...W9_GLOSSARY,
];

/** The lookup key for a link's term: trimmed and lowercase, so `[[ARP]]` finds 'arp'. */
export function glossaryKey(term: string): string {
  return term.trim().toLowerCase();
}

export const GLOSSARY_BY_TERM: ReadonlyMap<string, GlossaryEntry> = new Map(
  GLOSSARY.map((entry) => [glossaryKey(entry.term), entry]),
);

/** `[[term]]` or `[[shown text|term]]` in lesson text. */
export const GLOSSARY_LINK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

/** The glossary keys linked from a piece of lesson text. */
export function glossaryLinks(text: string): string[] {
  return [...text.matchAll(GLOSSARY_LINK)].map((m) => glossaryKey(m[2] ?? m[1] ?? ''));
}
