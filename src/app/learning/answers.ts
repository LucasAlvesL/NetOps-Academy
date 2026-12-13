import { AnswerSpec, Misconception } from './mission.model';

export interface AnswerResult {
  readonly correct: boolean;
  /** Empty or unparseable input: not counted as an attempt. */
  readonly invalid: boolean;
  /** Targeted feedback for a known mistake, or an input hint when invalid. Never the right answer. */
  readonly feedback: string | null;
}

/** Lower-case, trimmed, single-spaced, without a trailing full stop. */
export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '');
}

/** Normalised and without spaces, so "1100 1000" equals "11001000". */
function compact(value: string): string {
  return normalizeAnswer(value).replace(/ /g, '');
}

/** Accepts decimal, 0x-hex and 0b-binary, ignoring spaces, commas and underscores. */
export function parseNumberAnswer(raw: string): number | null {
  const value = normalizeAnswer(raw).replace(/[\s_,]/g, '');
  if (/^0x[0-9a-f]+$/.test(value)) return parseInt(value.slice(2), 16);
  if (/^0b[01]+$/.test(value)) return parseInt(value.slice(2), 2);
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return null;
}

export function checkAnswer(spec: AnswerSpec, raw: string): AnswerResult {
  if (raw.trim() === '') {
    return invalid(spec.type === 'choice' ? 'Pick an option first.' : 'Type an answer first.');
  }
  switch (spec.type) {
    case 'choice': {
      const option = spec.options.find((o) => o.id === raw);
      if (!option) return invalid('Pick one of the options.');
      return option.id === spec.correct ? correct() : wrong(option.feedback ?? null);
    }
    case 'text': {
      const value = compact(raw);
      if (spec.accept.some((accepted) => compact(accepted) === value)) return correct();
      return wrong(misconceptionFeedback(spec.misconceptions, value));
    }
    case 'number': {
      const value = parseNumberAnswer(raw);
      if (value === null) return invalid('Enter a number, for example 42.');
      if (value === spec.value) return correct();
      return wrong(misconceptionFeedback(spec.misconceptions, compact(raw)));
    }
  }
}

/** The canonical right answer, for reveals and solved worked-example lines. */
export function correctAnswerText(spec: AnswerSpec): string {
  switch (spec.type) {
    case 'choice':
      return spec.options.find((o) => o.id === spec.correct)?.text ?? spec.correct;
    case 'text':
      return spec.accept[0] ?? '';
    case 'number':
      return String(spec.value);
  }
}

function misconceptionFeedback(
  misconceptions: readonly Misconception[] | undefined,
  compactValue: string,
): string | null {
  return (
    misconceptions?.find((m) => m.match.some((candidate) => compact(candidate) === compactValue))
      ?.feedback ?? null
  );
}

function correct(): AnswerResult {
  return { correct: true, invalid: false, feedback: null };
}

function wrong(feedback: string | null): AnswerResult {
  return { correct: false, invalid: false, feedback };
}

function invalid(feedback: string): AnswerResult {
  return { correct: false, invalid: true, feedback };
}
