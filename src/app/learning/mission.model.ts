import type { ScenarioSpec } from '@netops/sim-engine';
import type { WorldId } from '../content/worlds';

/**
 * Lesson content model. Missions are plain data: authors write content, not code.
 * Every rule here serves the teaching method: predict, worked example, practice, lab, explain back.
 */

/** Three hint tiers, in order: a nudge question, the concept, one partial step. Never the full answer. */
export type Hints = readonly [nudge: string, concept: string, partialStep: string];

export interface ChoiceOption {
  readonly id: string;
  readonly text: string;
  /** Shown when this wrong option is picked. Targets the misconception; never names the right option. */
  readonly feedback?: string;
}

/** A common wrong answer with feedback that explains the mistake without giving the answer. */
export interface Misconception {
  readonly match: readonly string[];
  readonly feedback: string;
}

export type AnswerSpec =
  | { readonly type: 'choice'; readonly options: readonly ChoiceOption[]; readonly correct: string }
  | {
      readonly type: 'text';
      readonly accept: readonly string[];
      readonly misconceptions?: readonly Misconception[];
      readonly placeholder?: string;
    }
  | {
      readonly type: 'number';
      readonly value: number;
      readonly misconceptions?: readonly Misconception[];
      readonly placeholder?: string;
    };

export type BlankAnswerSpec = Extract<AnswerSpec, { type: 'text' | 'number' }>;

export interface BriefingStep {
  readonly kind: 'briefing';
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
}

/**
 * Teach one idea at a time, Brilliant-style: a short card, often with something to play with,
 * sometimes with a one-tap check. The student moves on only after interacting.
 */
export interface ExplainStep {
  readonly kind: 'explain';
  readonly id: string;
  readonly conceptId: string;
  readonly title: string;
  readonly cards: readonly ExplainCard[];
}

export interface ExplainCard {
  /** Rich text: `backticks` for code, **bold**. One idea, two to four sentences. */
  readonly text: string;
  readonly widget?: ExplainWidget;
  /** Optional quick check; wrong picks show feedback and can be retried at no cost. */
  readonly check?: CardCheck;
}

export interface CardCheck {
  readonly prompt: string;
  readonly options: readonly ChoiceOption[];
  readonly correct: string;
  /** Shown once answered correctly. */
  readonly why: string;
}

export type ExplainWidget =
  ScenarioWidget | BitsWidget | SubnetWidget | PacketWalkWidget | HeaderWidget | TableWidget;

/**
 * Motion: a tiny network runs in the real simulator, each beat's command is recorded, then the
 * frames are replayed as packets moving along the cables, with captions and live tables.
 */
export interface ScenarioWidget {
  readonly kind: 'scenario';
  readonly title: string;
  /** Network to build, in the same format as labs. Keep it to 2-5 devices. */
  readonly scenario: ScenarioSpec;
  /** Played in order; each beat runs one command and animates the frames it caused. */
  readonly beats: readonly ScenarioBeat[];
  /** Device tables shown beside the diagram, updated as the animation plays. */
  readonly watch?: readonly ScenarioWatch[];
}

export interface ScenarioBeat {
  /** Device the command runs on. */
  readonly device: string;
  readonly command: string;
  /** What to notice during this beat (rich text). */
  readonly caption: string;
}

export interface ScenarioWatch {
  readonly device: string;
  readonly table: 'mac' | 'arp' | 'routes';
}

/** Eight toggleable bits with their place values and the decimal total. */
export interface BitsWidget {
  readonly kind: 'bits';
  /** Start value, 0-255. */
  readonly start?: number;
  /** The student must reach this value to continue. */
  readonly target?: number;
}

/** An address with a prefix slider: shows mask, network, broadcast and usable hosts live. */
export interface SubnetWidget {
  readonly kind: 'subnet';
  readonly address: string;
  readonly prefix: number;
  /** The student must set this prefix to continue. */
  readonly target?: number;
}

/** A packet stepping across a path, one hop at a time. */
export interface PacketWalkWidget {
  readonly kind: 'packet-walk';
  /** Device names left to right, e.g. ['pc1', 'sw1', 'r1', 'server']. */
  readonly nodes: readonly string[];
  readonly hops: readonly PacketHop[];
}

export interface PacketHop {
  /** Index into `nodes` where the packet is during this hop. */
  readonly at: number;
  /** Short label, e.g. "ARP request (broadcast)". */
  readonly label: string;
  readonly text: string;
}

/** A header laid out as clickable fields; every field must be opened to continue. */
export interface HeaderWidget {
  readonly kind: 'header';
  readonly title: string;
  readonly fields: readonly HeaderField[];
}

export interface HeaderField {
  readonly name: string;
  readonly value: string;
  readonly text: string;
  /** Relative width in the layout (e.g. bits). Defaults to 1. */
  readonly size?: number;
}

