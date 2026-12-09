/* Tracks: transport, services. */

NC.add({
  id: 'ports', track: 'transport', title: 'Ports & Sockets', short: 'Ports & sockets', layer: 'Layer 4 · Transport', level: 'Beginner',
  aka: ['port', 'socket', 'ephemeral port', '5-tuple', 'well-known ports', 'listening', 'netstat', 'ss'],
  summary: 'IP gets a packet to the right machine. A 16-bit port number gets it to the right program on that machine.',
  prereqs: ['ip-address', 'encapsulation'], related: ['tcp', 'udp', 'nat', 'firewall'],
  what: `<p>A <b>port</b> is a 16-bit number (0–65535) in the [[tcp|TCP]] or [[udp|UDP]] header that identifies an application endpoint. Servers <b>listen</b> on known ports. Clients use a temporary <b>ephemeral</b> source port.</p>
<table><tr><th>Range</th><th>Name</th><th>Examples</th></tr>
<tr><td>0–1023</td><td>Well-known (system)</td><td>22 SSH, 53 DNS, 80 HTTP, 443 HTTPS</td></tr>
<tr><td>1024–49151</td><td>Registered</td><td>3306 MySQL, 5432 PostgreSQL, 6443 Kubernetes API</td></tr>
<tr><td>49152–65535</td><td>Dynamic / ephemeral (IANA)</td><td>Client source ports. Linux uses 32768–60999 by default.</td></tr></table>`,
  how: `<p>A <b>socket</b> is IP + port + protocol. A <b>connection</b> is uniquely identified by its <b>5-tuple</b>: protocol, source IP, source port, destination IP, destination port. That is why one server port (443) can serve thousands of clients at once: each connection differs in at least one field. The OS uses the destination port to hand incoming data to the right process. Replies swap source and destination.</p>`,
  analogy: 'IP is the building’s street address. The port is the apartment number. The receptionist (the OS) uses it to send your parcel to the right door.',
  basic: { title: 'What is listening on my machine?', html: `<pre><code>$ sudo ss -tlnp
State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      511          0.0.0.0:443        0.0.0.0:*     users:(("nginx",pid=812,fd=6))
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=640,fd=3))
LISTEN 0      4096       127.0.0.1:5432       0.0.0.0:*     users:(("postgres",pid=901,fd=5))

# Who's using port 8080?
$ sudo lsof -i :8080
# Windows
&gt; netstat -ano | findstr :8080</code></pre>
<p><code>0.0.0.0</code> means reachable on every interface. <code>127.0.0.1</code> means local only, which is good for a database.</p>` },
  intermediate: { title: 'Port publishing and ephemeral exhaustion', html: `<pre><code># Docker: host port 8080 -&gt; container port 80 (implemented with DNAT rules)
$ docker run -d -p 8080:80 nginx
$ curl -I http://localhost:8080

# How many client ports can this host use?
$ sysctl net.ipv4.ip_local_port_range
net.ipv4.ip_local_port_range = 32768	60999      # ~28k per destination IP:port</code></pre>
<p>A service that opens a new connection per request to <b>one</b> backend IP:port can run out of source ports. Sockets in TIME_WAIT keep their ports for a while. Symptoms are “cannot assign requested address” or random connect timeouts. Fix it with connection pooling and keep-alive first, and widen the range second.</p>` },
  pitfalls: [
    'Binding a database to 0.0.0.0 and exposing it publicly. Bind to localhost or private IPs and firewall it.',
    'Confusing “connection refused” (nothing listening, so a TCP RST comes back) with “timeout” (filtered by a firewall, or the host is unreachable).'
  ],
  check: [
    { q: 'How can 10,000 browsers all connect to port 443 on one server?', a: 'Each connection has a different 5-tuple: the client IPs and source ports differ.' },
    { q: 'What does 127.0.0.1:5432 in ss output tell you?', a: 'PostgreSQL is listening only on loopback, so only local processes can connect.' }
  ],
  refs: [
    { t: 'IANA Service Name and Port Number Registry', u: 'https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml' },
    { t: 'RFC 6335: Port number procedures', u: 'https://www.rfc-editor.org/rfc/rfc6335' }
  ],
  scene: {
    h: 340,
    zones: [{ x: 25, y: 40, w: 230, h: 280, label: 'Laptop 192.168.1.42', c: 'blue' }, { x: 545, y: 40, w: 230, h: 280, label: 'Server 203.0.113.10', c: 'green' }],
    nodes: [
      { id: 't1', x: 140, y: 100, kind: 'bar', w: 190, label: 'Browser tab 1', sub: ':51000' },
      { id: 't2', x: 140, y: 180, kind: 'bar', w: 190, label: 'Browser tab 2', sub: ':51001' },
      { id: 'term', x: 140, y: 260, kind: 'bar', w: 190, label: 'Terminal', sub: ':51002' },
      { id: 'web', x: 660, y: 100, kind: 'bar', w: 190, label: 'nginx', sub: ':443' },
      { id: 'ssh', x: 660, y: 180, kind: 'bar', w: 190, label: 'sshd', sub: ':22' },
      { id: 'db', x: 660, y: 260, kind: 'bar', w: 190, label: 'postgres', sub: ':5432 (local)' }
    ],
    links: [],
    steps: [
      { caption: 'Each connection is identified by its 5-tuple. Tab 1: TCP, 192.168.1.42:51000 → 203.0.113.10:443.', packets: [{ path: ['t1', 'web'], label: '51000 → 443', c: 'blue' }], hl: ['t1', 'web'] },
      { caption: 'Tab 2 connects to the same server and port but gets a different ephemeral source port, so the two connections never mix.', packets: [{ path: ['t2', 'web'], label: '51001 → 443', c: 'purple' }], hl: ['t2', 'web'] },
      { caption: 'SSH goes to port 22, and the server’s OS hands it to sshd, the process listening there.', packets: [{ path: ['term', 'ssh'], label: '51002 → 22', c: 'amber' }], hl: ['term', 'ssh'] },
      { caption: 'Replies swap the ports. The laptop’s OS uses the destination port, 51001, to deliver data to tab 2 only.', packets: [{ path: ['web', 't2'], label: '443 → 51001', c: 'green' }], hl: ['t2'] },
      { caption: 'Postgres listens only on 127.0.0.1, so a remote attempt on 5432 is refused (TCP RST) or silently filtered.', packets: [{ path: ['term', 'db'], label: '51003 → 5432', c: 'red', drop: true }], hl: ['db'] }
    ]
  }
});

