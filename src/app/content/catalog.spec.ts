import { recordScenario } from '@netops/sim-engine/replay/recorder';
import { subnetFacts } from '../learning/explain';
import { gradeLab, runCommands, startLab } from '../learning/lab-checks';
import { AnswerSpec, Hints, LabStep, Step } from '../learning/mission.model';
import { normalizeAnswer } from '../learning/answers';
import {
  CONCEPTS,
  CONCEPTS_BY_ID,
  LABS,
  MISSIONS,
  findLab,
  findMission,
  isMissionUnlocked,
  missionsForWorld,
} from './catalog';
import { WORLD_IDS } from './worlds';

/**
 * Content lint: every mission must be well-formed, every lab solvable, and no hint may leak
 * the answer it is supposed to lead towards.
 */
const allSteps: readonly Step[] = [
  ...MISSIONS.flatMap((m) => [...m.steps, ...(m.challenges ?? [])]),
  ...CONCEPTS.flatMap((c) => c.reviewQuestions),
];

function stepsOfKind<K extends Step['kind']>(kind: K): Extract<Step, { kind: K }>[] {
  return allSteps.filter((s): s is Extract<Step, { kind: K }> => s.kind === kind);
}

function answerLeaks(hints: Hints, answer: AnswerSpec): boolean {
  if (answer.type !== 'text') return false;
  return answer.accept.some((accepted) => {
    const a = normalizeAnswer(accepted).replace(/ /g, '');
    return a.length >= 4 && hints.some((h) => normalizeAnswer(h).replace(/ /g, '').includes(a));
  });
}

