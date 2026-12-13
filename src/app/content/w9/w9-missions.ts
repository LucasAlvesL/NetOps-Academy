import { Concept, Mission } from '../../learning/mission.model';

/**
 * World 9 — Incident Response. The final world puts every earlier skill to work on whole
 * incidents: map them to the kill chain, rebuild what happened from evidence, contain an attack
 * that is still running, and write the report that stops it happening again. All attacks are
 * simulated; grading checks the contained network state, never the commands typed.
 */

export const W9_CONCEPTS: readonly Concept[] = [
  {
    id: 'w9-kill-chain',
    worldId: 'w9',
    title: 'The kill chain',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w9-kill-chain-r1',
        conceptId: 'w9-kill-chain',
        prompt:
          'A port scan from an unknown internet address hits your firewall. Which kill-chain stage is the attacker in?',
        answer: {
          type: 'choice',
          correct: 'recon',
          options: [
            { id: 'recon', text: 'Reconnaissance: finding out what is exposed' },
            {
              id: 'exploit',
              text: 'Exploitation',
              feedback: 'Nothing has been broken into yet. The attacker is still looking.',
            },
            {
              id: 'actions',
              text: 'Actions on objectives',
              feedback: 'That is the last stage, when the attacker already has what they need.',
            },
          ],
        },
        hints: [
          'Has the attacker gained anything yet?',
          'What does a scan tell its sender?',
          'The first stage is about gathering information.',
        ],
        explanation:
          'Scanning is reconnaissance: the attacker maps hosts and open ports before choosing a way in. Spotting it early gives defenders the most time to react.',
      },
      {
        kind: 'question',
        id: 'w9-kill-chain-r2',
        conceptId: 'w9-kill-chain',
        prompt: 'Why do defenders like to break the kill chain as early as possible?',
        answer: {
          type: 'choice',
          correct: 'cheaper',
          options: [
            {
              id: 'cheaper',
              text: 'Every later stage means more access for the attacker and more damage to undo',
            },
            {
              id: 'legal',
              text: 'Because early stages are illegal and later ones are not',
              feedback: 'Legality is not the point; damage and cost are.',
            },
            {
              id: 'logs',
              text: 'Because logs are only kept for the first stage',
              feedback: 'Logs cover every stage. The question is how much harm is done.',
            },
          ],
        },
        hints: [
          'Compare stopping a scan with cleaning up after data theft.',
          'Each stage builds on the one before it.',
          'Think about what the attacker holds at each stage.',
        ],
        explanation:
          'Each stage depends on the previous one. Closing an exposed service stops the attack before anything is installed or stolen; after exfiltration, all you can do is limit the damage.',
      },
    ],
  },
  {
    id: 'w9-timelines',
    worldId: 'w9',
    title: 'Building timelines',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w9-timelines-r1',
        conceptId: 'w9-timelines',
        prompt:
          'The firewall log is in UTC and the server log is in local time (UTC+2). The server shows a login at 11:15 and the firewall shows the connection at 09:14. What do you conclude?',
        answer: {
          type: 'choice',
          correct: 'same',
          options: [
            { id: 'same', text: 'They are the same event, a minute apart once times are aligned' },
            {
              id: 'two',
              text: 'Two separate events two hours apart',
              feedback: 'Convert both clocks to one time zone before comparing them.',
            },
            {
              id: 'clock',
              text: 'The firewall clock is broken',
              feedback: 'Different time zones are normal. Normalise them first.',
            },
          ],
        },
        hints: [
          'Are both logs using the same clock?',
          'Convert everything to UTC first.',
          'Subtract the offset from the local time.',
        ],
        explanation:
          'Always normalise timestamps to one zone (usually UTC) before building a timeline. 11:15 at UTC+2 is 09:15 UTC, one minute after the firewall saw the connection.',
      },
      {
        kind: 'question',
        id: 'w9-timelines-r2',
        conceptId: 'w9-timelines',
        prompt: 'Why should every timeline entry record where the evidence came from?',
        answer: {
          type: 'choice',
          correct: 'verify',
          options: [
            {
              id: 'verify',
              text: 'So others can check it, and weak evidence can be told apart from strong',
            },
            {
              id: 'length',
              text: 'To make the report longer',
              feedback: 'Length is not the goal; trust in each entry is.',
            },
            {
              id: 'law',
              text: 'Because only logs from servers are allowed',
              feedback: 'Any source can help, as long as you say what it is.',
            },
          ],
        },
        hints: [
          'Someone will challenge your conclusions.',
          'A capture and a rumour are not equally reliable.',
          'Think of a timeline as a list of claims with proof.',
        ],
        explanation:
          'A timeline is a set of claims. Naming the source of each one (capture, IDS alert, server log) lets reviewers verify it and shows which conclusions rest on solid evidence.',
      },
    ],
  },
  {
    id: 'w9-containment',
    worldId: 'w9',
    title: 'Containment',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w9-containment-r1',
        conceptId: 'w9-containment',
        prompt:
          'A workstation is compromised and is attacking others on the LAN. What is the best first move?',
        answer: {
          type: 'choice',
          correct: 'isolate',
          options: [
            { id: 'isolate', text: 'Isolate it from the network, keeping it powered on' },
            {
              id: 'wipe',
              text: 'Wipe and reinstall it immediately',
              feedback: 'That destroys the evidence you need to learn how it happened.',
            },
            {
              id: 'wait',
              text: 'Keep watching to learn more',
              feedback: 'While you watch, it keeps attacking. Contain first.',
            },
          ],
        },
        hints: [
          'Stop the spread first.',
          'You will still want to know how it happened.',
          'Which option stops the harm but keeps the evidence?',
        ],
        explanation:
          'Containment stops the damage spreading while preserving evidence. Cutting the machine off (switch port, VLAN, ACL) does both; wiping it comes later, during eradication.',
      },
      {
        kind: 'question',
        id: 'w9-containment-r2',
        conceptId: 'w9-containment',
        prompt:
          'You shut the attacker’s switch port, but victims of its ARP spoofing still cannot reach the gateway. Why?',
        answer: {
          type: 'choice',
          correct: 'cache',
          options: [
            { id: 'cache', text: 'Their ARP caches still hold the attacker’s MAC for the gateway' },
            {
              id: 'router',
              text: 'The router has blocked them too',
              feedback: 'The router did nothing. Look at the victims themselves.',
            },
            {
              id: 'switch',
              text: 'The switch shut every port',
              feedback: 'Only one port was shut. The others are fine.',
            },
          ],
        },
        hints: [
          'What did the attack change on the victims?',
          'Does that change undo itself when the attacker leaves?',
          'Containment stops new damage; recovery repairs what was already done.',
        ],
        explanation:
          'Containment stops new forged replies, but the poisoned entries stay until they age out. Recovery means clearing them so the victims learn the real gateway MAC again.',
      },
    ],
  },
  {
    id: 'w9-root-cause',
    worldId: 'w9',
    title: 'Root-cause reports',
    reviewQuestions: [
      {
        kind: 'question',
        id: 'w9-root-cause-r1',
        conceptId: 'w9-root-cause',
        prompt:
          'An attacker logged in through telnet that a port forward exposed to the internet. Which is the root cause?',
        answer: {
          type: 'choice',
          correct: 'exposure',
          options: [
            {
              id: 'exposure',
              text: 'The port forward that exposed a clear-text login service',
            },
            {
              id: 'attacker',
              text: 'The attacker',
              feedback: 'Attackers always exist. A report focuses on what you can change.',
            },
            {
              id: 'telnet-user',
              text: 'The user who chose a weak password',
              feedback: 'That helped, but the service should never have been reachable.',
            },
          ],
        },
        hints: [
          'Which of these can your organisation change?',
          'Ask “why was this possible?” until you reach a decision someone made.',
          'Would the attack work if the service were not reachable?',
        ],
        explanation:
          'A root cause is the condition that made the incident possible and that you control: here, the port forward. Blaming the attacker or one user does not prevent the next incident.',
      },
      {
        kind: 'question',
        id: 'w9-root-cause-r2',
        conceptId: 'w9-root-cause',
        prompt: 'What makes a good recommendation in a root-cause report?',
        answer: {
          type: 'choice',
          correct: 'specific',
          options: [
            {
              id: 'specific',
              text: 'A specific change with an owner, such as removing the forward and auditing all NAT rules',
            },
            {
              id: 'vague',
              text: '“Improve security”',
              feedback: 'Nobody can act on that. Name the change and who makes it.',
            },
            {
              id: 'blame',
              text: 'Naming the person who made the mistake',
              feedback: 'Blame makes people hide mistakes. Fix the process instead.',
            },
          ],
        },
        hints: [
          'Could someone start on it tomorrow?',
          'Who is responsible for doing it?',
          'Blameless reports fix systems, not people.',
        ],
        explanation:
          'Good recommendations are specific, owned and checkable: remove the forward, audit every NAT rule, alert on new exposed ports. Blameless wording keeps people reporting problems.',
      },
    ],
  },
];

