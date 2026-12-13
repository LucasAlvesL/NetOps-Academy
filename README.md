# NetOps Academy

A game-like web app that teaches networking from zero to incident response. Students fix broken
networks in a built-in simulator, learn how attacks grow out of bad networking, and practise
detecting, analysing and mitigating them. Everything is simulated, and nothing touches a real network.

## Highlights

- **10 worlds, 47 missions, 32 hands-on labs:** from bits on a wire to multi-stage incident response.
- **In-browser network simulator** (`projects/sim-engine`), run in a Web Worker.
  - It models hosts, switches and routers: Ethernet, ARP, switching loops, IPv4 routing, ICMP, UDP, TCP, DHCP, DNS, HTTP, ACLs, NAT/PAT, port security and a Snort-style IDS.
  - Labs can script attacks: ARP spoofing, port scans, DHCP starvation, rogue DHCP and DNS spoofing.
- **Real-feeling consoles:**
  - Hosts use a Linux dialect: `ip`, `ping`, `curl`, `nc`, `dhclient`, `nslookup`, `traceroute`, `ss`, `tcpdump`, `flows`, `systemctl` and more. Type `help` on any host to see them all.
  - Switches and routers use Cisco IOS, with configuration modes and abbreviations.
- **Packet inspector and topology view.** Captured frames decode layer by layer, with the raw bytes shown in hex.
- **Learning design:**
  - predict-first steps and worked examples
  - hints that cost XP, with the answer locked until the student has really tried
  - spaced review (SM-2)
  - mastery checks
  - drag-to-order incident timelines
  - explain-it-back debriefs
- **Local-only and private.** Progress stays in the browser (IndexedDB) and can be exported and imported as a backup file. There is no backend and no account.

### Worlds

| #   | World                  | Topics                                                    |
| --- | ---------------------- | --------------------------------------------------------- |
| 0   | Bootcamp               | Signals, bits, binary and hex                             |
| 1   | The Link Layer         | Ethernet, MAC addresses, switching, loops                 |
| 2   | Addressing             | IPv4, subnets, gateways                                   |
| 3   | Routing                | Routing tables, static and default routes, OSPF/BGP ideas |
| 4   | Transport              | TCP handshake, ports and sockets, UDP                     |
| 5   | Core Services          | DHCP, DNS, NAT/PAT, HTTP, TLS                             |
| 6   | Traffic Analysis       | Captures, dissection, flows and baselines, anomalies      |
| 7   | Defensive Architecture | ACLs, DMZ, IDS rules, port security, VPN/zero-trust ideas |
| 8   | Attack Anatomy         | Recon, ARP spoofing, rogue DHCP, DNS poisoning            |
| 9   | Incident Response      | Kill chain, timelines, containment, root-cause reports    |

## Getting started

Requires a recent Node.js (developed on Node 26) and npm.

```bash
npm install
npm start          # dev server at http://localhost:4200
```

## Scripts

| Command                    | What it does                                                        |
| -------------------------- | ------------------------------------------------------------------- |
| `npm start`                | Development server with live reload                                 |
| `npm run build`            | Production build into `dist/netops-academy/browser`                 |
| `npm test`                 | App tests (Vitest via the Angular builder), including content tests |
| `npm run test:engine`      | Simulator tests                                                     |
| `npm run typecheck:engine` | Type-check the simulator                                            |
| `npm run lint`             | Lint the app (including template accessibility rules)               |
| `npm run lint:engine`      | Lint the simulator                                                  |
| `npm run format`           | Format everything with Prettier (`format:check` to verify)          |
| `npm run verify`           | All lint, type-check, test and build steps; run before shipping     |

The build is a static site, so any static host can serve `dist/netops-academy/browser`.
Configure it to fall back to `index.html` for client-side routes.

## Project layout

```
projects/sim-engine/src/   Network simulator (no Angular dependency)
  addressing/  devices/  cli/  grading/  analysis/  attacks/  defense/  inspect/
src/app/
  content/     Worlds and missions (w0 … w9) and the catalog
  learning/    Mission model, scoring, spaced review, lab checks, timelines
  lab/         Web Worker protocol, lab runtime, topology layout
  features/    Pages: onboarding, world map, mission player, review, mastery, profile
  core/        Progress storage (Dexie/IndexedDB), backup import/export, routing
  shared/      Shared UI pieces
```

The UI must not import the simulator's index (`@netops/sim-engine`) for runtime values: that
pulls the whole engine onto the main thread. Use type-only imports, or deep imports such as
`@netops/sim-engine/rng`.

## Writing content

Missions live in `src/app/content/w<N>/w<N>-missions.ts`. Each world exports its concepts and
missions, which `catalog.ts` registers. A mission is a list of steps:

| Step             | Purpose                                                                     |
| ---------------- | --------------------------------------------------------------------------- |
| `briefing`       | Sets the scene                                                              |
| `explain`        | Lesson cards; a card can hold a widget such as an animated `scenario`       |
| `guided`         | "Try it": a live practice network where each command is shown and explained |
| `predict`        | Commit to a guess before learning (never penalised)                         |
| `worked-example` | A solved problem with blanks to fill                                        |
| `question`       | Practice with three hints; the reveal unlocks after real attempts           |
| `timeline`       | Drag events into order; list `events` in the correct order                  |
| `lab`            | A broken network to fix; graded by checking the network's state             |
| `debrief`        | Explain it back in your own words, scored against a rubric                  |

A lab defines a `scenario`, which contains:

- `devices` and `links`
- host `services`, `dns` and `ids`
- router and switch `config`, given as IOS lines (add `exit` after `interface` lines before global commands)
- scripted `attacks`

It also defines `checks`: reach and no-reach, TCP port, HTTP, DNS, DHCP lease, ACL applied, NAT, ARP genuine, IDS alert, port security, and more. Finally it gives a known-good `solution`.

A mission also lists `goals` ("You will be able to …"). A `scenario` widget runs a small network in the
real simulator and animates the frames each beat's command causes; keep it to 2–5 devices.

Lesson text links beginner terms to the glossary with `[[term]]` or `[[shown text|term]]`. Each world
defines its new terms in `w<N>/w<N>-glossary.ts`, and `content/glossary.ts` combines them. A term is
defined once and can be linked from any world.

The content tests in `src/app/content/catalog.spec.ts` and `glossary.spec.ts` enforce the rules:

- every lab starts broken
- every lab's `solution` fixes it
- no hint or check description gives the answer away
- timelines are well-formed
- every `[[term]]` link has exactly one glossary entry

Simulated time only passes while a command waits on the network (for example `ping` or `curl`) or
during `sleep <seconds>`. Scripted attacks unfold under the student's control, so every lab stays
solvable and repeatable.

## Tech

Angular 22 (standalone components, signals, zoneless), TypeScript, Dexie, zod (`zod/mini`),
Vitest and Prettier.