NC.add({
  id: 'tcp', track: 'transport', title: 'TCP', short: 'TCP', layer: 'Layer 4 · Transport', level: 'Intermediate',
  aka: ['transmission control protocol', 'three-way handshake', 'syn', 'ack', 'fin', 'rst', 'retransmission', 'time_wait', 'congestion control'],
  summary: 'Transmission Control Protocol turns an unreliable packet network into a reliable, ordered byte stream between two programs.',
  prereqs: ['ports'], related: ['udp', 'tls', 'http', 'firewall', 'nat'],
  what: `<p><b>TCP</b> is connection-oriented. Before sending data, the two sides perform a <b>three-way handshake</b> (SYN, SYN-ACK, ACK) and agree on starting sequence numbers. After that, TCP guarantees that bytes arrive <b>complete, in order and without duplicates</b>, or the connection reports an error. HTTP/1.1, HTTP/2, SSH, database protocols and [[bgp|BGP]] all run on TCP.</p>`,
  how: `<ul><li><b>Sequence numbers and ACKs</b>: every byte is numbered. The receiver acknowledges the next byte it expects.</li>
<li><b>Retransmission</b>: missing data is resent after a timeout, or sooner after three duplicate ACKs (fast retransmit).</li>
<li><b>Flow control</b>: the receiver advertises a <i>window</i> so a fast sender can’t overwhelm it.</li>
<li><b>Congestion control</b>: the sender grows its rate until it sees loss or delay, then backs off (Reno, CUBIC, BBR). This keeps the internet from collapsing.</li>
<li><b>Teardown</b>: FIN/ACK in each direction. The side that closes first sits in <b>TIME_WAIT</b> for a while, so late packets can’t confuse a new connection. <b>RST</b> aborts a connection immediately.</li></ul>`,
  analogy: 'A phone call with a careful note-taker. You confirm the line is open (“hello?”, “hello, I hear you”, “great”), number every sentence, and the listener says “got up to 42”. If sentence 43 was garbled, you repeat it.',
  basic: { title: 'Test a TCP port and watch the handshake', html: `<pre><code>$ nc -vz example.com 443
Connection to example.com 443 port [tcp/https] succeeded!
# Windows PowerShell: Test-NetConnection example.com -Port 443

$ sudo tcpdump -nn -i any 'tcp port 443 and host 203.0.113.10' -c 3
IP 192.168.1.42.51000 &gt; 203.0.113.10.443: Flags [S], seq 1000
IP 203.0.113.10.443 &gt; 192.168.1.42.51000: Flags [S.], seq 3000, ack 1001
IP 192.168.1.42.51000 &gt; 203.0.113.10.443: Flags [.], ack 3001</code></pre>
<p>Flags: <code>S</code> = SYN, <code>.</code> = ACK, <code>P</code> = push, <code>F</code> = FIN, <code>R</code> = RST.</p>` },
  intermediate: { title: 'Refused, timeout or reset? Read the symptom', html: `<table><tr><th>Symptom</th><th>On the wire</th><th>Usual cause</th></tr>
<tr><td>Connection refused</td><td>SYN → RST</td><td>Host reachable, nothing listening on that port</td></tr>
<tr><td>Connect timeout</td><td>SYN → (nothing), SYN retries</td><td>A [[firewall]] dropping silently, a wrong route, or the host is down</td></tr>
<tr><td>Connection reset mid-stream</td><td>… → RST</td><td>App crash, LB or NAT idle timeout, proxy killing the connection</td></tr>
<tr><td>Slow, stalls on large responses</td><td>retransmissions</td><td>Packet loss or an MTU black hole</td></tr></table>
<pre><code>$ ss -tan state time-wait | wc -l        # lots of short-lived outbound connections?
$ ss -ti dst 203.0.113.10                # per-connection RTT, cwnd, retransmits</code></pre>
<p>Cloud LBs and NAT gateways drop idle TCP flows after a few minutes, for example Azure LB’s default of 4 minutes. Long-lived idle connections (DB pools, gRPC) need TCP keepalives shorter than that timeout.</p>` },
  pitfalls: [
    'Treating every timeout as an application problem. Check whether the SYN even gets an answer.',
    'Opening a new TCP (and TLS) connection per request instead of reusing connections.',
    'Idle connections silently dropped by middleboxes because no keepalive was configured.'
  ],
  check: [
    { q: 'What are the three packets of the handshake?', a: 'SYN, SYN-ACK, ACK.' },
    { q: 'A client gets “connection refused” immediately. Is a firewall dropping the traffic?', a: 'Probably not. An immediate refusal means a RST came back: the host is reachable but nothing is listening (or a firewall is actively rejecting). Silent drops cause timeouts instead.' }
  ],
  refs: [
    { t: 'RFC 9293: Transmission Control Protocol', u: 'https://www.rfc-editor.org/rfc/rfc9293' },
    { t: 'RFC 5681: TCP Congestion Control', u: 'https://www.rfc-editor.org/rfc/rfc5681' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'c', x: 130, y: 150, icon: 'laptop', label: 'Client', sub: 'CLOSED' },
      { id: 's', x: 670, y: 150, icon: 'server', label: 'Server :443', sub: 'LISTEN' }
    ],
    links: [['c', 's', { label: 'one TCP connection' }]],
    steps: [
      { caption: 'SYN: the client asks to open a connection and picks initial sequence number 100.', packets: [{ path: ['c', 's'], label: 'SYN seq=100', c: 'amber' }], set: { c: 'SYN_SENT' } },
      { caption: 'SYN-ACK: the server agrees, picks its own sequence number 300, and acknowledges 101.', packets: [{ path: ['s', 'c'], label: 'SYN-ACK seq=300 ack=101', c: 'amber' }], set: { c: 'SYN_SENT', s: 'SYN_RCVD' } },
      { caption: 'ACK: handshake complete after one round trip, before any data has been sent.', packets: [{ path: ['c', 's'], label: 'ACK ack=301', c: 'amber' }], set: { c: 'ESTABLISHED', s: 'ESTABLISHED' } },
      { caption: 'Data is sent as numbered bytes. Segment 1 carries bytes 101–1560.', packets: [{ path: ['c', 's'], label: 'seg 1 (101–1560)', c: 'blue' }] },
      { caption: 'Segment 2 is lost in the network.', packets: [{ path: ['c', 's'], label: 'seg 2 (1561–3020)', c: 'red', drop: true }] },
      { caption: 'Segment 3 arrives out of order, and the receiver buffers it.', packets: [{ path: ['c', 's'], label: 'seg 3 (3021–4480)', c: 'blue' }] },
      { caption: 'The server keeps acknowledging the next byte it expects. Duplicate ACKs tell the client there is a gap.', packets: [{ path: ['s', 'c'], label: 'ACK 1561 (dup ×3)', c: 'purple' }] },
      { caption: 'Fast retransmit: the client resends the missing segment.', packets: [{ path: ['c', 's'], label: 'seg 2 (retransmit)', c: 'blue' }] },
      { caption: 'Everything up to byte 4480 is now acknowledged. The app sees a perfect, ordered stream.', packets: [{ path: ['s', 'c'], label: 'ACK 4481', c: 'green' }] },
      { caption: 'The client closes with FIN. The server ACKs and sends its own FIN.', packets: [{ path: ['c', 's'], label: 'FIN', c: 'teal' }], set: { c: 'FIN_WAIT', s: 'CLOSE_WAIT' } },
      { caption: 'After the final ACK, the client waits in TIME_WAIT (2×MSL) so stray packets can’t confuse a new connection.', packets: [{ path: ['s', 'c'], label: 'ACK + FIN', c: 'teal' }], set: { c: 'TIME_WAIT', s: 'CLOSED' } }
    ]
  }
});

