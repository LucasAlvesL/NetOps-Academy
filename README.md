<div align="center">

# `>_` NetOps Academy

**Learn networking for free, from your first bit to running an incident response.**

Fix broken networks in a simulator that runs in your browser. Watch attacks grow out of everyday
networking mistakes. Then detect them, analyse them and shut them down.

![Angular 22](https://img.shields.io/badge/Angular-22-dd0031?logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?logo=typescript&logoColor=white)
![Free](https://img.shields.io/badge/price-free-1a7f37)
![No account](https://img.shields.io/badge/account-not%20needed-1a7f37)
![No tracking](https://img.shields.io/badge/data-stays%20in%20your%20browser-1a7f37)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

<img src="docs/screenshots/lab-console.png" alt="A lab: the ticket and objectives on the left; the network topology and a live Linux console on the right" width="900">

</div>

---

> [!NOTE]
> **NetOps Academy is an open project with one goal: to make learning networking easy, and free for
> everyone.** The code and the lessons are open, so anyone can use them, improve them or adapt them
> for a class. If you have ever struggled to understand subnets or ARP, your fresh eyes are exactly
> what this project needs; see [For contributors](#for-contributors).

## Why NetOps Academy?

Most networking courses either stay in theory or need real hardware, paid labs or a virtual machine
setup before you type your first command. NetOps Academy needs none of that:

- 🆓 **Free.** No paywall, no account, no sign-up.
- 🧪 **Hands-on from day one.** Every topic ends with a broken network for you to fix, in a
  simulator that runs in a browser tab.
- 🛡️ **Safe.** Everything is simulated. You can spoof ARP, scan ports or run a rogue DHCP server, and
  nothing touches a real network.
- 🔒 **Private.** Your progress stays in your own browser. There is no server, no analytics and no
  tracking. Export a backup file whenever you like.
- 🧠 **Built to make it stick.** You predict before you learn, hints cost XP, the full answer stays
  locked until you have really tried, spaced review brings back what you forget, and mastery checks
  guard each new world.

## What you will learn

Ten worlds, **47 missions** and **32 hands-on labs**. Each world ends with a boss scenario, and you
need 80% mastery to unlock the next one.

| #   | World                  | You will learn                                            |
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

You do not need to know anything to start: World 0 begins with what a bit is.

## A quick tour

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/world-map.png" alt="The campaign map: rank, XP bar, current objective and the list of worlds">
      <p align="center"><b>Campaign map.</b> Your rank, your XP and the next world to tackle.</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/world-detail.png" alt="The Traffic Analysis world: what you will master, the boss scenario and the mission path">
      <p align="center"><b>Worlds.</b> A path of missions that ends in a boss scenario.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/mission.png" alt="A lesson card with an interactive Ethernet frame whose fields can be opened one by one">
      <p align="center"><b>Missions.</b> Short lessons with interactive widgets, questions and worked examples.</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/labs-catalog.png" alt="The labs catalog with progress by difficulty, search, filters and topic tags">
      <p align="center"><b>Labs catalog.</b> 32 labs to filter by topic, difficulty and world.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/onboarding.png" alt="The enlistment page with the rules of engagement">
      <p align="center"><b>Onboarding.</b> Pick a callsign and start. No email, no password.</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/profile.png" alt="The profile page with progress, backup export and import">
      <p align="center"><b>Profile.</b> Your stats, and a backup of your progress as a file.</p>
    </td>
  </tr>
</table>

## Features

### A real network simulator, in your browser

The simulator (`projects/sim-engine`) runs in a Web Worker, so even a broadcast storm will not freeze
the page.

- **Devices:** hosts, switches and routers.
- **Protocols:** Ethernet, ARP, switching loops, IPv4 routing, ICMP, UDP, TCP, DHCP, DNS and HTTP.
- **Security:** ACLs, NAT/PAT, port security and a Snort-style IDS.
- **Scripted attacks:** ARP spoofing, port scans, DHCP starvation, rogue DHCP and DNS spoofing.
- **Fair time:** simulated time only moves while a command waits on the network (`ping`, `curl`, …)
  or during `sleep <seconds>`, so every attack unfolds at your pace and every lab can be replayed.

### Consoles that feel real

- **Hosts** speak a Linux dialect: `ip`, `ping`, `curl`, `nc`, `dhclient`, `nslookup`, `traceroute`,
  `ss`, `tcpdump`, `flows`, `systemctl` and more. Type `help` on any host to see them all.
- **Switches and routers** speak Cisco IOS, with configuration modes and abbreviations.
- Tab completion and command history work the way you would expect.

### See every packet

- A **packet inspector** decodes captured frames layer by layer, next to the raw bytes in hex, with
  display filters.
- A **topology view** animates the links that carry traffic.

### Learning design

- Predict-first steps and worked examples.
- Three hint tiers that cost XP; the answer unlocks only after real attempts.
- Spaced review (SM-2) of the concepts you missed.
- Mastery checks that gate each world.
- Drag-to-order incident timelines.
- Explain-it-back debriefs scored against a rubric.
- Beginner terms link to a glossary that pops up in place.

## Getting started

You need a recent [Node.js](https://nodejs.org/) (developed on Node 26) and npm.

```bash
git clone https://github.com/LucasAlvesL/NetOps-Academy.git
cd NetOps-Academy
npm install
npm start
```

Then open <http://localhost:4200>.

### Deploy your own copy

```bash
npm run build
```

The output in `dist/netops-academy/browser` is a static site. Any static host can serve it (GitHub
Pages, Netlify, Cloudflare Pages, nginx, …). Configure the host to fall back to `index.html` so that
client-side routes work.

## For contributors

Contributions are welcome, whether a new lab, a better explanation, a bug fix or a typo. Open an
issue to discuss larger changes first, and run `npm run verify` before you send a pull request.

### Scripts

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

### Project layout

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

> [!IMPORTANT]
> The UI must not import the simulator's index (`@netops/sim-engine`) for runtime values: that pulls
> the whole engine onto the main thread. Use type-only imports, or deep imports such as
> `@netops/sim-engine/rng`.

### Writing content

Missions live in `src/app/content/w<N>/w<N>-missions.ts`. Each world exports its concepts and
missions, which `catalog.ts` registers. A mission lists its `goals` ("You will be able to …") and a
sequence of steps:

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

<details>
<summary><b>Anatomy of a lab</b></summary>

A lab defines a `scenario`, which contains:

- `devices` and `links`
- host `services`, `dns` and `ids`
- router and switch `config`, given as IOS lines (add `exit` after `interface` lines before global
  commands)
- scripted `attacks`

It also defines `checks`: reach and no-reach, TCP port, HTTP, DNS, DHCP lease, ACL applied, NAT, ARP
genuine, IDS alert, port security, and more. Finally, it gives a known-good `solution`.

A `scenario` widget in an `explain` card runs a small network in the real simulator and animates the
frames that each beat's command causes; keep it to 2–5 devices.

</details>

<details>
<summary><b>Glossary links</b></summary>

Lesson text links beginner terms to the glossary with `[[term]]` or `[[shown text|term]]`. Each
world defines its new terms in `w<N>/w<N>-glossary.ts`, and `content/glossary.ts` combines them. A
term is defined once and can be linked from any world.

</details>

The content tests in `src/app/content/catalog.spec.ts` and `glossary.spec.ts` enforce the rules:

- every lab starts broken
- every lab's `solution` fixes it
- no hint or check description gives the answer away
- timelines are well-formed
- every `[[term]]` link has exactly one glossary entry

## Built with

[Angular 22](https://angular.dev/) (standalone components, signals, zoneless) ·
[TypeScript](https://www.typescriptlang.org/) · [Dexie](https://dexie.org/) (IndexedDB) ·
[Zod](https://zod.dev/) (`zod/mini`) · [Vitest](https://vitest.dev/) ·
[Prettier](https://prettier.io/)

## License

NetOps Academy is open source under the [MIT License](LICENSE). You are free to use, copy, modify and
share it, including in classrooms, bootcamps and your own projects; just keep the copyright notice.

---

<div align="center">

If NetOps Academy helps you learn, ⭐ star the repository and share it with someone starting out in
networking.

</div>
