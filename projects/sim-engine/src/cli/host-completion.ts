import { CompletionEntry } from './complete';

function entry(usage: string, summary: string, pattern?: readonly string[]): CompletionEntry {
  return { pattern: pattern ?? usage.split(' '), usage, summary };
}

/** Every host command with its syntax, for Tab completion and suggestions. */
export const HOST_ENTRIES: readonly CompletionEntry[] = [
  entry('help', 'list the commands'),
  entry('hostname', "show this host's name"),
  entry('ip addr', 'show interface addresses'),
  entry('ip addr add <ip>/<prefix> dev eth0', 'assign an address'),
  entry('ip addr del <ip>/<prefix> dev eth0', 'remove an address'),
  entry('ip route', 'show the routing table'),
  entry('ip route add default via <ip>', 'set the default gateway'),
  entry('ip route del default', 'remove the default gateway'),
  entry('ip neigh', 'show the ARP cache'),
  entry('ip neigh flush all', 'clear the ARP cache'),
  entry('ip neigh add <ip> lladdr <mac> dev eth0', 'add a permanent ARP entry'),
  entry('ip neigh del <ip> dev eth0', 'remove a permanent ARP entry'),
  entry('arp -n', 'show the ARP cache (classic format)'),
  entry('ping <ip>', 'send 4 ICMP echo requests'),
  entry('ping -c <count> <ip>', 'send <count> echo requests (1-10)'),
  entry('nc <host> <port>', 'open a TCP connection'),
  entry('nc -z <host> <port>', 'only test whether the port is open'),
  entry('nc -z -w <seconds> <host> <port>', 'test the port, waiting at most <seconds>'),
  entry('curl http://<host>[:port]/<path>', 'fetch a web page', ['curl', '<url>']),
  entry('curl -i http://<host>[:port]/<path>', 'fetch a page and show its headers', [
    'curl',
    '-i',
    '<url>',
  ]),
  entry('dhclient', 'get an address by DHCP'),
  entry('dhclient -r', 'release the DHCP address'),
  entry('nslookup <name>', 'ask the DNS server for an address'),
  entry('traceroute <host>', 'list the routers on the path'),
  entry('ss', 'list sockets'),
  entry('ss -t', 'TCP sockets only'),
  entry('ss -u', 'UDP sockets only'),
  entry('ss -l', 'listening sockets only'),
  entry('ss -a', 'all sockets'),
  entry('systemctl status <service>', 'is a server program running?'),
  entry('systemctl start <service>', 'start a server program'),
  entry('systemctl stop <service>', 'stop a server program'),
  entry('systemctl restart <service>', 'restart a server program'),
  entry('sleep <seconds>', 'let simulated time pass (1-60 s)'),
  entry('resolvectl status', 'show the DNS server in use'),
  entry('resolvectl dns eth0 <ip>', 'set the DNS server'),
  entry('tcpdump', 'show recent frames'),
  entry('tcpdump -e', 'show recent frames with MAC addresses'),
  entry('tcpdump -c <count>', 'show the last <count> frames'),
  entry('tcpdump <filter>', 'filter frames, e.g. tcp port 22 or host 10.0.0.5', [
    'tcpdump',
    '<...>',
  ]),
  entry('flows', 'top talkers and conversations'),
  entry('flows <filter>', 'flows matching a filter, e.g. port 80', ['flows', '<...>']),
];

/** Commands that exist only on hosts running the IDS sensor. */
export const IDS_ENTRIES: readonly CompletionEntry[] = [
  entry('ids rules', 'list the detection rules'),
  entry('ids alerts', 'show recent alerts'),
  entry('ids alerts -c <count>', 'show the last <count> alerts'),
  entry('ids add <rule>', 'add a rule, e.g. alert tcp any any -> 10.0.0.5 22 (...)', [
    'ids',
    'add',
    '<...>',
  ]),
  entry('ids del <sid>', 'delete a rule by its sid'),
  entry('ids clear', 'clear the alerts'),
];