NC.add({
  id: 'udp', track: 'transport', title: 'UDP', short: 'UDP', layer: 'Layer 4 · Transport', level: 'Beginner',
  aka: ['user datagram protocol', 'datagram', 'quic', 'connectionless'],
  summary: 'User Datagram Protocol: send a packet and hope. No handshake and no retransmission, which makes it fast and simple for DNS, voice, games and QUIC.',
  prereqs: ['ports'], related: ['tcp', 'dns', 'dhcp', 'http'],
  what: `<p><b>UDP</b> adds only [[ports]] and a checksum to IP, in an 8-byte header. Each <b>datagram</b> stands alone: no connection, no ordering, no retransmission, no congestion control. If the application needs any of those, it builds them itself.</p>
<p>Users: [[dns|DNS]] (port 53), [[dhcp|DHCP]] (67/68), NTP (123), VoIP and video (RTP), online games, WireGuard [[vpn|VPN]], and <b>QUIC</b>, which runs HTTP/3 over UDP with its own reliability and built-in TLS.</p>`,
  how: `<p>Why choose an unreliable protocol?</p>
<ul><li><b>Latency</b>: no handshake, so the first packet carries data. That suits one-question, one-answer exchanges like DNS.</li>
<li><b>Real-time</b>: for live audio, a packet that arrives late is useless, so retransmitting it is pointless. Better to skip it.</li>
<li><b>Control</b>: protocols such as QUIC implement smarter reliability in user space, avoiding TCP’s head-of-line blocking across streams.</li></ul>`,
  analogy: 'Postcards versus registered mail. Postcards are cheap and fast, and most arrive, but nobody tells you when one is lost and they may arrive out of order.',
  basic: { title: 'Send and receive UDP yourself', html: `<pre><code># Terminal 1: listen on UDP 9999
$ nc -u -l 9999
# Terminal 2: send a datagram
$ echo "hello over udp" | nc -u -w1 127.0.0.1 9999

# DNS is UDP by default
$ dig @1.1.1.1 example.com +short</code></pre>
<p>There is no “connection succeeded” message: UDP can’t tell whether anyone is listening. The only hint is an ICMP “port unreachable” coming back, if it isn’t filtered.</p>` },
  intermediate: { title: 'UDP through firewalls, NAT and load balancers', html: `<ul><li>Stateful [[firewall|firewalls]] and [[nat|NAT]] track UDP “flows” with short idle timeouts (often around 30–180 s). Long-lived UDP apps send keepalives. WireGuard’s <code>PersistentKeepalive = 25</code> exists for exactly this.</li>
<li>Testing a UDP port is harder than TCP. Use the protocol itself (<code>dig</code> for DNS, <code>ntpdate -q</code> for NTP) rather than a generic port scanner.</li>
<li>HTTP/3 needs UDP 443 open. If it’s blocked, browsers quietly fall back to HTTP/2 over TCP.</li>
<li>Large UDP responses that exceed the MTU get fragmented. DNS falls back to TCP for large answers.</li></ul>` },
  pitfalls: [
    'Saying a UDP port is “closed” because nc showed nothing. UDP gives no confirmation.',
    'Opening only TCP 53 or only UDP 53 for DNS. You need both.'
  ],
  check: [
    { q: 'Why does DNS use UDP for most queries?', a: 'A query and its answer each fit in one small packet, so skipping a handshake saves a round trip. The client retries if no answer arrives.' },
    { q: 'What does HTTP/3 run on?', a: 'QUIC, which runs over UDP (usually port 443).' }
  ],
  refs: [
    { t: 'RFC 768: User Datagram Protocol', u: 'https://www.rfc-editor.org/rfc/rfc768' },
    { t: 'RFC 9000: QUIC', u: 'https://www.rfc-editor.org/rfc/rfc9000' },
    { t: 'RFC 8085: UDP Usage Guidelines', u: 'https://www.rfc-editor.org/rfc/rfc8085' }
  ],
  scene: {
    h: 370,
    nodes: [
      { id: 'c', x: 130, y: 90, icon: 'phone', label: 'VoIP app', sub: '' },
      { id: 's', x: 670, y: 90, icon: 'phone', label: 'VoIP peer', sub: '' },
      { id: 'l', x: 130, y: 270, icon: 'laptop', label: 'Laptop', sub: '' },
      { id: 'd', x: 670, y: 270, icon: 'dns', label: 'DNS resolver', sub: 'UDP :53' }
    ],
    links: [['c', 's', { label: 'UDP · no connection' }], ['l', 'd', { label: 'UDP 53' }]],
    steps: [
      { caption: 'UDP just sends: no handshake, no connection state, and an 8-byte header.', packets: [{ path: ['c', 's'], label: 'audio #1', c: 'blue' }] },
      { caption: 'Packet #2 is lost. UDP won’t retransmit it, and for live audio a late packet would be useless anyway.', packets: [{ path: ['c', 's'], label: 'audio #2', c: 'red', drop: true }] },
      { caption: 'Packet #3 plays, and the app smooths over the 20 ms gap.', packets: [{ path: ['c', 's'], label: 'audio #3', c: 'blue' }], set: { s: 'concealed 1 gap' } },
      { caption: 'DNS uses UDP: one small question…', packets: [{ path: ['l', 'd'], label: 'A? example.com', c: 'amber' }] },
      { caption: '…and one small answer, all in one round trip. If no answer arrives, the client itself retries.', packets: [{ path: ['d', 'l'], label: 'A 203.0.113.10', c: 'green' }], set: { l: 'got answer in 1 RTT' } }
    ]
  }
});

