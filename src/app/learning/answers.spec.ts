import { checkAnswer, correctAnswerText, normalizeAnswer, parseNumberAnswer } from './answers';
import { AnswerSpec } from './mission.model';

describe('normalizeAnswer / parseNumberAnswer', () => {
  it('normalises case, spacing and a trailing full stop', () => {
    expect(normalizeAnswer('  Destination   MAC. ')).toBe('destination mac');
  });

  it('parses decimal, hex and binary numbers', () => {
    expect(parseNumberAnswer('172')).toBe(172);
    expect(parseNumberAnswer('1,024')).toBe(1024);
    expect(parseNumberAnswer('0xC0')).toBe(192);
    expect(parseNumberAnswer('0b1010 1100')).toBe(172);
    expect(parseNumberAnswer('twelve')).toBeNull();
    expect(parseNumberAnswer('12abc')).toBeNull();
  });
});

describe('checkAnswer', () => {
  const choice: AnswerSpec = {
    type: 'choice',
    correct: 'b',
    options: [
      {
        id: 'a',
        text: '255',
        feedback: '255 is the largest value, not how many values there are.',
      },
      { id: 'b', text: '256' },
      { id: 'c', text: '8' },
    ],
  };

  it('checks choices and returns misconception feedback for a wrong option', () => {
    expect(checkAnswer(choice, 'b').correct).toBe(true);
    expect(checkAnswer(choice, 'a')).toEqual({
      correct: false,
      invalid: false,
      feedback: '255 is the largest value, not how many values there are.',
    });
    expect(checkAnswer(choice, 'c').feedback).toBeNull();
    expect(checkAnswer(choice, 'zzz').invalid).toBe(true);
  });

  it('accepts text answers regardless of case and spacing', () => {
    const spec: AnswerSpec = {
      type: 'text',
      accept: ['11001000'],
      misconceptions: [{ match: ['00010011'], feedback: 'You wrote the bits in reverse order.' }],
    };
    expect(checkAnswer(spec, '1100 1000').correct).toBe(true);
    expect(checkAnswer(spec, '0001 0011').feedback).toBe('You wrote the bits in reverse order.');
    expect(checkAnswer(spec, '11111111')).toEqual({
      correct: false,
      invalid: false,
      feedback: null,
    });
  });

  it('compares numbers by value, whatever base the student typed', () => {
    const spec: AnswerSpec = {
      type: 'number',
      value: 11,
      misconceptions: [{ match: ['1011'], feedback: 'You read the bits as a decimal number.' }],
    };
    expect(checkAnswer(spec, '11').correct).toBe(true);
    expect(checkAnswer(spec, '0xb').correct).toBe(true);
    expect(checkAnswer(spec, '1011').feedback).toBe('You read the bits as a decimal number.');
  });

  it('treats empty or unparseable input as invalid, not as a wrong attempt', () => {
    expect(checkAnswer(choice, '  ').invalid).toBe(true);
    expect(checkAnswer({ type: 'number', value: 1 }, 'one')).toEqual({
      correct: false,
      invalid: true,
      feedback: 'Enter a number, for example 42.',
    });
  });

  it('gives the canonical answer text for reveals', () => {
    expect(correctAnswerText(choice)).toBe('256');
    expect(correctAnswerText({ type: 'text', accept: ['192.168.1.10', '192.168.001.010'] })).toBe(
      '192.168.1.10',
    );
    expect(correctAnswerText({ type: 'number', value: 172 })).toBe('172');
  });
});