/** A table that fills in one row at a time, each row with its explanation. */
export interface TableWidget {
  readonly kind: 'table';
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly { readonly cells: readonly string[]; readonly text: string }[];
}

/**
 * "Try it": a live simulator with a coach. Each task shows the exact command and why it is used;
 * the student runs it, then reads what the output means. Teaches how, before Labs test it.
 */
export interface GuidedStep {
  readonly kind: 'guided';
  readonly id: string;
  readonly conceptId: string;
  readonly title: string;
  readonly objective: string;
  readonly scenario: ScenarioSpec;
  readonly consoles: readonly string[];
  readonly tasks: readonly GuidedTask[];
}

export interface GuidedTask {
  readonly device: string;
  /** The exact command to type; shown in full and clickable to fill in the console. */
  readonly command: string;
  /** Why this command, before running it (rich text). */
  readonly why: string;
  /** What the output means, shown after running it (rich text). */
  readonly explain: string;
  /** Other spellings accepted as done (e.g. abbreviations like `sh ip int br`). */
  readonly accept?: readonly string[];
}

/** Predict before learning: commit to an answer (and a confidence) before any theory is shown. */
export interface PredictStep {
  readonly kind: 'predict';
  readonly id: string;
  readonly conceptId: string;
  readonly prompt: string;
  readonly options: readonly ChoiceOption[];
  readonly correct: string;
  /** The explanation shown after the student commits, right or wrong. */
  readonly reveal: string;
}

export type WorkedLine =
  | { readonly kind: 'shown'; readonly text: string; readonly why?: string }
  | {
      readonly kind: 'blank';
      readonly prompt: string;
      readonly answer: BlankAnswerSpec;
      readonly why?: string;
    };

/** Worked example with faded steps: early lines are shown, later ones must be filled in. */
export interface WorkedExampleStep {
  readonly kind: 'worked-example';
  readonly id: string;
  readonly conceptId: string;
  readonly title: string;
  readonly problem: string;
  readonly lines: readonly WorkedLine[];
  readonly hints: Hints;
}

export interface QuestionStep {
  readonly kind: 'question';
  readonly id: string;
  readonly conceptId: string;
  readonly prompt: string;
  readonly answer: AnswerSpec;
  readonly hints: Hints;
  /** Why the answer is right. Shown once the student has solved (or revealed) it. */
  readonly explanation: string;
  /**
   * Asks about this mission's own lab, replay or story (an address it showed, "before the fix",
   * "the previous question"). Answerable only right there, so mastery checks leave it out.
   */
  readonly missionOnly?: boolean;
}

/** Declarative lab check; `description` is what the student sees, so it must not give the fix away. */
export type LabCheckSpec =
  | {
      readonly type: 'host-address';
      readonly host: string;
      readonly cidr: string;
      readonly description: string;
    }
  | {
      readonly type: 'host-gateway';
      readonly host: string;
      readonly gateway: string;
      readonly description: string;
    }
  | {
      readonly type: 'reach';
      readonly from: string;
      readonly to: string;
      readonly description: string;
    }
  | {
      readonly type: 'no-reach';
      readonly from: string;
      readonly to: string;
      readonly description: string;
    }
  | {
      readonly type: 'arp-entry';
      readonly host: string;
      readonly ip: string;
      /** Host whose MAC the entry must point to. Omit to only require that an entry exists. */
      readonly owner?: string;
      readonly description: string;
    }
  | {
      readonly type: 'mac-learned';
      readonly switchId: string;
      readonly host: string;
      readonly port: string;
      readonly description: string;
    }
  | {
      /** No redundant active path between switches (no broadcast storm). */
      readonly type: 'loop-free';
      readonly description: string;
    }
  | {
      /** TCP handshake from a host to target:port succeeds (open) or fails (closed). */
      readonly type: 'tcp-port';
      readonly from: string;
      readonly to: string;
      readonly port: number;
      readonly expect: 'open' | 'closed';
      readonly description: string;
    }
  | {
      readonly type: 'http';
      readonly from: string;
      readonly to: string;
      readonly port?: number;
      readonly path?: string;
      /** Text the page must contain. */
      readonly contains?: string;
      readonly description: string;
    }
  | {
      readonly type: 'dns-resolves';
      readonly host: string;
      readonly name: string;
      readonly ip?: string;
      readonly description: string;
    }
  | {
      readonly type: 'dhcp-leased';
      readonly host: string;
      readonly subnet?: string;
      readonly description: string;
    }
  | {
      readonly type: 'acl-applied';
      readonly routerId: string;
      readonly port: string;
      readonly direction: 'in' | 'out';
      readonly description: string;
    }
  | {
      readonly type: 'nat-translates';
      readonly routerId: string;
      readonly insideIp: string;
      readonly description: string;
    }
  | {
      /** The host's ARP entry for `ip` points at its real owner (default) or has been poisoned. */
      readonly type: 'arp-genuine';
      readonly host: string;
      readonly ip: string;
      readonly expect?: 'genuine' | 'poisoned';
      readonly description: string;
    }
  | {
      /** The IDS sensor on `sensor` raised an alert (default) or none, optionally by sid/source. */
      readonly type: 'ids-alert';
      readonly sensor: string;
      readonly sid?: number;
      readonly src?: string;
      readonly expect?: 'alert' | 'none';
      readonly description: string;
    }
  | {
      readonly type: 'port-security';
      readonly switchId: string;
      readonly port: string;
      /** Most MAC addresses the port may allow. */
      readonly maximum?: number;
      readonly description: string;
    }
  | {
      /** The host's DHCP lease came from this server (not a rogue one). */
      readonly type: 'dhcp-server';
      readonly host: string;
      readonly server: string;
      readonly description: string;
    };

