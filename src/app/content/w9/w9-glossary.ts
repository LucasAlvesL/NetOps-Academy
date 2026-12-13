import type { GlossaryEntry } from '../../learning/mission.model';

export const W9_GLOSSARY: readonly GlossaryEntry[] = [
  {
    term: 'kill chain',
    short:
      'A model that splits an intrusion into seven stages, from reconnaissance to the attacker’s goal. Breaking any one link stops the attack.',
    analogy: 'The steps of a burglary: scout, plan, get in, take, leave.',
  },
  {
    term: 'beaconing',
    short:
      'Small, regular outbound connections from an infected machine to the attacker’s server, asking for orders.',
    analogy: 'A spy phoning home at the same time every hour.',
  },
  {
    term: 'utc',
    short:
      'Coordinated Universal Time: one world time with no time zones and no summer time. Logs in UTC can be compared directly.',
  },
  {
    term: 'timeline',
    short:
      'Every event from every source put in one order, in one time zone, with where it came from. It shows how an attack unfolded.',
    analogy: 'A detective’s wall of notes, pinned up in order.',
  },
  {
    term: 'dwell time',
    short:
      'How long an attacker was inside before anyone noticed: from the first sign of compromise to detection.',
    analogy: 'How long an intruder lived in the attic before the family heard a noise.',
  },
  {
    term: 'containment',
    short:
      'The first job while an attack is still running: stop it spreading, without destroying the evidence.',
    analogy: 'Closing the fire doors before you start looking for the cause.',
  },
  {
    term: 'root cause',
    short:
      'The condition you control that made an incident possible. Not the attacker, and not the symptom.',
    analogy: 'The unlocked door, not the burglar and not the missing television.',
  },
  {
    term: 'impact',
    short:
      'What an incident affected and for how long, such as which services were down or which data was exposed.',
  },
  {
    term: 'blameless',
    short:
      'A way of writing incident reports that fixes processes, not people. It asks why the system let one mistake become an incident.',
  },
  {
    term: 'port forward',
    short:
      'A rule on a router that sends traffic arriving at one public port to a machine inside. It makes that service reachable from the internet.',
    analogy: 'A receptionist who sends every caller for extension 22 straight to one desk.',
  },
];