describe('content catalog', () => {
  it('has unique mission, concept and step ids', () => {
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
    expect(new Set(CONCEPTS.map((c) => c.id)).size).toBe(CONCEPTS.length);
    for (const mission of MISSIONS) {
      expect(new Set(mission.steps.map((s) => s.id)).size, mission.id).toBe(mission.steps.length);
      expect(mission.steps.at(-1)?.kind, `${mission.id} ends with a debrief`).toBe('debrief');
    }
  });

  it('only references known worlds and concepts', () => {
    for (const mission of MISSIONS) expect(WORLD_IDS).toContain(mission.worldId);
    for (const step of allSteps) {
      if ('conceptId' in step) expect(CONCEPTS_BY_ID.has(step.conceptId), step.id).toBe(true);
    }
    for (const concept of CONCEPTS) {
      expect(concept.reviewQuestions.length, concept.id).toBeGreaterThan(0);
      for (const q of concept.reviewQuestions) expect(q.conceptId).toBe(concept.id);
    }
  });

  it('has a valid correct option for every choice', () => {
    for (const step of stepsOfKind('predict')) {
      expect(
        step.options.map((o) => o.id),
        step.id,
      ).toContain(step.correct);
    }
    for (const step of stepsOfKind('question')) {
      const answer = step.answer;
      if (answer.type !== 'choice') continue;
      expect(
        answer.options.map((o) => o.id),
        step.id,
      ).toContain(answer.correct);
      const correct = answer.options.find((o) => o.id === answer.correct);
      expect(correct?.feedback, `${step.id}: the right option needs no feedback`).toBeUndefined();
    }
  });

  it('never leaks an answer in its hints', () => {
    for (const step of stepsOfKind('question')) {
      expect(answerLeaks(step.hints, step.answer), step.id).toBe(false);
    }
    for (const step of stepsOfKind('worked-example')) {
      for (const line of step.lines) {
        if (line.kind === 'blank')
          expect(answerLeaks(step.hints, line.answer), step.id).toBe(false);
      }
    }
    for (const lab of stepsOfKind('lab')) {
      for (const { command } of lab.solution) {
        const leak = [...lab.hints, ...lab.checks.map((c) => c.description), lab.objective].some(
          (text) => text.includes(command),
        );
        expect(leak, `${lab.id} leaks "${command}"`).toBe(false);
      }
    }
  });

  it('teaches before it asks: no question or practice comes before the first lesson card', () => {
    for (const mission of MISSIONS) {
      const kinds = mission.steps.map((s) => s.kind);
      const firstTeach = kinds.findIndex((k) => k === 'explain' || k === 'briefing');
      const firstAsk = kinds.findIndex(
        (k) => k === 'question' || k === 'worked-example' || k === 'timeline' || k === 'guided',
      );
      expect(firstTeach, `${mission.id}: has lesson cards`).toBeGreaterThanOrEqual(0);
      if (firstAsk >= 0) expect(firstTeach, `${mission.id}: teaches first`).toBeLessThan(firstAsk);
      expect(kinds.includes('lab'), `${mission.id}: labs live in challenges`).toBe(false);
      expect(kinds.includes('predict'), `${mission.id}: no predict-first`).toBe(false);
    }
  });

  it('runs every animated scenario and guided command in the real simulator', () => {
    const broken = /command not found|% Invalid|% Incomplete|% Ambiguous|^Usage:|Unknown command/;
    const problems: string[] = [];
    const run = (
      where: string,
      spec: Parameters<typeof recordScenario>[0],
      beats: readonly { device: string; command: string }[],
    ): void => {
      try {
        const rec = recordScenario(spec, beats);
        rec.beats.forEach((beat, i) => {
          const bad = beat.output.find((line) => broken.test(line));
          if (bad) problems.push(`${where} #${i + 1} \`${beat.command}\`: ${bad}`);
        });
        if (rec.truncated) problems.push(`${where}: recording truncated`);
      } catch (error) {
        problems.push(`${where}: ${String(error)}`);
      }
    };
    for (const mission of MISSIONS) {
      for (const step of mission.steps) {
        if (step.kind === 'guided') {
          run(`${mission.id}/${step.id}`, step.scenario, step.tasks);
          for (const task of step.tasks)
            if (!step.consoles.includes(task.device))
              problems.push(`${mission.id}/${step.id}: no console for ${task.device}`);
        }
        if (step.kind !== 'explain') continue;
        step.cards.forEach((card, i) => {
          if (card.widget?.kind === 'scenario')
            run(`${mission.id}/${step.id} card ${i + 1}`, card.widget.scenario, card.widget.beats);
        });
      }
    }
    expect(problems).toEqual([]);
  });

  it('has well-formed explain cards with valid widgets and checks', () => {
    for (const mission of MISSIONS) {
      for (const step of mission.steps) {
        if (step.kind !== 'explain') continue;
        const where = `${mission.id}/${step.id}`;
        expect(step.cards.length, `${where}: cards`).toBeGreaterThan(0);
        expect(step.cards.length, `${where}: cards`).toBeLessThanOrEqual(10);
        expect(CONCEPTS_BY_ID.has(step.conceptId), `${where}: concept`).toBe(true);
        step.cards.forEach((card, i) => {
          const at = `${where} card ${i + 1}`;
          expect(card.text.trim().length, `${at}: text`).toBeGreaterThan(10);
          const check = card.check;
          if (check) {
            const ids = check.options.map((o) => o.id);
            expect(ids, `${at}: correct option`).toContain(check.correct);
            expect(new Set(ids).size, `${at}: unique option ids`).toBe(ids.length);
            expect(check.options.length, `${at}: options`).toBeGreaterThanOrEqual(2);
          }
          const w = card.widget;
          if (!w) return;
          switch (w.kind) {
            case 'bits':
              for (const v of [w.start, w.target]) {
                if (v !== undefined) expect(v >= 0 && v <= 255, `${at}: bits range`).toBe(true);
              }
              break;
            case 'subnet':
              expect(() => subnetFacts(w.address, w.prefix), `${at}: subnet`).not.toThrow();
              expect(w.prefix >= 8 && w.prefix <= 30, `${at}: prefix range`).toBe(true);
              if (w.target !== undefined)
                expect(w.target >= 8 && w.target <= 30, `${at}: target range`).toBe(true);
              break;
            case 'packet-walk':
              expect(w.hops.length, `${at}: hops`).toBeGreaterThan(1);
              for (const hop of w.hops)
                expect(hop.at >= 0 && hop.at < w.nodes.length, `${at}: hop index`).toBe(true);
              break;
            case 'header':
              expect(w.fields.length, `${at}: fields`).toBeGreaterThan(0);
              break;
            case 'table':
              for (const row of w.rows)
                expect(row.cells.length, `${at}: row width`).toBe(w.columns.length);
              break;
          }
        });
      }
    }
  });

  it('gives every lab unique catalog metadata without leaking the fix', () => {
    const keys = LABS.map((e) => e.key);
    expect(new Set(keys).size, 'unique lab keys').toBe(keys.length);
    for (const { key, lab } of LABS) {
      expect(lab.tags.length, `${key}: tags`).toBeGreaterThan(0);
      expect(
        lab.tags.every((t) => t === t.toLowerCase()),
        `${key}: lowercase tags`,
      ).toBe(true);
      expect(lab.minutes, `${key}: minutes`).toBeGreaterThan(0);
      expect(lab.story.length, `${key}: story`).toBeGreaterThan(20);
      expect(lab.writeup.length, `${key}: writeup`).toBeGreaterThan(40);
      for (const { command } of lab.solution) {
        expect(lab.story.includes(command), `${key}: story leaks "${command}"`).toBe(false);
      }
    }
    expect(findLab(LABS[0]?.key)).toBe(LABS[0]);
    expect(findLab('nope')).toBeUndefined();
  });

  it('has well-formed timelines whose hints do not spell out the order', () => {
    for (const step of stepsOfKind('timeline')) {
      const ids = step.events.map((e) => e.id);
      expect(ids.length, `${step.id}: at least 3 events`).toBeGreaterThanOrEqual(3);
      expect(new Set(ids).size, `${step.id}: unique event ids`).toBe(ids.length);
      const texts = step.events.map((e) => e.text);
      for (const hint of step.hints) {
        const mentioned = texts.filter((t) => hint.includes(t)).length;
        expect(mentioned, `${step.id}: a hint quotes ${mentioned} events`).toBeLessThan(2);
      }
    }
  });

  describe.each(stepsOfKind('lab').map((lab): [string, LabStep] => [lab.id, lab]))(
    'lab %s',
    (_id, lab) => {
      it('starts broken', () => {
        expect(gradeLab(startLab(lab), lab).passed).toBe(false);
      });

      it('is solved by its reference solution', () => {
        const sim = startLab(lab);
        expect(runCommands(sim, lab.solution)).toBeNull();
        const report = gradeLab(sim, lab);
        expect(report.results.filter((r) => !r.passed)).toEqual([]);
        expect(report.passed).toBe(true);
      });

      it('only offers consoles for devices in the scenario', () => {
        const ids = lab.scenario.devices.map((d) => d.id);
        for (const id of lab.consoles) expect(ids).toContain(id);
      });
    },
  );

  it('unlocks missions in order within a world', () => {
    const [first, second] = missionsForWorld('w0');
    if (!first || !second) throw new Error('World 0 needs at least two missions');
    expect(isMissionUnlocked(first, new Set())).toBe(true);
    expect(isMissionUnlocked(second, new Set())).toBe(false);
    expect(isMissionUnlocked(second, new Set([first.id]))).toBe(true);
    expect(findMission(second.id)).toBe(second);
    expect(findMission('nope')).toBeUndefined();
  });
});