export interface LabCommand {
  readonly device: string;
  readonly command: string;
}

export interface LabStep {
  readonly kind: 'lab';
  readonly id: string;
  readonly conceptId: string;
  readonly title: string;
  readonly objective: string;
  readonly scenario: ScenarioSpec;
  /** Devices the student can open a console on. */
  readonly consoles: readonly string[];
  readonly checks: readonly LabCheckSpec[];
  readonly hints: Hints;
  /** A known-good fix. Content tests run it to prove the lab is solvable; shown only on reveal. */
  readonly solution: readonly LabCommand[];
  /** Labs catalog (HTB/LeetCode-style) metadata. */
  readonly difficulty: LabDifficulty;
  /** Topic tags for filtering, lowercase, e.g. ['dhcp', 'troubleshooting']. */
  readonly tags: readonly string[];
  /** Expected minutes to solve. */
  readonly minutes: number;
  /** A short, in-world scenario framing the problem, like a ticket or incident report. */
  readonly story: string;
  /** Explanation of the root cause and the fix, unlocked once solved (or revealed). */
  readonly writeup: string;
  /** A free first move for beginners: where to look first (never the fix itself). */
  readonly start?: string;
}

export type LabDifficulty = 'easy' | 'medium' | 'hard';

export interface RubricItem {
  /** The key idea, shown after submission. */
  readonly idea: string;
  /** Any of these words or phrases counts as covering the idea. */
  readonly keywords: readonly string[];
}

/** One event of an incident; `time` is shown only once the order is solved or revealed. */
export interface TimelineEvent {
  readonly id: string;
  readonly text: string;
  readonly time?: string;
}

/**
 * Put the events of an incident in order (drag, or move up/down with the keyboard).
 * `events` are listed in the CORRECT order; the player shuffles them.
 */
export interface TimelineStep {
  readonly kind: 'timeline';
  readonly id: string;
  readonly conceptId: string;
  readonly prompt: string;
  readonly events: readonly TimelineEvent[];
  readonly hints: Hints;
  /** Why this order is right. Shown once the student has solved (or revealed) it. */
  readonly explanation: string;
}

/** Explain it back: the student writes the reasoning in their own words. */
export interface DebriefStep {
  readonly kind: 'debrief';
  readonly id: string;
  readonly prompt: string;
  readonly rubric: readonly RubricItem[];
  readonly modelAnswer: string;
}

export type Step =
  | BriefingStep
  | ExplainStep
  | GuidedStep
  | PredictStep
  | WorkedExampleStep
  | QuestionStep
  | TimelineStep
  | LabStep
  | DebriefStep;

export type StepKind = Step['kind'];

export interface Mission {
  readonly id: string;
  readonly worldId: WorldId;
  readonly title: string;
  readonly summary: string;
  readonly minutes: number;
  readonly steps: readonly Step[];
  /** 2-3 plain "You will be able to..." goals, shown before the mission starts. */
  readonly goals?: readonly string[];
  /** Unguided labs on this mission's topic, solved in the Labs section, not in the lesson. */
  readonly challenges?: readonly LabStep[];
}

export interface Concept {
  readonly id: string;
  readonly worldId: WorldId;
  readonly title: string;
  /** Extra question variants used by spaced review and mastery checks. */
  readonly reviewQuestions: readonly QuestionStep[];
}

/** A beginner glossary term. Lesson text links to it with [[term]] or [[shown text|term]]. */
export interface GlossaryEntry {
  /** Lowercase key, e.g. 'mac address'. */
  readonly term: string;
  /** One or two plain sentences, no jargon. */
  readonly short: string;
  /** An everyday comparison, e.g. "like a street address for a building". */
  readonly analogy?: string;
}