NC.add({
  id: 'dns', track: 'services', title: 'DNS', short: 'DNS', layer: 'Layer 7 · Application', level: 'Intermediate',
  aka: ['domain name system', 'resolver', 'nameserver', 'a record', 'cname', 'ttl', 'dig', 'nslookup', 'coredns'],
  summary: 'The Domain Name System is the internet’s distributed phone book. It turns names like example.com into IP addresses through a hierarchy of servers, with caching everywhere.',
  prereqs: ['udp', 'ip-address'], related: ['http', 'tls', 'load-balancer', 'packet-journey'],
  what: `<p><b>DNS</b> maps names to data called <b>records</b>:</p>
<table><tr><th>Type</th><th>Holds</th></tr>
<tr><td>A / AAAA</td><td>IPv4 / [[ipv6|IPv6]] address</td></tr>
<tr><td>CNAME</td><td>Alias to another name</td></tr>
<tr><td>MX</td><td>Mail servers</td></tr>
<tr><td>TXT</td><td>Free text (SPF, domain verification)</td></tr>
<tr><td>NS</td><td>The authoritative servers for a zone</td></tr>
<tr><td>PTR</td><td>Reverse lookup (IP → name)</td></tr>
<tr><td>SRV</td><td>Service host and port</td></tr></table>
<p>DNS mainly uses [[udp|UDP]] port 53, and TCP 53 for large responses and zone transfers. Encrypted variants: DNS over TLS (853) and DNS over HTTPS.</p>`,
  how: `<p>Your device’s <b>stub resolver</b> asks a <b>recursive resolver</b> (your ISP’s, 1.1.1.1, 8.8.8.8, or a corporate one). On a cache miss, the recursive resolver walks the hierarchy:</p>
<ol><li><b>Root servers</b>: “I don’t know www.example.com, but here are the .com servers.”</li>
<li><b>TLD servers</b> (.com): “Ask example.com’s nameservers, ns1.example.com.”</li>
<li><b>Authoritative server</b>: “www.example.com A 203.0.113.10, TTL 3600.”</li></ol>
<p>Every answer is cached for its <b>TTL</b>. That makes DNS fast, and it is also why changes take time to propagate.</p>`,
  analogy: 'Asking a librarian (the recursive resolver) for a book. They check the main catalogue (root), get sent to the right floor (TLD), then to the right shelf (authoritative). Next time, they remember where it is.',
  basic: { title: 'Look things up with dig', html: `<pre><code>$ dig +short example.com A
203.0.113.10
$ dig example.com MX +short
$ dig -x 203.0.113.10 +short          # reverse (PTR)
$ dig +trace www.example.com           # walk root → TLD → authoritative yourself
# Windows: nslookup example.com  or  Resolve-DnsName example.com</code></pre>` },
  intermediate: { title: 'TTLs, resolv.conf and Kubernetes DNS', html: `<pre><code>$ dig www.example.com
;; ANSWER SECTION:
www.example.com.   2873  IN  A  203.0.113.10     ← TTL counting down in the resolver's cache

$ cat /etc/resolv.conf                 # which resolver this host uses
nameserver 10.96.0.10
search default.svc.cluster.local svc.cluster.local cluster.local
options ndots:5</code></pre>
<ul><li><b>Before a migration</b>, lower the TTL (for example to 60 s) a day ahead, so the cutover propagates quickly.</li>
<li><b>Kubernetes</b>: CoreDNS answers <code>my-svc.my-ns.svc.cluster.local</code>. With <code>ndots:5</code>, a name like <code>api.example.com</code> has fewer than 5 dots, so the resolver tries every search suffix first. That multiplies the queries. Use a trailing dot (<code>api.example.com.</code>) or lower ndots for heavy external lookups.</li>
<li><code>/etc/hosts</code> is checked before DNS (per nsswitch.conf). It is handy for tests and a classic “works on my machine” trap.</li></ul>` },
  pitfalls: [
    '“It’s always DNS.” Stale caches, a wrong resolver, or split-horizon zones that give different answers inside and outside.',
    'A CNAME at the zone apex (example.com). The standard forbids it. Use ALIAS/ANAME or provider-specific records.',
    'Opening only UDP 53. Large responses and DNSSEC need TCP 53 too.'
  ],
  check: [
    { q: 'Who actually walks root → TLD → authoritative: your laptop or the resolver?', a: 'The recursive resolver. Your laptop’s stub resolver asks one question and gets the final answer back.' },
    { q: 'You changed an A record an hour ago, and some users still reach the old IP. Why?', a: 'Resolvers cached the old record until its TTL expires.' }
  ],
  refs: [
    { t: 'RFC 1034: DNS Concepts and Facilities', u: 'https://www.rfc-editor.org/rfc/rfc1034' },
    { t: 'RFC 1035: DNS Implementation and Specification', u: 'https://www.rfc-editor.org/rfc/rfc1035' },
    { t: 'RFC 8484: DNS over HTTPS', u: 'https://www.rfc-editor.org/rfc/rfc8484' },
    { t: 'IANA Root Zone Database', u: 'https://www.iana.org/domains/root' },
    { t: 'Kubernetes: DNS for Services and Pods', u: 'https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/' }
  ],
  scene: {
    h: 410,
    nodes: [
      { id: 'c', x: 90, y: 200, icon: 'laptop', label: 'Laptop', sub: 'stub resolver' },
      { id: 'r', x: 300, y: 200, icon: 'dns', label: 'Recursive resolver', sub: 'cache: empty' },
      { id: 'root', x: 560, y: 70, icon: 'globe', label: 'Root server', sub: '.' },
      { id: 'tld', x: 710, y: 200, icon: 'server', label: '.com TLD', sub: '' },
      { id: 'auth', x: 560, y: 330, icon: 'server', label: 'ns1.example.com', sub: 'authoritative' }
    ],
    links: [['c', 'r'], ['r', 'root'], ['r', 'tld'], ['r', 'auth']],
    steps: [
      { caption: 'Your laptop asks its configured recursive resolver: what is the A record for www.example.com?', packets: [{ path: ['c', 'r'], label: 'A? www.example.com', c: 'blue' }] },
      { caption: 'Cache miss. The resolver starts at a root server.', packets: [{ path: ['r', 'root'], label: 'A? www.example.com', c: 'amber' }] },
      { caption: 'The root doesn’t know the answer, but refers the resolver to the .com TLD servers.', packets: [{ path: ['root', 'r'], label: 'ask .com servers', c: 'purple' }], hl: ['root'] },
      { caption: 'The resolver asks a .com server.', packets: [{ path: ['r', 'tld'], label: 'A? www.example.com', c: 'amber' }] },
      { caption: 'The TLD refers it to example.com’s authoritative nameservers.', packets: [{ path: ['tld', 'r'], label: 'ask ns1.example.com', c: 'purple' }], hl: ['tld'] },
      { caption: 'The resolver asks the authoritative server…', packets: [{ path: ['r', 'auth'], label: 'A? www.example.com', c: 'amber' }] },
      { caption: '…which owns the zone and gives the real answer with a TTL.', packets: [{ path: ['auth', 'r'], label: 'A 203.0.113.10 TTL 3600', c: 'green' }], hl: ['auth'] },
      { caption: 'The resolver answers the laptop and caches the record for the TTL.', packets: [{ path: ['r', 'c'], label: 'A 203.0.113.10', c: 'green' }], set: { r: 'cache: www → .10 (3600s)' } },
      { caption: 'The next lookup, from anyone using this resolver, is answered from cache in about 1 ms until the TTL expires.', packets: [{ path: ['c', 'r', 'c'], label: 'cached ✓', c: 'teal' }], set: { r: 'cache: www → .10 (3600s)' }, hl: ['r'] }
    ]
  }
});