export const W9_MISSIONS: readonly Mission[] = [
  {
    id: 'w9-m1-kill-chain',
    worldId: 'w9',
    title: 'Seven Steps to a Breach: The Kill Chain',
    summary: 'Map an intrusion to the stages every attack passes through.',
    minutes: 20,
    goals: [
      'You will be able to name the seven stages of the cyber kill chain, in order.',
      'You will be able to place a piece of evidence on the right stage.',
      'You will be able to explain why breaking the chain early matters most.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-kill-chain',
        conceptId: 'w9-kill-chain',
        title: 'The kill chain',
        cards: [
          {
            text: 'Why this matters: a burglary is not one moment. The burglar watches the house, finds an open window, climbs in, and only then takes something. If you notice them while they are still watching, nothing is lost yet. Network attacks also go in steps, and each step leaves traces you can learn to read.',
          },
          {
            text: 'Real intrusions are not one event but a **chain** of steps. The Lockheed Martin **[[cyber kill chain|kill chain]]** names seven stages. Add them one by one.',
            widget: {
              kind: 'table',
              title: 'The cyber kill chain',
              columns: ['#', 'Stage', 'Example'],
              rows: [
                {
                  cells: ['1', 'Reconnaissance', 'A port scan of the public address'],
                  text: 'Learn what is there.',
                },
                {
                  cells: ['2', 'Weaponisation', 'Pairing an exploit with a payload'],
                  text: 'Build the tool, usually out of the victim’s sight.',
                },
                {
                  cells: ['3', 'Delivery', 'Email attachment, malicious link, exposed service'],
                  text: 'Get the weapon to the target.',
                },
                {
                  cells: ['4', 'Exploitation', 'A software bug or a weak password is used'],
                  text: 'Make the target run the attacker’s code, or let them in.',
                },
                {
                  cells: ['5', 'Installation', 'A remote-access tool is installed'],
                  text: 'Stay in, even after a reboot.',
                },
                {
                  cells: ['6', 'Command and control (C2)', 'The implant calls home for orders'],
                  text: 'A remote-control channel back to the attacker.',
                },
                {
                  cells: ['7', 'Actions on objectives', 'Data theft, ransomware, sabotage'],
                  text: 'What they came for.',
                },
              ],
            },
          },
          {
            text: 'Every attack from World 8 fits somewhere on the chain.',
            check: {
              prompt: 'An outside host scans your public address. Which stage is that?',
              options: [
                {
                  id: 'recon',
                  text: 'Reconnaissance',
                },
                {
                  id: 'exploit',
                  text: 'Exploitation',
                  feedback:
                    'Nothing has been broken into yet: the scanner is only learning what is there.',
                },
                {
                  id: 'c2',
                  text: 'Command and control',
                  feedback:
                    'C2 needs a compromised machine calling home; a scan comes from outside, before any compromise.',
                },
              ],
              correct: 'recon',
              why: 'Scanning maps hosts and open ports: classic reconnaissance.',
            },
          },
          {
            text: 'Knowing the stage tells you what the attacker **already has** and what they will try **next**. And every stage you break stops all the ones after it: block delivery, and there is nothing left to exploit.',
          },
          {
            text: 'In this world you will reconstruct incidents, contain them and write the report. The kill chain is your map.',
          },
          {
            text: 'Watch the first stage happen. A `stranger` on the office network knocks on five ports of the server `srv9`. A sensor with a scan rule watches. Ask yourself: which stage is this, and what has the stranger **not** done yet?',
            widget: {
              kind: 'scenario',
              title: 'Stage 1 in the evidence',
              scenario: {
                seed: 901,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw9',
                  },
                  {
                    kind: 'host',
                    id: 'pc9',
                    ip: '10.90.9.10/24',
                    gateway: '10.90.9.1',
                  },
                  {
                    kind: 'host',
                    id: 'srv9',
                    ip: '10.90.9.80/24',
                    gateway: '10.90.9.1',
                    services: [
                      {
                        kind: 'http',
                        body: 'intranet',
                      },
                      {
                        kind: 'tcp',
                        port: 23,
                        name: 'telnet',
                        banner: 'Ubuntu 24.04 LTS login:',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'stranger',
                    ip: '10.90.9.66/24',
                  },
                  {
                    kind: 'host',
                    id: 'sensor',
                    ip: '10.90.9.99/24',
                    ids: {
                      watch: ['srv9', 'pc9'],
                      rules: [
                        'alert tcp any any -> 10.90.9.80 any (msg:"Port scan"; flags:S; detection_filter:track by_src, count 3, seconds 10; sid:1000301;)',
                      ],
                    },
                  },
                  {
                    kind: 'router',
                    id: 'r9',
                    name: 'R9',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.90.9.1/24',
                      },
                    },
                  },
                ],
                links: [
                  {
                    a: 'pc9:eth0',
                    b: 'sw9:Fa0/1',
                  },
                  {
                    a: 'srv9:eth0',
                    b: 'sw9:Fa0/2',
                  },
                  {
                    a: 'stranger:eth0',
                    b: 'sw9:Fa0/5',
                  },
                  {
                    a: 'sensor:eth0',
                    b: 'sw9:Fa0/3',
                  },
                  {
                    a: 'r9:Gi0/0',
                    b: 'sw9:Fa0/8',
                  },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'stranger',
                    target: '10.90.9.80',
                    ports: [21, 22, 23, 80, 443],
                    startMs: 300,
                    delayMs: 200,
                  },
                ],
              },
              beats: [
                {
                  device: 'sensor',
                  command: 'sleep 2',
                  caption:
                    'Time passes. The stranger sends a SYN to ports 21, 22, 23, 80 and 443. The server answers each one: open or closed.',
                },
                {
                  device: 'sensor',
                  command: 'ids alerts',
                  caption:
                    'The scan rule fired: many SYNs from one source in a few seconds. This is **reconnaissance**, stage 1. Nothing is broken yet, so this is the cheapest moment to react.',
                },
                {
                  device: 'srv9',
                  command: 'ss -t -l',
                  caption:
                    'What could the stranger find? The server listens on 80 (web) and 23 (telnet, an old remote login). Port 23 could be the door for **delivery** and **exploitation**, the next stages.',
                },
              ],
            },
            check: {
              prompt:
                'The stranger has scanned the server but not logged in. Which stage is the attacker at?',
              options: [
                {
                  id: 'recon',
                  text: 'Reconnaissance',
                },
                {
                  id: 'exploit',
                  text: 'Exploitation',
                  feedback: 'Nothing has been used against the server yet: no login, no bug.',
                },
                {
                  id: 'actions',
                  text: 'Actions on objectives',
                  feedback: 'That is the last stage, when the attacker takes what they came for.',
                },
              ],
              correct: 'recon',
              why: 'A scan only learns what is there. Closing port 23 now would break the chain before delivery.',
            },
          },
          {
            text: 'Recap: the **cyber kill chain** has seven stages: reconnaissance, weaponisation, delivery, exploitation, installation, command and control (C2), and actions on objectives. Each stage needs the one before it. Evidence tells you which stage the attacker has reached. The earlier you break the chain, the less they get.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-chain',
        conceptId: 'w9-kill-chain',
        title: 'Try it: put evidence on the chain',
        objective:
          'Collect three pieces of evidence from the office network and decide which kill-chain stage each one shows.',
        scenario: {
          seed: 902,
          devices: [
            {
              kind: 'switch',
              id: 'sw9',
            },
            {
              kind: 'host',
              id: 'pc9',
              ip: '10.90.9.10/24',
              gateway: '10.90.9.1',
            },
            {
              kind: 'host',
              id: 'srv9',
              ip: '10.90.9.80/24',
              gateway: '10.90.9.1',
              services: [
                {
                  kind: 'http',
                  body: 'intranet',
                },
                {
                  kind: 'tcp',
                  port: 23,
                  name: 'telnet',
                  banner: 'Ubuntu 24.04 LTS login:',
                },
              ],
            },
            {
              kind: 'host',
              id: 'stranger',
              ip: '10.90.9.66/24',
            },
            {
              kind: 'host',
              id: 'sensor',
              ip: '10.90.9.99/24',
              ids: {
                watch: ['srv9', 'pc9'],
                rules: [
                  'alert tcp any any -> 10.90.9.80 any (msg:"Port scan"; flags:S; detection_filter:track by_src, count 3, seconds 10; sid:1000301;)',
                ],
              },
            },
            {
              kind: 'router',
              id: 'r9',
              name: 'R9',
              interfaces: {
                'Gi0/0': {
                  ip: '10.90.9.1/24',
                },
              },
            },
          ],
          links: [
            {
              a: 'pc9:eth0',
              b: 'sw9:Fa0/1',
            },
            {
              a: 'srv9:eth0',
              b: 'sw9:Fa0/2',
            },
            {
              a: 'stranger:eth0',
              b: 'sw9:Fa0/5',
            },
            {
              a: 'sensor:eth0',
              b: 'sw9:Fa0/3',
            },
            {
              a: 'r9:Gi0/0',
              b: 'sw9:Fa0/8',
            },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'stranger',
              target: '10.90.9.80',
              ports: [21, 22, 23, 80, 443],
              startMs: 300,
              delayMs: 200,
            },
            {
              kind: 'arp-spoof',
              from: 'stranger',
              victim: 'pc9',
              impersonate: '10.90.9.1',
              startMs: 2500,
              intervalMs: 500,
              count: 3,
            },
          ],
        },
        consoles: ['sensor', 'srv9', 'pc9'],
        tasks: [
          {
            device: 'sensor',
            command: 'sleep 4',
            why: 'Let time pass so the evidence can appear.',
            explain: 'While you waited, things happened on the network. Now you investigate.',
          },
          {
            device: 'sensor',
            command: 'ids alerts',
            why: 'Evidence 1: what did the scan rule see?',
            explain:
              'An alert for many SYNs from 10.90.9.66 to the server. Stage: **reconnaissance**.',
          },
          {
            device: 'srv9',
            command: 'ss -t -l',
            why: 'Evidence 2: which doors on the server could the stranger use next?',
            explain:
              'Port 23 (telnet) is open. Not an attack yet, but it is a way in for **delivery** and **exploitation**. Closing it would break the chain early.',
            accept: ['ss -tl', 'ss -lt'],
          },
          {
            device: 'pc9',
            command: 'ip neigh',
            why: 'Evidence 3: is pc9 still talking to the real router?',
            explain:
              'The MAC for 10.90.9.1 is the stranger’s, not the router’s: forged ARP replies arrived. The attacker is now attacking other machines, which belongs to the late stages (**actions on objectives**).',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
        ],
      },
      {
        kind: 'timeline',
        id: 'timeline-stages',
        conceptId: 'w9-kill-chain',
        prompt: 'Put the seven kill-chain stages in the order an attacker goes through them.',
        events: [
          { id: 'recon', text: 'Reconnaissance: scan and research the target' },
          { id: 'weapon', text: 'Weaponisation: prepare a payload for a found weakness' },
          { id: 'delivery', text: 'Delivery: send the payload (email, web, exposed service)' },
          { id: 'exploit', text: 'Exploitation: the weakness is triggered' },
          { id: 'install', text: 'Installation: a foothold that survives a reboot' },
          { id: 'c2', text: 'Command and control: the implant calls home' },
          { id: 'actions', text: 'Actions on objectives: steal, encrypt or spread' },
        ],
        hints: [
          'Nothing can be attacked before it has been found.',
          'A payload has to reach the victim before it can run.',
          'The attacker can only give orders once something is installed and talking back.',
        ],
        explanation:
          'Find the target, build the weapon, deliver it, trigger it, persist, take remote control, then act. Breaking any link stops every stage after it.',
      },
      {
        kind: 'question',
        id: 'q-c2',
        conceptId: 'w9-kill-chain',
        prompt:
          'flows shows a workstation opening a small connection to the same internet address every 60 seconds, all night. Which stage does this suggest?',
        answer: {
          type: 'choice',
          correct: 'c2',
          options: [
            { id: 'c2', text: 'Command and control: an implant checking in for orders' },
            {
              id: 'recon',
              text: 'Reconnaissance',
              feedback: 'Recon touches many targets. This is one target, very regularly.',
            },
            {
              id: 'normal',
              text: 'Normal browsing',
              feedback: 'Nobody browses on a perfect 60-second timer all night.',
            },
          ],
        },
        hints: [
          'Who works at night, every 60 seconds exactly?',
          'Regular, small, outbound connections are called [[beaconing]].',
          'Which stage is about the attacker talking to their foothold?',
        ],
        explanation:
          'Regular, small, outbound connections at fixed intervals are beaconing: an installed implant asking its controller for orders. Flow baselines from World 6 are how you spot it.',
      },
      {
        kind: 'question',
        id: 'q-break',
        conceptId: 'w9-kill-chain',
        prompt:
          'Which single control would have broken the chain earliest for an attacker who got in through an exposed telnet port?',
        answer: {
          type: 'choice',
          correct: 'close',
          options: [
            { id: 'close', text: 'Not exposing telnet to the internet at all' },
            {
              id: 'av',
              text: 'Antivirus on the server',
              feedback: 'That might catch installation, which is later in the chain.',
            },
            {
              id: 'backup',
              text: 'Nightly backups',
              feedback: 'Backups help recovery, not prevention.',
            },
          ],
        },
        hints: [
          'Which stage needs the exposed port?',
          'The earlier the break, the less the attacker gets.',
          'Can you deliver anything to a port that is not reachable?',
        ],
        explanation:
          'Without the exposed port, delivery is impossible and the chain stops right after reconnaissance. Reducing what is exposed is the cheapest control there is.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Explain the kill chain in your own words and why defenders use it.',
        rubric: [
          {
            idea: 'Attacks move through ordered stages, from reconnaissance to actions on objectives',
            keywords: ['stage', 'reconnaissance', 'recon', 'delivery', 'exploitation', 'objective'],
          },
          {
            idea: 'Each stage depends on the previous one, so breaking any link stops the attack',
            keywords: ['break', 'stop', 'link', 'depend', 'earlier'],
          },
          {
            idea: 'Knowing the stage tells you what the attacker has and what comes next',
            keywords: ['next', 'already', 'predict', 'what comes', 'access'],
          },
        ],
        modelAnswer:
          'Attacks pass through ordered stages: reconnaissance, weaponisation, delivery, exploitation, installation, command and control, and actions on objectives. Each depends on the one before it, so defenders try to break the chain as early as possible. Mapping evidence to a stage also tells you what the attacker already has and what they will try next.',
      },
    ],
  },
  {
    id: 'w9-m2-timelines',
    worldId: 'w9',
    title: 'What Happened When? Building Timelines',
    summary: 'Turn scattered evidence into one ordered story.',
    minutes: 25,
    goals: [
      'You will be able to collect evidence from several sources: IDS alerts, flows and captures.',
      'You will be able to put events in one order, in one time zone.',
      'You will be able to measure dwell time.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-timeline',
        conceptId: 'w9-timelines',
        title: 'Building a timeline',
        cards: [
          {
            text: 'Why this matters: after a car accident, the police talk to every witness. Each one saw only a part. Put together in the right order, the parts tell the full story. After a network attack you do the same with machines: each one saw a part, and your job is to put them in order.',
          },
          {
            text: 'During an incident, evidence arrives from everywhere. Each source sees part of the story, and misses the rest.',
            widget: {
              kind: 'table',
              title: 'Evidence sources',
              columns: ['Source', 'Sees', 'Misses'],
              rows: [
                {
                  cells: [
                    'IDS alerts',
                    'Traffic that matches a rule',
                    'Anything no rule describes',
                  ],
                  text: 'Precise but narrow.',
                },
                {
                  cells: [
                    'Packet capture',
                    'Every frame on one link, in full',
                    'Other links; encrypted content',
                  ],
                  text: 'The most detail, in the fewest places.',
                },
                {
                  cells: ['Flow records', 'Who talked to whom, when and how much', 'What was said'],
                  text: 'Great for spotting unusual connections and volumes.',
                },
                {
                  cells: [
                    'Server logs',
                    'Logins, requests and errors on that server',
                    'The network around it',
                  ],
                  text: 'The server’s own view of what happened.',
                },
              ],
            },
          },
          {
            text: 'Sources often keep **different clocks**: one logs in **[[UTC|utc]]** (world time), another in local time. Convert everything to one time zone before sorting, or events land in the wrong order.',
            check: {
              prompt:
                'The IDS logs `01:05 UTC`. The web server logs in local time, two hours ahead of UTC: `03:04`. Which happened first?',
              options: [
                {
                  id: 'ids',
                  text: 'The IDS alert',
                  feedback: 'Convert first: 03:04 local time is 01:04 UTC.',
                },
                {
                  id: 'web',
                  text: 'The web server event',
                },
              ],
              correct: 'web',
              why: '03:04 local minus two hours is 01:04 UTC, one minute before the alert.',
            },
          },
          {
            text: 'A **[[timeline]]** puts every piece in one order, in one time zone, with its source. It shows how the attacker got in, what they did next, and when you could have noticed.',
            widget: {
              kind: 'table',
              title: 'An example timeline',
              columns: ['Time (UTC)', 'Source', 'Event'],
              rows: [
                {
                  cells: ['01:02', 'IDS', 'Port scan from 203.0.113.66'],
                  text: 'Reconnaissance: the first trace.',
                },
                {
                  cells: ['01:04', 'Server log', 'Successful login from 203.0.113.66'],
                  text: 'Initial access, two minutes after the scan.',
                },
                {
                  cells: ['01:09', 'Flows', 'Server sends 40 MB to 203.0.113.66'],
                  text: 'Data leaves the network: actions on objectives.',
                },
              ],
            },
          },
          {
            text: '**[[Dwell time|dwell time]]** is how long the attacker was inside before anyone noticed: from the first sign of compromise to detection. A good timeline measures it, and the report sets out to shrink it.',
          },
          {
            text: 'Watch two sources record the same night. A sensor watches the server and pc9. A stranger scans the server, then starts forging ARP replies to pc9. Watch the timestamps: the IDS and the capture each show their own part.',
            widget: {
              kind: 'scenario',
              title: 'Two witnesses',
              scenario: {
                seed: 911,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw9',
                  },
                  {
                    kind: 'host',
                    id: 'pc9',
                    ip: '10.90.9.10/24',
                    gateway: '10.90.9.1',
                  },
                  {
                    kind: 'host',
                    id: 'srv9',
                    ip: '10.90.9.80/24',
                    gateway: '10.90.9.1',
                    services: [
                      {
                        kind: 'http',
                        body: 'intranet',
                      },
                      {
                        kind: 'tcp',
                        port: 23,
                        name: 'telnet',
                        banner: 'Ubuntu 24.04 LTS login:',
                      },
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'stranger',
                    ip: '10.90.9.66/24',
                  },
                  {
                    kind: 'host',
                    id: 'sensor',
                    ip: '10.90.9.99/24',
                    ids: {
                      watch: ['srv9', 'pc9'],
                      rules: [
                        'alert tcp any any -> 10.90.9.80 any (msg:"Port scan"; flags:S; detection_filter:track by_src, count 3, seconds 10; sid:1000301;)',
                      ],
                    },
                  },
                  {
                    kind: 'router',
                    id: 'r9',
                    name: 'R9',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.90.9.1/24',
                      },
                    },
                  },
                ],
                links: [
                  {
                    a: 'pc9:eth0',
                    b: 'sw9:Fa0/1',
                  },
                  {
                    a: 'srv9:eth0',
                    b: 'sw9:Fa0/2',
                  },
                  {
                    a: 'stranger:eth0',
                    b: 'sw9:Fa0/5',
                  },
                  {
                    a: 'sensor:eth0',
                    b: 'sw9:Fa0/3',
                  },
                  {
                    a: 'r9:Gi0/0',
                    b: 'sw9:Fa0/8',
                  },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'stranger',
                    target: '10.90.9.80',
                    ports: [21, 22, 23, 80, 443],
                    startMs: 300,
                    delayMs: 200,
                  },
                  {
                    kind: 'arp-spoof',
                    from: 'stranger',
                    victim: 'pc9',
                    impersonate: '10.90.9.1',
                    startMs: 2500,
                    intervalMs: 500,
                    count: 3,
                  },
                ],
              },
              beats: [
                {
                  device: 'sensor',
                  command: 'sleep 4',
                  caption:
                    'Four seconds of network life: first the scan, then the forged ARP replies.',
                },
                {
                  device: 'sensor',
                  command: 'ids alerts',
                  caption:
                    'Source 1, the IDS: it saw the scan, with the time and the stranger’s address. It knows nothing about ARP: no rule describes it.',
                },
                {
                  device: 'sensor',
                  command: 'tcpdump -c 4 arp',
                  caption:
                    'Source 2, the capture: forged ARP replies, later than the scan. Together the two sources give an order: scan first, then the attack on pc9.',
                },
              ],
            },
          },
          {
            text: 'Recap: every source sees only part of an incident. IDS alerts are precise but narrow; captures are detailed; flows show who talked to whom. Convert every time to one zone (usually **UTC**), sort, and note the source of each line. The **timeline** shows how the attacker got in, and the **dwell time** shows how long nobody noticed.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-evidence',
        conceptId: 'w9-timelines',
        title: 'Try it: collect the evidence',
        objective:
          'Gather three sources from the sensor, note when each event happened, and decide the order.',
        scenario: {
          seed: 912,
          devices: [
            {
              kind: 'switch',
              id: 'sw9',
            },
            {
              kind: 'host',
              id: 'pc9',
              ip: '10.90.9.10/24',
              gateway: '10.90.9.1',
            },
            {
              kind: 'host',
              id: 'srv9',
              ip: '10.90.9.80/24',
              gateway: '10.90.9.1',
              services: [
                {
                  kind: 'http',
                  body: 'intranet',
                },
                {
                  kind: 'tcp',
                  port: 23,
                  name: 'telnet',
                  banner: 'Ubuntu 24.04 LTS login:',
                },
              ],
            },
            {
              kind: 'host',
              id: 'stranger',
              ip: '10.90.9.66/24',
            },
            {
              kind: 'host',
              id: 'sensor',
              ip: '10.90.9.99/24',
              ids: {
                watch: ['srv9', 'pc9'],
                rules: [
                  'alert tcp any any -> 10.90.9.80 any (msg:"Port scan"; flags:S; detection_filter:track by_src, count 3, seconds 10; sid:1000301;)',
                ],
              },
            },
            {
              kind: 'router',
              id: 'r9',
              name: 'R9',
              interfaces: {
                'Gi0/0': {
                  ip: '10.90.9.1/24',
                },
              },
            },
          ],
          links: [
            {
              a: 'pc9:eth0',
              b: 'sw9:Fa0/1',
            },
            {
              a: 'srv9:eth0',
              b: 'sw9:Fa0/2',
            },
            {
              a: 'stranger:eth0',
              b: 'sw9:Fa0/5',
            },
            {
              a: 'sensor:eth0',
              b: 'sw9:Fa0/3',
            },
            {
              a: 'r9:Gi0/0',
              b: 'sw9:Fa0/8',
            },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'stranger',
              target: '10.90.9.80',
              ports: [21, 22, 23, 80, 443],
              startMs: 300,
              delayMs: 200,
            },
            {
              kind: 'arp-spoof',
              from: 'stranger',
              victim: 'pc9',
              impersonate: '10.90.9.1',
              startMs: 2500,
              intervalMs: 500,
              count: 3,
            },
          ],
        },
        consoles: ['sensor', 'pc9'],
        tasks: [
          {
            device: 'sensor',
            command: 'sleep 4',
            why: 'The incident happens while you wait. You arrive afterwards, like a real investigator.',
            explain: 'Four seconds passed. Now collect what the sources recorded.',
          },
          {
            device: 'sensor',
            command: 'ids alerts',
            why: 'Source 1: the IDS. When did the scan happen, and from where?',
            explain:
              'Each alert line starts with its time, then the rule message and the addresses. Note the earliest time and the source 10.90.9.66.',
          },
          {
            device: 'sensor',
            command: 'flows',
            why: 'Source 2: flow records. Who talked to whom?',
            explain:
              'One line per conversation. Many short TCP flows from 10.90.9.66 to the server, one per port, fit the scan in the alert.',
          },
          {
            device: 'sensor',
            command: 'tcpdump -c 4 arp',
            why: 'Source 3: the capture. What happened after the scan?',
            explain:
              'ARP replies saying 10.90.9.1 is at the stranger’s MAC, timed after the scan. Timeline: scan, then forged replies to pc9.',
            accept: ['tcpdump arp', 'tcpdump -c 4 -e arp'],
          },
          {
            device: 'pc9',
            command: 'ip neigh',
            why: 'Check the victim: did the forged replies change anything?',
            explain:
              'pc9 now uses the stranger’s MAC for its gateway. This is the impact, and the last line of your timeline.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
        ],
      },
      {
        kind: 'worked-example',
        id: 'worked-evidence',
        conceptId: 'w9-timelines',
        title: 'Reading the evidence',
        problem:
          'Three sources from the night of the incident, all already converted to UTC. Office network 192.168.1.0/24, public address 203.0.113.1, attacker 198.51.100.7.',
        lines: [
          {
            kind: 'shown',
            text: '[IDS] 01:02:10 sid:1000001 "Port scan" 198.51.100.7 -> 203.0.113.1',
            why: 'Reconnaissance: many SYNs from one source in a few seconds.',
          },
          {
            kind: 'shown',
            text: '[flows] 01:05 198.51.100.7:51000 <-> 192.168.1.20:23 tcp 41 packets',
            why: 'The scan found something: a session reached an inside host on port 23.',
          },
          {
            kind: 'shown',
            text: '[srv] 01:05:40 telnetd: login admin from 198.51.100.7',
          },
          {
            kind: 'shown',
            text: '[tcpdump pc1] 01:20:03 ARP reply 192.168.1.1 is-at 52:54:00:aa:bb:20',
            why: 'That MAC belongs to srv, not the router.',
          },
          {
            kind: 'blank',
            prompt: 'Which TCP port did the attacker use to get in?',
            answer: { type: 'number', value: 23, placeholder: 'port' },
          },
          {
            kind: 'blank',
            prompt: 'Which inside address is the compromised host?',
            answer: {
              type: 'text',
              accept: ['192.168.1.20', '.20'],
              placeholder: 'IP address',
            },
          },
        ],
        hints: [
          'Follow the attacker’s address through the sources.',
          'The flow record shows both ends of the session that the scan led to.',
          'The forged ARP reply uses the MAC of the machine that was logged into.',
        ],
      },
      {
        kind: 'timeline',
        id: 'timeline-incident',
        conceptId: 'w9-timelines',
        prompt:
          'Put the incident’s events in order. Some come from the evidence above; the rest you can infer from how attacks work.',
        events: [
          {
            id: 'forward',
            text: 'An admin adds a port forward for remote login “just for the weekend”',
            time: 'Fri 17:40',
          },
          {
            id: 'scan',
            text: 'The IDS sees a port scan against the public address',
            time: '01:02',
          },
          { id: 'login', text: 'srv logs a successful telnet login as admin', time: '01:05' },
          {
            id: 'spoof',
            text: 'pc1 receives forged ARP replies for the gateway from srv',
            time: '01:20',
          },
          {
            id: 'helpdesk',
            text: 'Staff report the internet is down on pc1',
            time: '08:30',
          },
        ],
        hints: [
          'Something had to make the service reachable before anyone could find it.',
          'An attacker finds a door before walking through it.',
          'Lateral movement needs a foothold inside first; users notice last.',
        ],
        explanation:
          'The forward created the exposure, the scan found it, the login exploited it, the compromised server attacked the LAN, and only hours later did users notice. The gap between 01:02 and 08:30 is the time an alert on the IDS could have saved.',
      },
      {
        kind: 'question',
        id: 'q-dwell',
        conceptId: 'w9-timelines',
        prompt:
          'From the first IDS alert (01:02) to the helpdesk call (08:30), how many minutes passed without anyone responding?',
        answer: { type: 'number', value: 448, placeholder: 'minutes' },
        hints: [
          'Count whole hours first, then the leftover minutes.',
          'From 01:02 to 08:02 is seven hours.',
          'Seven hours is 420 minutes; add the minutes from 08:02 to 08:30.',
        ],
        explanation:
          '01:02 to 08:30 is 7 hours 28 minutes, 448 minutes. That window is the dwell time: shrinking it means someone has to read the alerts as they arrive.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'How do you build a reliable incident timeline?',
        rubric: [
          {
            idea: 'Collect evidence from several sources (IDS, captures, flows, logs)',
            keywords: ['ids', 'capture', 'tcpdump', 'flows', 'log', 'sources'],
          },
          {
            idea: 'Normalise all timestamps to one time zone before ordering',
            keywords: ['utc', 'time zone', 'timezone', 'normalise', 'normalize', 'clock'],
          },
          {
            idea: 'Record the source of each entry so it can be verified',
            keywords: ['source', 'verify', 'evidence', 'proof'],
          },
        ],
        modelAnswer:
          'Gather evidence from every source that saw part of the incident: IDS alerts, packet captures, flow records and device logs. Convert every timestamp to one zone, usually UTC, then order the events and note the source of each so others can verify it. The result shows the entry point, the attacker’s path, and how long they went unnoticed.',
      },
    ],
  },
  {
    id: 'w9-m3-containment',
    worldId: 'w9',
    title: 'Stop the Bleeding: Containment',
    summary: 'An attack is happening right now. Cut it off and repair the damage.',
    minutes: 25,
    goals: [
      'You will be able to choose a containment move that keeps the evidence.',
      'You will be able to disable an attacker’s switch port.',
      'You will be able to recover a victim and prove the fix works.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-containment',
        conceptId: 'w9-containment',
        title: 'Contain first, investigate second',
        cards: [
          {
            text: 'Why this matters: when a pipe bursts at home, you do not start by asking why. You close the water valve first, then you mop the floor, then you call the plumber to find the cause. In a network incident, closing the valve is called **containment**.',
          },
          {
            text: 'When an attack is still running, the first job is **[[containment]]**: stop it spreading without destroying the evidence.',
            widget: {
              kind: 'table',
              title: 'Containment moves',
              columns: ['Move', 'Stops', 'Keeps evidence?'],
              rows: [
                {
                  cells: ['Disable the switch port', 'Everything from that device', 'Yes'],
                  text: 'The device stays powered on, ready for analysis.',
                },
                {
                  cells: ['Block the address with an ACL', 'Traffic through the router', 'Yes'],
                  text: 'Precise, but the attacker can still reach its own LAN.',
                },
                {
                  cells: ['Stop a service', 'That one service', 'Mostly'],
                  text: 'Logs remain, but anything held only in memory may be lost.',
                },
                {
                  cells: ['Wipe the machine', 'Everything', 'No'],
                  text: 'Fast, but far too early: what you needed to understand the attack is gone.',
                },
              ],
            },
          },
          {
            text: 'Containment is not the end. What the attacker already **changed** stays broken until you **recover** it: poisoned ARP caches, rogue leases, altered configurations.',
            check: {
              prompt:
                'You unplug a rogue DHCP server. A PC took a rogue lease an hour ago. Is that PC fixed?',
              options: [
                {
                  id: 'yes',
                  text: 'Yes, the rogue is gone',
                  feedback:
                    'The PC keeps the lease it was given, rogue gateway included, until it renews.',
                },
                {
                  id: 'no',
                  text: 'No, it must get a new lease from the real server',
                },
              ],
              correct: 'no',
              why: 'Removing the attacker stops new damage. Old damage, like that lease, needs recovery.',
            },
          },
          {
            text: 'Remember: the simulated clock only moves while a command waits. Use `sleep <seconds>` or `ping` on a host to let an attack run while you watch.',
          },
          {
            text: 'Work in order: **watch**, **contain**, **recover**, **verify**. A ping that works proves the fix; a missing alert proves nothing.',
          },
          {
            text: 'Watch containment and recovery. The `intruder` on port Fa0/6 is poisoning the `desk` PC’s ARP cache. Watch the desk’s ARP table: the MAC next to 10.91.0.1 is the one to follow. Notice that shutting the port does **not** fix the desk on its own.',
            widget: {
              kind: 'scenario',
              title: 'Close the valve, then mop up',
              scenario: {
                seed: 931,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw91',
                    name: 'SW91',
                  },
                  {
                    kind: 'host',
                    id: 'desk',
                    ip: '10.91.0.10/24',
                    gateway: '10.91.0.1',
                  },
                  {
                    kind: 'router',
                    id: 'r91',
                    name: 'R91',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.91.0.1/24',
                      },
                    },
                  },
                  {
                    kind: 'host',
                    id: 'intruder',
                    ip: '10.91.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'desk:eth0',
                    b: 'sw91:Fa0/1',
                  },
                  {
                    a: 'r91:Gi0/0',
                    b: 'sw91:Fa0/8',
                  },
                  {
                    a: 'intruder:eth0',
                    b: 'sw91:Fa0/6',
                  },
                ],
                attacks: [
                  {
                    kind: 'arp-spoof',
                    from: 'intruder',
                    victim: 'desk',
                    impersonate: '10.91.0.1',
                    startMs: 500,
                    intervalMs: 500,
                    count: 6,
                  },
                ],
              },
              beats: [
                {
                  device: 'desk',
                  command: 'sleep 2',
                  caption:
                    'The intruder sends forged ARP replies. The desk now has the intruder’s MAC next to the router’s IP address.',
                },
                {
                  device: 'sw91',
                  command: 'configure terminal',
                  caption: 'On the switch, enter configuration mode.',
                },
                {
                  device: 'sw91',
                  command: 'interface Fa0/6',
                  caption: 'Select the intruder’s port.',
                },
                {
                  device: 'sw91',
                  command: 'shutdown',
                  caption:
                    '**Contain**: the port is off. No more forged replies can arrive, and the intruder’s machine stays untouched for the investigation.',
                },
                {
                  device: 'desk',
                  command: 'ip neigh flush all',
                  caption:
                    '**Recover**: the desk still had the poisoned entry. Flushing empties its ARP cache.',
                },
                {
                  device: 'desk',
                  command: 'ping -c 1 10.91.0.1',
                  caption:
                    '**Verify**: the desk asks again "who has 10.91.0.1?". Only the real router can answer now, so the ping works.',
                },
              ],
              watch: [
                {
                  device: 'desk',
                  table: 'arp',
                },
              ],
            },
          },
          {
            text: 'Recap: **contain** first (stop the harm, keep the evidence: disable the port, do not wipe the machine). Then **recover** what the attacker changed (a poisoned cache, a rogue lease). Then **verify** with a test that must work, like a ping. Work in order: watch, contain, recover, verify.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-contain',
        conceptId: 'w9-containment',
        title: 'Try it: contain and recover',
        objective:
          'The intruder is attacking the desk PC right now. Find its port, disable it, and get the desk working again.',
        scenario: {
          seed: 932,
          devices: [
            {
              kind: 'switch',
              id: 'sw91',
              name: 'SW91',
            },
            {
              kind: 'host',
              id: 'desk',
              ip: '10.91.0.10/24',
              gateway: '10.91.0.1',
            },
            {
              kind: 'router',
              id: 'r91',
              name: 'R91',
              interfaces: {
                'Gi0/0': {
                  ip: '10.91.0.1/24',
                },
              },
            },
            {
              kind: 'host',
              id: 'intruder',
              ip: '10.91.0.66/24',
            },
          ],
          links: [
            {
              a: 'desk:eth0',
              b: 'sw91:Fa0/1',
            },
            {
              a: 'r91:Gi0/0',
              b: 'sw91:Fa0/8',
            },
            {
              a: 'intruder:eth0',
              b: 'sw91:Fa0/6',
            },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'intruder',
              victim: 'desk',
              impersonate: '10.91.0.1',
              startMs: 500,
              intervalMs: 500,
              count: 6,
            },
          ],
        },
        consoles: ['desk', 'sw91'],
        tasks: [
          {
            device: 'desk',
            command: 'ping -c 2 10.91.0.1',
            why: 'Watch: can the desk reach its router while the attack runs?',
            explain:
              'Replies stop once the forged ARP replies arrive: the desk sends its frames to the intruder’s MAC.',
          },
          {
            device: 'desk',
            command: 'ip neigh',
            why: 'Which MAC does the desk use for 10.91.0.1? Write it down.',
            explain:
              'The MAC next to 10.91.0.1 belongs to the intruder. This is the clue you take to the switch.',
            accept: ['ip n', 'arp -n', 'ip neigh show'],
          },
          {
            device: 'sw91',
            command: 'show mac address-table',
            why: 'Find the port where that MAC lives.',
            explain: 'The intruder’s MAC is on Fa0/6. That is the port to close.',
            accept: ['sh mac address-table', 'show mac add', 'sh mac add'],
          },
          {
            device: 'sw91',
            command: 'configure terminal',
            why: 'Enter configuration mode to change the port.',
            explain: 'The prompt shows `SW91(config)#`.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'sw91',
            command: 'interface Fa0/6',
            why: 'Select the intruder’s port.',
            explain: 'The prompt shows `SW91(config-if)#`.',
            accept: ['int fa0/6', 'int Fa0/6', 'interface fa0/6'],
          },
          {
            device: 'sw91',
            command: 'shutdown',
            why: 'Contain: switch the port off. The intruder’s machine stays on, for the investigation.',
            explain:
              'The port is administratively down. No more forged replies can reach the desk.',
            accept: ['shut'],
          },
          {
            device: 'desk',
            command: 'ip neigh flush all',
            why: 'Recover: empty the desk’s poisoned ARP cache. Then `ping -c 1 10.91.0.1` would prove the fix.',
            explain:
              'The cache is empty. On the next packet to its router, the desk asks again, and only the real router can answer now.',
          },
        ],
      },
      {
        kind: 'question',
        id: 'q-evidence',
        conceptId: 'w9-containment',
        prompt:
          'Why disable the attacker’s switch port instead of unplugging and wiping the machine?',
        answer: {
          type: 'choice',
          correct: 'evidence',
          options: [
            {
              id: 'evidence',
              text: 'The machine’s memory and disk are evidence of how it happened',
            },
            {
              id: 'faster',
              text: 'Wiping takes longer than the port change',
              feedback: 'Speed is not the main reason. Think about the investigation.',
            },
            {
              id: 'same',
              text: 'There is no difference',
              feedback: 'One keeps the evidence, the other destroys it.',
            },
          ],
        },
        hints: [
          'What will the investigators want to look at?',
          'Some evidence lives only in memory.',
          'Which option stops the harm and keeps everything else?',
        ],
        explanation:
          'Disabling the port stops the attack instantly and leaves the machine intact for forensics. Wiping belongs to eradication, after the evidence is collected.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt: 'Describe how you contained the attack in the Try it and recovered the victim.',
        rubric: [
          {
            idea: 'Found the attacker’s port from the forged MAC and disabled it',
            keywords: ['port', 'mac address table', 'fa0/5', 'disable', 'shut'],
          },
          {
            idea: 'Containment does not undo damage: the poisoned cache had to be cleared',
            keywords: ['cache', 'flush', 'poisoned', 'clear', 'recover'],
          },
          {
            idea: 'Containment keeps the evidence for the investigation',
            keywords: ['evidence', 'forensic', 'investigat', 'preserve'],
          },
        ],
        modelAnswer:
          'The desk PC’s gateway entry pointed to a MAC that the router does not own. The switch MAC table showed that MAC on Fa0/6, so I disabled that port, which stops the attack but keeps the intruder’s machine intact for forensics. The desk PC still held the poisoned entry, so I cleared its neighbour cache with `ip neigh flush all` and pinged the gateway, which made it learn the real router MAC again. The working ping proved the recovery.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-contain',
        conceptId: 'w9-containment',
        title: 'Cut off the intruder, restore the victim',
        objective:
          'The intruder’s machine must be cut off from the network, and pc1 must reach its gateway again using the router’s real hardware address.',
        scenario: {
          seed: 91,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '192.168.9.10/24', gateway: '192.168.9.1' },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: { 'Gi0/0': { ip: '192.168.9.1/24' } },
            },
            { kind: 'host', id: 'mallory', ip: '192.168.9.66/24' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'mallory:eth0', b: 'sw1:Fa0/5' },
          ],
          attacks: [
            {
              kind: 'arp-spoof',
              from: 'mallory',
              victim: 'pc1',
              impersonate: '192.168.9.1',
              startMs: 500,
              intervalMs: 1_000,
              count: 100,
            },
          ],
        },
        consoles: ['pc1', 'sw1', 'r1'],
        checks: [
          {
            type: 'no-reach',
            from: 'mallory',
            to: '192.168.9.1',
            description: 'The intruder’s machine is cut off from the network',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '192.168.9.1',
            description: 'pc1 can reach its gateway',
          },
          {
            type: 'arp-genuine',
            host: 'pc1',
            ip: '192.168.9.1',
            description: 'pc1 maps its gateway to the router’s real MAC address',
          },
        ],
        hints: [
          'Let the attack run for a few seconds, then compare pc1’s neighbour table with the MAC the router reports for its own interface. Which switch port does the forged MAC live on?',
          'The switch MAC address table maps the forged MAC to a port. Disabling that port in interface configuration contains the intruder without touching anyone else.',
          'After the port is down, pc1 still remembers the forged entry. Clear pc1’s neighbour cache and send traffic to the gateway so it learns the real address again.',
        ],
        solution: [
          { device: 'pc1', command: 'sleep 3' },
          { device: 'sw1', command: 'configure terminal' },
          { device: 'sw1', command: 'interface Fa0/5' },
          { device: 'sw1', command: 'shutdown' },
          { device: 'pc1', command: 'ip neigh flush all' },
          { device: 'pc1', command: 'ping -c 1 192.168.9.1' },
        ],
        difficulty: 'medium',
        tags: ['incident-response', 'arp', 'switching'],
        minutes: 15,
        story:
          'Right now, an intruder on the office network is pretending to be the router, and pc1 has lost its internet. Stop the attack and get pc1 working again. Do not destroy the evidence.',
        start:
          'First, watch the attack for a moment: on pc1 run `sleep 3`, then `ip neigh` to see which MAC it uses for its gateway. Then on R1, `show arp` shows the real router MAC.',
        writeup:
          'Containment first, recovery second. The switch MAC table locates the intruder’s port (Fa0/5); shutting it stops the forged ARP replies. pc1’s cache still holds the poisoned entry, so `ip neigh flush all` and a fresh `ping` to 192.168.9.1 relearn the router’s real MAC. Lesson: in incident response, isolate the source before cleaning the victims, or they get re-infected.',
      },
    ],
  },
  {
    id: 'w9-m4-root-cause',
    worldId: 'w9',
    title: 'Why Did It Happen? Root-Cause Reports',
    summary: 'Write the report that stops the next incident.',
    minutes: 20,
    goals: [
      'You will be able to name the six phases of incident response.',
      'You will be able to tell a root cause from a symptom.',
      'You will be able to write specific, owned actions for a report.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-root-cause',
        conceptId: 'w9-root-cause',
        title: 'From incident to lessons',
        cards: [
          {
            text: 'Why this matters: if a plate falls off a shelf every week, buying new plates does not help. You fix the shelf. After an incident, the most useful question is not "who?" but "what let this happen?". The answer is the **root cause**, and fixing it stops the next incident.',
          },
          {
            text: 'Incident response follows a cycle of six phases. Add them in order.',
            widget: {
              kind: 'table',
              title: 'The incident response cycle',
              columns: ['Phase', 'Goal'],
              rows: [
                {
                  cells: ['Preparation', 'Tools, contacts and plans ready before anything happens'],
                  text: 'The work you do on quiet days.',
                },
                {
                  cells: ['Identification', 'Notice the incident and confirm it is real'],
                  text: 'Alerts, reports and evidence turn into “yes, this is an incident”.',
                },
                {
                  cells: ['Containment', 'Stop it spreading'],
                  text: 'Isolate, block, disable: buy time without destroying evidence.',
                },
                {
                  cells: ['Eradication', 'Remove the attacker and what they left behind'],
                  text: 'Accounts, tools, rogue devices, changed settings.',
                },
                {
                  cells: ['Recovery', 'Return to normal, watching closely'],
                  text: 'Restore service and confirm the attacker does not come back.',
                },
                {
                  cells: ['Lessons learned', 'Report and improve'],
                  text: 'The root-cause report closes the loop back to preparation.',
                },
              ],
            },
          },
          {
            text: 'The **[[root cause]]** is the condition **you control** that made the incident possible: not the attacker, and not the symptom.',
            check: {
              prompt:
                'A server was breached through a remote-login service someone published for the weekend, with a default password. What is the root cause?',
              options: [
                {
                  id: 'attacker',
                  text: 'The attacker',
                  feedback:
                    'Attackers are always out there; the report must name what you can change.',
                },
                {
                  id: 'process',
                  text: 'A service exposed with no change review and a default password',
                },
                {
                  id: 'alert',
                  text: 'The IDS alert',
                  feedback: 'The alert is how you noticed, not why it happened.',
                },
              ],
              correct: 'process',
              why: 'The exposure and the weak password were under your control. Fix those and this attack fails.',
            },
          },
          {
            text: 'A good report states the root cause, the **[[impact]]** (what was affected and for how long) and **specific, owned actions**.',
            widget: {
              kind: 'table',
              title: 'Weak and strong actions',
              columns: ['Weak action', 'Strong action'],
              rows: [
                {
                  cells: [
                    'Be more careful',
                    'Disable unused switch ports by Friday (owner: network team)',
                  ],
                  text: 'Specific, owned and checkable.',
                },
                {
                  cells: [
                    'Improve security',
                    'Enable port security on all access ports, verified at the next audit',
                  ],
                  text: 'Names the control and how you will know it is done.',
                },
              ],
            },
          },
          {
            text: 'Reports are **[[blameless]]**: they fix processes, not people. If someone made a mistake, ask why the system let one mistake become an incident.',
          },
          {
            text: 'Watch a full response, phase by phase. A visitor in the meeting room runs a rogue DHCP server on port Fa0/7, and the `staff` PC gets a bad lease. Watch identification, containment, recovery, and the question the report must answer.',
            widget: {
              kind: 'scenario',
              title: 'From incident to lesson',
              scenario: {
                seed: 941,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw94',
                    name: 'SW94',
                  },
                  {
                    kind: 'host',
                    id: 'staff',
                  },
                  {
                    kind: 'router',
                    id: 'r94',
                    name: 'R94',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.94.0.1/24',
                      },
                    },
                    config: [
                      'ip dhcp excluded-address 10.94.0.1 10.94.0.99',
                      'ip dhcp pool STAFF',
                      'network 10.94.0.0 255.255.255.0',
                      'default-router 10.94.0.1',
                      'exit',
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'visitor',
                    ip: '10.94.0.66/24',
                  },
                ],
                links: [
                  {
                    a: 'staff:eth0',
                    b: 'sw94:Fa0/2',
                  },
                  {
                    a: 'r94:Gi0/0',
                    b: 'sw94:Fa0/8',
                    latencyMs: 5,
                  },
                  {
                    a: 'visitor:eth0',
                    b: 'sw94:Fa0/7',
                  },
                ],
                attacks: [
                  {
                    kind: 'rogue-dhcp',
                    from: 'visitor',
                    network: '10.94.0.64/27',
                    gateway: '10.94.0.66',
                    dns: '10.94.0.66',
                  },
                ],
              },
              beats: [
                {
                  device: 'staff',
                  command: 'dhclient',
                  caption:
                    'The staff PC asks for an address. The rogue answers first, so it gets a lease in 10.94.0.64/27.',
                },
                {
                  device: 'staff',
                  command: 'ip route',
                  caption:
                    '**Identification**: the gateway is 10.94.0.66, not the real router 10.94.0.1. This is an incident.',
                },
                {
                  device: 'sw94',
                  command: 'configure terminal',
                  caption: 'On the switch, enter configuration mode.',
                },
                {
                  device: 'sw94',
                  command: 'interface Fa0/7',
                  caption: 'Select the meeting-room port.',
                },
                {
                  device: 'sw94',
                  command: 'shutdown',
                  caption: '**Containment**: the rogue server is cut off.',
                },
                {
                  device: 'staff',
                  command: 'dhclient -r',
                  caption: '**Recovery**, part 1: give the bad lease back.',
                },
                {
                  device: 'staff',
                  command: 'dhclient',
                  caption:
                    '**Recovery**, part 2: a new lease, this time from the real router. Service is back. The report still has to ask: why could any port act as a DHCP server?',
                },
              ],
            },
          },
          {
            text: 'Recap: incident response has six phases: preparation, identification, containment, eradication, recovery, lessons learned. The report names the **root cause** (a condition you control, not the attacker), the **impact** (who, what, how long) and specific actions with an owner and a date. It is **blameless**: it fixes the system, not a person.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-root-cause',
        conceptId: 'w9-root-cause',
        title: 'Try it: find the condition behind the symptom',
        objective:
          'Confirm the incident, then collect the evidence that shows why it was possible.',
        scenario: {
          seed: 942,
          devices: [
            {
              kind: 'switch',
              id: 'sw94',
              name: 'SW94',
            },
            {
              kind: 'host',
              id: 'staff',
            },
            {
              kind: 'router',
              id: 'r94',
              name: 'R94',
              interfaces: {
                'Gi0/0': {
                  ip: '10.94.0.1/24',
                },
              },
              config: [
                'ip dhcp excluded-address 10.94.0.1 10.94.0.99',
                'ip dhcp pool STAFF',
                'network 10.94.0.0 255.255.255.0',
                'default-router 10.94.0.1',
                'exit',
              ],
            },
            {
              kind: 'host',
              id: 'visitor',
              ip: '10.94.0.66/24',
            },
          ],
          links: [
            {
              a: 'staff:eth0',
              b: 'sw94:Fa0/2',
            },
            {
              a: 'r94:Gi0/0',
              b: 'sw94:Fa0/8',
              latencyMs: 5,
            },
            {
              a: 'visitor:eth0',
              b: 'sw94:Fa0/7',
            },
          ],
          attacks: [
            {
              kind: 'rogue-dhcp',
              from: 'visitor',
              network: '10.94.0.64/27',
              gateway: '10.94.0.66',
              dns: '10.94.0.66',
            },
          ],
        },
        consoles: ['staff', 'sw94'],
        tasks: [
          {
            device: 'staff',
            command: 'dhclient',
            why: 'Reproduce the symptom: ask for an address.',
            explain:
              'The lease is in 10.94.0.64/27, not the office network 10.94.0.0/24. Something is wrong.',
          },
          {
            device: 'staff',
            command: 'ip route',
            why: 'Which gateway did the lease give?',
            explain:
              '`default via 10.94.0.66`. That is the **symptom**: staff traffic goes to the wrong machine.',
            accept: ['ip r', 'ip route show'],
          },
          {
            device: 'sw94',
            command: 'show mac address-table',
            why: 'Where is the extra DHCP server plugged in?',
            explain:
              'A MAC on Fa0/7, the meeting-room port. That is **where** it happened, but not yet **why**.',
            accept: ['sh mac address-table', 'show mac add', 'sh mac add'],
          },
          {
            device: 'sw94',
            command: 'show port-security',
            why: 'Look for the condition you control: does any port limit what can be plugged in?',
            explain:
              'No port is listed: there is no port security at all, so any device on any port can do anything. That is the **root cause**, and the action is to protect every access port.',
            accept: ['sh port-security', 'show port-sec'],
          },
        ],
      },
      {
        kind: 'timeline',
        id: 'timeline-ir',
        conceptId: 'w9-root-cause',
        prompt: 'Put the phases of incident response in order.',
        events: [
          { id: 'prep', text: 'Preparation: tools, logging and a response plan' },
          { id: 'ident', text: 'Identification: notice and confirm the incident' },
          { id: 'contain', text: 'Containment: stop it spreading' },
          { id: 'eradicate', text: 'Eradication: remove the attacker and their foothold' },
          { id: 'recover', text: 'Recovery: restore normal, verified operation' },
          { id: 'lessons', text: 'Lessons learned: root cause and improvements' },
        ],
        hints: [
          'Some work happens before any incident occurs.',
          'You cannot stop what you have not noticed.',
          'Clean up before you restore, and reflect at the very end.',
        ],
        explanation:
          'Prepare, identify, contain, eradicate, recover, learn. The lessons phase feeds back into preparation, which is why the report matters.',
      },
      {
        kind: 'question',
        id: 'q-impact',
        conceptId: 'w9-root-cause',
        prompt: 'Which sentence describes impact, as a root-cause report should?',
        answer: {
          type: 'choice',
          correct: 'impact',
          options: [
            {
              id: 'impact',
              text: '“Twelve staff lost internet access for 40 minutes; no data left the network.”',
            },
            {
              id: 'cause',
              text: '“Port security was not enabled on meeting-room ports.”',
              feedback: 'That is the root cause, not the impact.',
            },
            {
              id: 'action',
              text: '“Enable port security on all access ports by Friday.”',
              feedback: 'That is an action item.',
            },
          ],
        },
        hints: [
          'Impact is about consequences, not causes.',
          'Who was affected, for how long, and what was lost?',
          'Look for numbers about people and time.',
        ],
        explanation:
          'Impact states who and what was affected, for how long, and whether data was exposed. It lets readers weigh the incident against the cost of the fixes.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write a short root-cause report for the World 8 rogue DHCP incident: root cause, impact, and prevention.',
        rubric: [
          {
            idea: 'Root cause: access ports had no port security or DHCP snooping, so a rogue server could answer',
            keywords: ['port security', 'snooping', 'access port', 'rogue', 'unprotected'],
          },
          {
            idea: 'Impact: clients got a wrong gateway and DNS, so their traffic was redirected or lost',
            keywords: ['gateway', 'dns', 'redirect', 'lost', 'clients', 'impact'],
          },
          {
            idea: 'Prevention: specific, owned actions such as enabling port security and snooping everywhere',
            keywords: ['enable', 'all ports', 'every port', 'audit', 'owner', 'by'],
          },
          {
            idea: 'Blameless: focuses on the configuration, not on a person',
            keywords: ['blameless', 'process', 'configuration', 'not blame'],
          },
        ],
        modelAnswer:
          'Root cause: the access switch had no port security or DHCP snooping, so any device on any port could act as a DHCP server. Impact: clients that renewed their lease received the attacker’s gateway and DNS server, so their traffic was redirected or lost until leases were renewed from the real server. Prevention: the network team enables port security and DHCP snooping on every access port this week and audits switch configs quarterly. This is a configuration gap, not one person’s fault.',
      },
    ],
  },
  {
    id: 'w9-m5-boss-long-night',
    worldId: 'w9',
    title: 'Boss: The Long Night',
    summary: 'An exposed service, a scan, a break-in and an attack on the LAN. Stop it all.',
    minutes: 40,
    goals: [
      'You will be able to rebuild an incident from scan to lateral movement.',
      'You will be able to close an exposed service, isolate a host and recover a victim, in that order.',
      'You will be able to write a root-cause report with specific actions.',
    ],
    steps: [
      {
        kind: 'explain',
        id: 'explain-long-night',
        conceptId: 'w9-containment',
        title: 'The long night',
        cards: [
          {
            text: 'Why this matters: a door left open "just for the weekend" is still an open door. Real incidents often start with one small shortcut and grow during a night when nobody is watching. This mission puts everything from Worlds 7 to 9 together.',
          },
          {
            text: 'Friday night. Someone published a remote-login service on the office’s public address with a **[[port forward]]** “just for the weekend”. By the early hours, an internet host has scanned the address, found the service and logged into the server `srv` behind it.',
            widget: {
              kind: 'packet-walk',
              nodes: ['ext', 'r1', 'srv', 'pc1'],
              hops: [
                {
                  at: 0,
                  label: 'Scan',
                  text: 'ext (203.0.113.66) scans the office’s public address.',
                },
                {
                  at: 1,
                  label: 'Published service',
                  text: 'R1 passes the remote-login port straight through to srv.',
                },
                {
                  at: 2,
                  label: 'Login',
                  text: 'The intruder logs into srv.',
                },
                {
                  at: 3,
                  label: 'Next target',
                  text: 'From srv, the intruder tells pc1 that the gateway lives at srv’s MAC.',
                },
              ],
            },
          },
          {
            text: 'This incident runs along the whole chain, and each stage needs its own response.',
            widget: {
              kind: 'table',
              title: 'Stages and responses',
              columns: ['Stage', 'What happened', 'Response'],
              rows: [
                {
                  cells: ['Reconnaissance', 'Scan of the public address', 'Read the evidence'],
                  text: 'The scan tells you when it started and from where.',
                },
                {
                  cells: [
                    'Delivery and exploitation',
                    'Login through the published service',
                    'Close the published service',
                  ],
                  text: 'Shut the door the intruder came in by.',
                },
                {
                  cells: [
                    'Actions on objectives',
                    'pc1’s ARP cache poisoned from srv',
                    'Isolate srv, then restore pc1',
                  ],
                  text: 'Containment first, then recovery.',
                },
              ],
            },
          },
          {
            text: 'Closing one door is not the same as ending the incident.',
            check: {
              prompt: 'You close the published service. Is pc1 fixed?',
              options: [
                {
                  id: 'yes',
                  text: 'Yes, the intruder is locked out',
                  feedback:
                    'Closing the door stops new logins, but the intruder is already on srv and pc1’s cache still holds the forged entry.',
                },
                {
                  id: 'no',
                  text: 'No: srv still attacks from inside, and pc1’s cache is still poisoned',
                },
              ],
              correct: 'no',
              why: 'Contain every stage, then recover what was changed.',
            },
          },
          {
            text: 'In the boss lab, use `sleep <seconds>` on a host to let time pass and watch the attack unfold. Then rebuild the story, contain every stage, restore the victim and write the report.',
          },
          {
            text: 'Watch the exposure. R95 forwards port 23 on its public address `198.51.100.1` to the inside server `files` (`10.95.0.20`). This is a **port forward**, also called static NAT. An `outsider` scans the public address. Watch which port answers, and who really answers it.',
            widget: {
              kind: 'scenario',
              title: 'An open door on the public address',
              scenario: {
                seed: 951,
                devices: [
                  {
                    kind: 'switch',
                    id: 'sw95',
                  },
                  {
                    kind: 'host',
                    id: 'files',
                    ip: '10.95.0.20/24',
                    gateway: '10.95.0.1',
                    services: [
                      {
                        kind: 'tcp',
                        port: 23,
                        name: 'telnet',
                        banner: 'Ubuntu 24.04 LTS login:',
                      },
                    ],
                  },
                  {
                    kind: 'router',
                    id: 'r95',
                    name: 'R95',
                    interfaces: {
                      'Gi0/0': {
                        ip: '10.95.0.1/24',
                      },
                      'Gi0/1': {
                        ip: '198.51.100.1/24',
                      },
                    },
                    config: [
                      'interface Gi0/0',
                      'ip nat inside',
                      'interface Gi0/1',
                      'ip nat outside',
                      'exit',
                      'ip nat inside source static tcp 10.95.0.20 23 198.51.100.1 23',
                    ],
                  },
                  {
                    kind: 'host',
                    id: 'outsider',
                    ip: '198.51.100.66/24',
                    gateway: '198.51.100.1',
                  },
                ],
                links: [
                  {
                    a: 'files:eth0',
                    b: 'sw95:Fa0/3',
                  },
                  {
                    a: 'r95:Gi0/0',
                    b: 'sw95:Fa0/8',
                  },
                  {
                    a: 'r95:Gi0/1',
                    b: 'outsider:eth0',
                  },
                ],
                attacks: [
                  {
                    kind: 'port-scan',
                    from: 'outsider',
                    target: '198.51.100.1',
                    ports: [21, 22, 23, 80],
                    startMs: 300,
                    delayMs: 200,
                  },
                ],
              },
              beats: [
                {
                  device: 'outsider',
                  command: 'sleep 2',
                  caption:
                    'The outsider knocks on ports 21, 22, 23 and 80 of the public address. Only port 23 answers "open", because R95 passes it to `files`.',
                },
                {
                  device: 'outsider',
                  command: 'nc -w 1 198.51.100.1 23',
                  caption:
                    'The outsider connects to port 23 and gets a **login prompt from the inside server**. The door is open to the whole internet.',
                },
                {
                  device: 'r95',
                  command: 'show ip nat translations',
                  caption:
                    'R95’s NAT table shows the static mapping: public 198.51.100.1 port 23 to inside 10.95.0.20 port 23. This line is the door.',
                },
              ],
            },
          },
          {
            text: 'Recap: close the incident in order. **Entry point** first (remove the port forward, so nobody else comes in). Then the **attacker** (isolate the compromised host by disabling its switch port). Then the **victims** (flush poisoned caches, renew leases), and **verify** each step. Finally, the report: what happened, root cause, impact, and owned actions.',
          },
        ],
      },
      {
        kind: 'guided',
        id: 'guided-close-door',
        conceptId: 'w9-root-cause',
        title: 'Try it: close the door',
        objective:
          'Find the port forward on R95, remove it, and prove the service is no longer reachable from outside.',
        scenario: {
          seed: 952,
          devices: [
            {
              kind: 'switch',
              id: 'sw95',
            },
            {
              kind: 'host',
              id: 'files',
              ip: '10.95.0.20/24',
              gateway: '10.95.0.1',
              services: [
                {
                  kind: 'tcp',
                  port: 23,
                  name: 'telnet',
                  banner: 'Ubuntu 24.04 LTS login:',
                },
              ],
            },
            {
              kind: 'router',
              id: 'r95',
              name: 'R95',
              interfaces: {
                'Gi0/0': {
                  ip: '10.95.0.1/24',
                },
                'Gi0/1': {
                  ip: '198.51.100.1/24',
                },
              },
              config: [
                'interface Gi0/0',
                'ip nat inside',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source static tcp 10.95.0.20 23 198.51.100.1 23',
              ],
            },
            {
              kind: 'host',
              id: 'outsider',
              ip: '198.51.100.66/24',
              gateway: '198.51.100.1',
            },
          ],
          links: [
            {
              a: 'files:eth0',
              b: 'sw95:Fa0/3',
            },
            {
              a: 'r95:Gi0/0',
              b: 'sw95:Fa0/8',
            },
            {
              a: 'r95:Gi0/1',
              b: 'outsider:eth0',
            },
          ],
        },
        consoles: ['outsider', 'r95'],
        tasks: [
          {
            device: 'outsider',
            command: 'nc -z -w 1 198.51.100.1 23',
            why: 'First see the problem: can the internet reach port 23 on the public address?',
            explain: 'The port is open: the router forwards it to the inside server.',
          },
          {
            device: 'r95',
            command: 'show ip nat translations',
            why: 'Find the rule that opens the door.',
            explain:
              'A static line: public 198.51.100.1:23 to inside 10.95.0.20:23. Copy it exactly; you need it to remove the rule.',
            accept: ['sh ip nat translations', 'show ip nat trans', 'sh ip nat trans'],
          },
          {
            device: 'r95',
            command: 'configure terminal',
            why: 'Enter configuration mode.',
            explain: 'The prompt shows `R95(config)#`.',
            accept: ['conf t', 'config t', 'configure t'],
          },
          {
            device: 'r95',
            command: 'no ip nat inside source static tcp 10.95.0.20 23 198.51.100.1 23',
            why: 'Remove the port forward. In IOS, `no` in front of a command deletes that command.',
            explain:
              'No message means it worked. The public address no longer leads to the inside server.',
          },
          {
            device: 'outsider',
            command: 'nc -z -w 1 198.51.100.1 23',
            why: 'Verify from outside.',
            explain:
              'The connection fails now. The entry point is closed. In a real incident you would continue: isolate the server, then recover its victims.',
          },
        ],
      },
      {
        kind: 'timeline',
        id: 'timeline-night',
        conceptId: 'w9-timelines',
        prompt: 'Order the events of the long night.',
        events: [
          {
            id: 'forward',
            text: 'A port forward exposes srv’s remote login on the public address',
            time: 'Fri 18:10',
          },
          {
            id: 'scan',
            text: 'An internet host scans the public address',
            time: 'Sat 00:40',
          },
          {
            id: 'login',
            text: 'The intruder logs into srv through the forwarded port',
            time: 'Sat 00:52',
          },
          {
            id: 'arp',
            text: 'srv starts sending forged gateway replies to pc1',
            time: 'Sat 01:15',
          },
          {
            id: 'contain',
            text: 'On-call engineer isolates srv and removes the forward',
            time: 'Sat 01:30',
          },
        ],
        hints: [
          'Exposure comes before discovery.',
          'The intruder needed a foothold before attacking other machines.',
          'Your own actions belong on the timeline too, at the point you took them.',
        ],
        explanation:
          'Exposure, reconnaissance, exploitation, lateral movement, then containment. Recording your own response actions shows how long the attacker had at each stage.',
      },
      {
        kind: 'question',
        id: 'q-telnet',
        conceptId: 'w9-root-cause',
        prompt:
          'After containment, why is removing the port forward not enough on its own to prevent a repeat?',
        answer: {
          type: 'choice',
          correct: 'process',
          options: [
            {
              id: 'process',
              text: 'Nothing stops the next “temporary” forward; the change process and monitoring must change',
            },
            {
              id: 'enough',
              text: 'It is enough: the hole is closed',
              feedback: 'This hole is closed. What stops someone opening the next one?',
            },
            {
              id: 'router',
              text: 'The router must be replaced',
              feedback: 'The router worked as configured. The configuration was the problem.',
            },
          ],
        },
        hints: [
          'How did the forward get there in the first place?',
          'Would anyone notice if it happened again?',
          'Root causes are often processes, not single settings.',
        ],
        explanation:
          'The setting was a symptom; the root cause is that anyone could expose a service without review, and nobody was alerted. Fixes: change approval for NAT rules, a regular audit of exposed ports, and someone watching the IDS overnight.',
      },
      {
        kind: 'debrief',
        id: 'debrief',
        prompt:
          'Write the root-cause report for the long night: what happened, the root cause, the impact, and how to prevent it.',
        rubric: [
          {
            idea: 'Sequence: exposed service, scan, login, then ARP spoofing from the compromised server',
            keywords: ['scan', 'telnet', 'login', 'arp', 'spoof', 'lateral'],
          },
          {
            idea: 'Root cause: a port forward exposed a clear-text login service without review',
            keywords: ['port forward', 'forward', 'nat', 'exposed', 'static'],
          },
          {
            idea: 'Impact: srv compromised and pc1 lost access to its gateway',
            keywords: ['compromised', 'pc1', 'gateway', 'lost', 'impact'],
          },
          {
            idea: 'Containment and recovery: removed the forward, isolated srv, cleared pc1’s cache',
            keywords: ['isolat', 'removed', 'shut', 'disable', 'flush', 'clear'],
          },
          {
            idea: 'Prevention: change review for NAT rules, no telnet, monitored IDS alerts',
            keywords: ['review', 'approval', 'audit', 'monitor', 'alert', 'ssh'],
          },
        ],
        modelAnswer:
          'On Friday a static NAT rule exposed srv’s telnet service on the public address. Overnight an internet host scanned the address, found port 23 and logged into srv, then used srv to send forged ARP replies so pc1 lost its gateway. I removed the forward, disabled srv’s switch port to isolate it while keeping the evidence, and cleared pc1’s neighbour cache so it learned the real router MAC. Root cause: services could be exposed without review, and nobody watched the IDS alerts. Actions: NAT changes need approval, telnet is replaced by SSH with keys, exposed ports are audited weekly and IDS alerts page the on-call engineer.',
      },
    ],
    challenges: [
      {
        kind: 'lab',
        id: 'lab-boss',
        conceptId: 'w9-containment',
        title: 'Contain the long night',
        objective:
          'The service must no longer be reachable from the internet through the office’s public address, the compromised server must be cut off from the office LAN, and pc1 must reach its gateway again using the router’s real hardware address.',
        scenario: {
          seed: 93,
          devices: [
            { kind: 'switch', id: 'sw1' },
            { kind: 'host', id: 'pc1', ip: '192.168.1.10/24', gateway: '192.168.1.1' },
            {
              kind: 'host',
              id: 'srv',
              ip: '192.168.1.20/24',
              gateway: '192.168.1.1',
              services: [
                { kind: 'http', body: 'office intranet' },
                { kind: 'tcp', port: 23, name: 'telnet', banner: 'Ubuntu 24.04 LTS login:' },
              ],
            },
            {
              kind: 'router',
              id: 'r1',
              name: 'R1',
              interfaces: {
                'Gi0/0': { ip: '192.168.1.1/24' },
                'Gi0/1': { ip: '203.0.113.1/24' },
              },
              config: [
                'interface Gi0/0',
                'ip nat inside',
                'interface Gi0/1',
                'ip nat outside',
                'exit',
                'ip nat inside source static tcp 192.168.1.20 23 203.0.113.1 23',
              ],
            },
            { kind: 'host', id: 'ext', ip: '203.0.113.66/24', gateway: '203.0.113.1' },
          ],
          links: [
            { a: 'pc1:eth0', b: 'sw1:Fa0/1' },
            { a: 'srv:eth0', b: 'sw1:Fa0/4' },
            { a: 'r1:Gi0/0', b: 'sw1:Fa0/8' },
            { a: 'r1:Gi0/1', b: 'ext:eth0' },
          ],
          attacks: [
            {
              kind: 'port-scan',
              from: 'ext',
              target: '203.0.113.1',
              ports: [21, 22, 23, 80, 443, 3389],
              startMs: 500,
            },
            {
              kind: 'arp-spoof',
              from: 'srv',
              victim: 'pc1',
              impersonate: '192.168.1.1',
              startMs: 2_000,
              intervalMs: 1_000,
              count: 100,
            },
          ],
        },
        consoles: ['pc1', 'srv', 'sw1', 'r1'],
        checks: [
          {
            type: 'tcp-port',
            from: 'ext',
            to: '203.0.113.1',
            port: 23,
            expect: 'closed',
            description: 'The remote-login service cannot be reached from the internet',
          },
          {
            type: 'no-reach',
            from: 'pc1',
            to: '192.168.1.20',
            description: 'The compromised server is cut off from the office LAN',
          },
          {
            type: 'reach',
            from: 'pc1',
            to: '192.168.1.1',
            description: 'pc1 can reach its gateway',
          },
          {
            type: 'arp-genuine',
            host: 'pc1',
            ip: '192.168.1.1',
            description: 'pc1 maps its gateway to the router’s real MAC address',
          },
        ],
        hints: [
          'Gather evidence first: the router’s NAT table shows what the internet can reach, and pc1’s neighbour table shows which machine claims to be the gateway. Match that MAC to a switch port.',
          'Two separate problems: the entry point lives in the router’s NAT configuration, and the attacker inside sits behind one switch port. Each needs its own fix.',
          'Remove the static translation for port 23 on R1, disable srv’s switch port, then clear pc1’s neighbour cache and send traffic to the gateway.',
        ],
        solution: [
          { device: 'pc1', command: 'sleep 4' },
          { device: 'r1', command: 'configure terminal' },
          {
            device: 'r1',
            command: 'no ip nat inside source static tcp 192.168.1.20 23 203.0.113.1 23',
          },
          { device: 'sw1', command: 'configure terminal' },
          { device: 'sw1', command: 'interface Fa0/4' },
          { device: 'sw1', command: 'shutdown' },
          { device: 'pc1', command: 'ip neigh flush all' },
          { device: 'pc1', command: 'ping -c 1 192.168.1.1' },
        ],
        difficulty: 'hard',
        tags: ['incident-response', 'nat', 'arp', 'attack'],
        minutes: 30,
        story:
          'Friday night, someone made a login service on an office server reachable from the internet. An internet host found it, took over the server `srv`, and srv now attacks pc1. Close the door, cut off srv, and get pc1 working again.',
        start:
          'First, look at the router and the victim. On R1, `show ip nat translations` lists what the public address forwards inside. On pc1, `ip neigh` shows which MAC it uses for its gateway.',
        writeup:
          'Three actions, in order. Remove the exposure: the static NAT port-forward to srv’s Telnet port (`no ip nat inside source static tcp 192.168.1.20 23 203.0.113.1 23`). Isolate the compromised host by shutting its switch port (Fa0/4). Recover pc1 by flushing its poisoned ARP cache and pinging the gateway. The root cause was the port-forward to a legacy remote-login service; the prevention is exposing nothing that isn’t meant to be public, and reviewing NAT rules regularly. Lesson: contain in order — entry point, attacker, victims — then write it up.',
      },
    ],
  },
];