NC.add({
  id: 'http', track: 'services', title: 'HTTP & HTTPS', short: 'HTTP / HTTPS', layer: 'Layer 7 · Application', level: 'Beginner',
  aka: ['hypertext transfer protocol', 'https', 'status code', 'rest', 'http/2', 'http/3', 'curl', 'headers'],
  summary: 'The request/response protocol of the web and of most APIs: a method, a path, headers, a status code and a body. HTTPS is HTTP inside TLS.',
  prereqs: ['tcp', 'dns'], related: ['tls', 'proxy', 'load-balancer', 'udp'],
  what: `<p><b>HTTP</b> is stateless: each request stands alone, and cookies or tokens add state on top. A request has a <b>method</b> (GET, POST, PUT, PATCH, DELETE…), a <b>path</b>, <b>headers</b> (Host, Authorization, Content-Type, Cache-Control…) and an optional body. The response has a <b>status code</b>, headers and a body.</p>
<table><tr><th>Class</th><th>Meaning</th><th>Common</th></tr>
<tr><td>2xx</td><td>Success</td><td>200 OK, 201 Created, 204 No Content</td></tr>
<tr><td>3xx</td><td>Redirect / cache</td><td>301, 302, 304 Not Modified</td></tr>
<tr><td>4xx</td><td>Client error</td><td>400, 401, 403, 404, 429</td></tr>
<tr><td>5xx</td><td>Server error</td><td>500, 502 Bad Gateway, 503, 504 Gateway Timeout</td></tr></table>`,
  how: `<p>Versions differ in how they carry the same semantics:</p>
<ul><li><b>HTTP/1.1</b>: text over [[tcp|TCP]]. Keep-alive reuses connections, but one request at a time per connection.</li>
<li><b>HTTP/2</b>: binary, many concurrent streams multiplexed on one TCP connection, header compression.</li>
<li><b>HTTP/3</b>: HTTP/2-style streams over QUIC on [[udp|UDP]], which avoids TCP head-of-line blocking.</li></ul>
<p><b>HTTPS</b> = HTTP inside [[tls|TLS]], on port 443. 502 and 504 usually come from a [[proxy]] or [[load-balancer|load balancer]] that couldn’t get a good answer from the backend behind it.</p>`,
  analogy: 'Ordering at a counter. You state what you want (method + path), add details on a slip (headers), maybe hand over a form (body), and get back a numbered result (status) plus your order (body).',
  basic: { title: 'Talk HTTP with curl', html: `<pre><code>$ curl -i https://example.com
HTTP/2 200
content-type: text/html; charset=UTF-8
cache-control: max-age=604800
...

$ curl -s -o /dev/null -w '%{http_code}\\n' https://example.com/does-not-exist
404</code></pre>` },
  intermediate: { title: 'An API call with headers and JSON', html: `<pre><code>$ curl -sS -X POST https://api.example.com/v1/users \\
    -H 'Content-Type: application/json' \\
    -H "Authorization: Bearer $TOKEN" \\
    -d '{"name":"ada"}' -w '\\n%{http_code}\\n'
{"id":42,"name":"ada"}
201

# Which protocol version was negotiated?
$ curl -sI --http2 https://example.com -o /dev/null -w '%{http_version}\\n'
2</code></pre>
<p>Methods matter for retries: GET, PUT and DELETE are <b>idempotent</b> and safe to retry. POST isn’t, so use idempotency keys for payments. A 502/504 in production means looking at the proxy or LB logs <i>and</i> the backend: was it down, too slow, or did it close the connection?</p>` },
  pitfalls: [
    'Returning 200 with an error message in the body, which breaks monitoring and retries.',
    'Confusing 401 (not authenticated) with 403 (authenticated but not allowed).',
    'Ignoring caching headers, then wondering why users see stale assets.'
  ],
  check: [
    { q: 'Your browser gets 502 from a site behind a load balancer. Who generated it?', a: 'Usually the load balancer or proxy, because it got an invalid response (or none) from the backend.' },
    { q: 'What does 304 Not Modified save?', a: 'Sending the body again. The client’s cached copy is still valid.' }
  ],
  refs: [
    { t: 'RFC 9110: HTTP Semantics', u: 'https://www.rfc-editor.org/rfc/rfc9110' },
    { t: 'RFC 9112: HTTP/1.1', u: 'https://www.rfc-editor.org/rfc/rfc9112' },
    { t: 'RFC 9113: HTTP/2', u: 'https://www.rfc-editor.org/rfc/rfc9113' },
    { t: 'RFC 9114: HTTP/3', u: 'https://www.rfc-editor.org/rfc/rfc9114' },
    { t: 'MDN Web Docs: HTTP', u: 'https://developer.mozilla.org/en-US/docs/Web/HTTP' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'b', x: 130, y: 150, icon: 'laptop', label: 'Browser', sub: '' },
      { id: 's', x: 670, y: 150, icon: 'server', label: 'example.com', sub: ':80 and :443' }
    ],
    links: [['b', 's', { label: 'TCP (then TLS)' }]],
    steps: [
      { caption: 'The request line has a method, a path and a version. The Host header tells the server which site you want.', packets: [{ path: ['b', 's'], label: 'GET / · Host: example.com', c: 'blue' }] },
      { caption: '301 Moved Permanently: the Location header tells the browser to use HTTPS instead.', packets: [{ path: ['s', 'b'], label: '301 → https://example.com/', c: 'amber' }] },
      { caption: 'A new request goes over TLS on port 443.', packets: [{ path: ['b', 's'], label: 'GET / (over TLS)', c: 'blue' }], set: { b: 'https ✓' } },
      { caption: '200 OK with the HTML body. Headers describe content type, caching and cookies.', packets: [{ path: ['s', 'b'], label: '200 OK · text/html', c: 'green' }] },
      { caption: 'The browser parses the HTML and requests sub-resources over the same connection, with a validator for its cached copy.', packets: [{ path: ['b', 's'], label: 'GET /app.css · If-None-Match', c: 'blue' }] },
      { caption: '304 Not Modified: the cached copy is still valid, so no body is sent.', packets: [{ path: ['s', 'b'], label: '304 Not Modified', c: 'purple' }] }
    ]
  }
});

NC.add({
  id: 'tls', track: 'services', title: 'TLS & Certificates', short: 'TLS', layer: 'Between L4 and L7', level: 'Intermediate',
  aka: ['ssl', 'https', 'certificate', 'x.509', 'ca', 'handshake', 'sni', 'mtls', 'cert-manager'],
  summary: 'Transport Layer Security encrypts a connection, proves the server is who it claims to be, and detects tampering. It is the S in HTTPS.',
  prereqs: ['tcp'], related: ['http', 'vpn', 'proxy', 'load-balancer'],
  what: `<p><b>TLS</b> (successor to SSL) gives a [[tcp|TCP]] connection three properties:</p>
<ul><li><b>Confidentiality</b>: data is encrypted.</li><li><b>Authentication</b>: the server proves its identity with an X.509 <b>certificate</b>.</li><li><b>Integrity</b>: tampering is detected.</li></ul>
<p>Certificates bind a public key to names (SANs such as <code>example.com</code>, <code>*.example.com</code>). A <b>Certificate Authority (CA)</b> signs them. Your OS or browser trusts a set of root CAs, and servers send their leaf certificate plus any <b>intermediate</b> certificates, forming a chain back to a trusted root.</p>`,
  how: `<p>The <b>TLS 1.3 handshake</b> takes one round trip:</p>
<ol><li><b>ClientHello</b>: supported versions and ciphers, the hostname (<b>SNI</b>), and a Diffie-Hellman key share.</li>
<li><b>ServerHello</b>: the chosen cipher and the server’s key share. Both sides can now derive the same secret, and an eavesdropper can’t. Everything after this is encrypted.</li>
<li>The server sends its <b>Certificate</b>, a signature proving it holds the private key (<b>CertificateVerify</b>), and <b>Finished</b>.</li>
<li>The client validates the chain, the hostname and the expiry date, then sends <b>Finished</b>. Application data flows.</li></ol>
<p>With <b>mTLS</b> (mutual TLS) the client presents a certificate too. Service meshes use it for service-to-service identity.</p>`,
  analogy: 'Meeting a stranger to exchange secrets. You agree on a private code in front of everyone without revealing it (Diffie-Hellman), and they show a passport issued by a government you trust (a certificate signed by a CA).',
  basic: { title: 'Inspect a site’s TLS', html: `<pre><code>$ curl -vI https://example.com 2&gt;&amp;1 | grep -E 'SSL connection|subject|expire|issuer'
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384
*  subject: CN=example.com
*  expire date: ...
*  issuer: C=US; O=...; CN=...</code></pre>
<p>A padlock in the browser means exactly this: the chain was valid, the hostname matched, and the certificate wasn’t expired.</p>` },
  intermediate: { title: 'Debug certificate problems with openssl', html: `<pre><code># Show validity dates, subject and issuer (SNI set with -servername)
$ echo | openssl s_client -connect example.com:443 -servername example.com 2&gt;/dev/null \\
    | openssl x509 -noout -dates -subject -issuer

# Show the full chain the server sends (check that intermediates are present)
$ openssl s_client -connect example.com:443 -servername example.com -showcerts &lt;/dev/null</code></pre>
<table><tr><th>Error</th><th>Cause</th></tr>
<tr><td>certificate has expired</td><td>Renewal failed. Automate with ACME (Let’s Encrypt, cert-manager).</td></tr>
<tr><td>hostname mismatch</td><td>The name you used isn’t in the certificate’s SANs, or SNI wasn’t sent.</td></tr>
<tr><td>unable to get local issuer</td><td>The server omitted the intermediate certificate, or the client lacks the root (common with corporate CAs in containers).</td></tr></table>
<p>Where TLS terminates is an architecture decision: at the [[load-balancer|LB]] or [[proxy|reverse proxy]] (simpler, lets it inspect L7) or end-to-end to the pod (stronger, needed for compliance).</p>` },
  pitfalls: [
    'Disabling certificate verification (curl -k, verify=False) “temporarily” in production code.',
    'Monitoring uptime but not certificate expiry.',
    'Copying the leaf certificate without the intermediate chain.'
  ],
  check: [
    { q: 'What does SNI do, and why is it needed?', a: 'It sends the hostname in the ClientHello, so one IP address can serve certificates for many sites.' },
    { q: 'How many round trips does a full TLS 1.3 handshake add on top of TCP?', a: 'One. Resumed sessions can even send 0-RTT early data.' }
  ],
  refs: [
    { t: 'RFC 8446: TLS 1.3', u: 'https://www.rfc-editor.org/rfc/rfc8446' },
    { t: 'RFC 5280: X.509 PKI Certificates', u: 'https://www.rfc-editor.org/rfc/rfc5280' },
    { t: 'RFC 6066: TLS Extensions (SNI)', u: 'https://www.rfc-editor.org/rfc/rfc6066' },
    { t: 'RFC 8555: ACME (automated certificates)', u: 'https://www.rfc-editor.org/rfc/rfc8555' }
  ],
  scene: {
    h: 410,
    nodes: [
      { id: 'c', x: 130, y: 150, icon: 'laptop', label: 'Browser', sub: '' },
      { id: 's', x: 670, y: 150, icon: 'server', label: 'example.com:443', sub: 'cert + private key' },
      { id: 'ca', x: 130, y: 330, icon: 'cert', label: 'Trust store', sub: 'trusted root CAs' }
    ],
    links: [['c', 's', { label: 'TCP connection' }], ['c', 'ca', { dashed: true, label: 'local check' }]],
    steps: [
      { caption: 'ClientHello: supported TLS versions and ciphers, the hostname (SNI), and a Diffie-Hellman key share.', packets: [{ path: ['c', 's'], label: 'ClientHello · SNI · key share', c: 'blue' }] },
      { caption: 'ServerHello: the chosen cipher and the server’s key share. Both sides now derive the same secret, and an eavesdropper can’t.', packets: [{ path: ['s', 'c'], label: 'ServerHello · key share', c: 'purple' }], set: { c: 'keys derived', s: 'keys derived' } },
      { caption: 'Already encrypted: the certificate chain, a signature proving the server owns the private key, and Finished.', packets: [{ path: ['s', 'c'], label: '🔒 Certificate · Verify · Finished', c: 'purple' }] },
      { caption: 'The client validates the chain up to a root CA it trusts, and checks the hostname and expiry date.', packets: [{ path: ['c', 'ca', 'c'], label: 'verify chain', c: 'amber' }], hl: ['ca'], set: { c: 'cert valid ✓' } },
      { caption: 'Client Finished: handshake complete after one round trip.', packets: [{ path: ['c', 's'], label: '🔒 Finished', c: 'blue' }], set: { c: 'TLS 1.3 ✓', s: 'TLS 1.3 ✓' } },
      { caption: 'HTTP now flows inside the encrypted channel. Observers see only IPs, ports, sizes and timing.', packets: [{ path: ['c', 's'], label: '🔒 GET /account', c: 'green' }] },
      { caption: 'The response comes back encrypted too.', packets: [{ path: ['s', 'c'], label: '🔒 200 OK', c: 'green' }] }
    ]
  }
});
