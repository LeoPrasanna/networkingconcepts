/* Tracks: foundations, link. [[id]] or [[id|text]] creates a cross-link. */

NC.add({
  id: 'osi-model', track: 'foundations', title: 'OSI Model', short: 'OSI model', layer: 'All layers', level: 'Beginner',
  aka: ['layers', 'seven layers', 'l2', 'l3', 'l4', 'l7'],
  summary: 'A 7-layer reference model that gives every networking concept a place to live, and gives engineers a shared vocabulary (“that’s an L2 problem”).',
  prereqs: [], related: ['tcp-ip-model', 'encapsulation', 'load-balancer'],
  what: `<p>The <b>Open Systems Interconnection (OSI) model</b> splits network communication into seven layers. Each layer does one job and relies only on the layer directly below it. The internet doesn’t literally run OSI protocols (it runs the [[tcp-ip-model|TCP/IP model]]), but the OSI layer numbers are how engineers <i>talk</i>: “L2 switch”, “L4 load balancer”, “L7 firewall”.</p>
<table><tr><th>#</th><th>Layer</th><th>Unit</th><th>Job</th><th>Examples</th></tr>
<tr><td>7</td><td>Application</td><td>data</td><td>What the app wants to say</td><td>[[http|HTTP]], [[dns|DNS]], SSH</td></tr>
<tr><td>6</td><td>Presentation</td><td>data</td><td>Encoding, compression, encryption</td><td>UTF-8, JSON, [[tls|TLS]] (roughly)</td></tr>
<tr><td>5</td><td>Session</td><td>data</td><td>Opening/closing conversations</td><td>RPC sessions, TLS session resumption</td></tr>
<tr><td>4</td><td>Transport</td><td>segment / datagram</td><td>App-to-app delivery, [[ports]]</td><td>[[tcp|TCP]], [[udp|UDP]]</td></tr>
<tr><td>3</td><td>Network</td><td>packet</td><td>Host-to-host across networks</td><td>[[ip-address|IP]], [[icmp|ICMP]], [[router|routers]]</td></tr>
<tr><td>2</td><td>Data link</td><td>frame</td><td>Node-to-node on one link</td><td>[[ethernet|Ethernet]], [[wifi|Wi-Fi]], [[mac-address|MAC]], [[switch|switches]]</td></tr>
<tr><td>1</td><td>Physical</td><td>bits</td><td>Signals on a medium</td><td>Copper, fiber, radio</td></tr></table>`,
  how: `<p>When you send data, it travels <b>down</b> your stack. Each layer adds its own header, which is called [[encapsulation]]. The bits cross the wire, then travel <b>up</b> the receiver’s stack, where each layer reads and removes its own header. A layer only “talks” to the same layer on the other side. The transport layers on both hosts agree on ports and sequence numbers. The network layers agree on IP addresses.</p>
<p>Devices are often described by the highest layer they look at: a hub repeats bits (L1), a [[switch]] reads MAC addresses (L2), a [[router]] reads IP addresses (L3), an L4 [[load-balancer|load balancer]] reads ports, and an L7 [[proxy]] reads URLs and headers.</p>`,
  analogy: 'Mailing a letter. You write the content (application), put it in a language the reader understands (presentation), and number the pages of a long series (session). The pages go in envelopes addressed to a person in a department (transport → port), then to a street address (network → IP). The post office loads them on a specific truck for the next leg (data link → MAC), and the truck drives on the road (physical).',
  basic: { title: 'Troubleshoot “the website doesn’t load” from the bottom up', html: `<p>Working layer by layer stops you from guessing. Run these on Linux or macOS. Windows equivalents are in the comments.</p>
<pre><code># L1/L2: is the link up and do I have a MAC?
ip link show            # Windows: Get-NetAdapter
# L3: do I have an IP and can I reach my gateway / the internet?
ip addr; ping -c 2 192.168.1.1; ping -c 2 1.1.1.1
# L7 (DNS): can I resolve the name?
dig +short example.com  # Windows: nslookup example.com
# L4: is the port reachable?
nc -vz example.com 443  # Windows: Test-NetConnection example.com -Port 443
# L7: does the app answer?
curl -I https://example.com</code></pre>
<p>The first layer that fails is where you start digging.</p>` },
  intermediate: { title: 'Use layer numbers to choose the right tool', html: `<p>“L4 or L7?” is one of the most common design questions in production.</p>
<ul><li><b>L4 load balancer</b> (AWS NLB, Azure Load Balancer, Kubernetes <code>Service</code>): sees only IPs and ports, so it’s fast and protocol-agnostic. It can’t route by URL.</li>
<li><b>L7 load balancer / [[proxy|reverse proxy]]</b> (AWS ALB, Azure Application Gateway, NGINX, Ingress): terminates [[tls|TLS]], reads the HTTP path and headers, and can route <code>/api</code> and <code>/</code> to different services.</li>
<li><b>L3/L4 [[firewall]]</b> (security groups, NSGs): allow TCP 443 from 0.0.0.0/0. <b>L7 WAF</b>: block requests that contain SQL injection patterns.</li></ul>
<p>If a team says “the L7 health check fails but L4 is fine”, the TCP port is open but the app returns errors. Now you know which logs to read.</p>` },
  pitfalls: [
    'Treating OSI as how real stacks are built. The TCP/IP stack has no separate session or presentation layer, and TLS doesn’t fit neatly into any single layer.',
    'Assuming a higher layer implies a better device. An L7 device costs more CPU per packet and adds latency, so use it only when you need its features.',
    'Mixing up L2 and L3 problems. “Can ping the gateway but not the internet” is a routing (L3) issue. “No link light” is L1.'
  ],
  check: [
    { q: 'A switch forwards based on what, and at which layer?', a: 'Destination MAC addresses, at Layer 2 (data link).' },
    { q: 'A firewall rule “allow TCP 443 from anywhere” works at which layers?', a: 'Layers 3 and 4: it matches IP addresses and the TCP port. Inspecting the URL path would be Layer 7.' }
  ],
  refs: [
    { t: 'ISO/IEC 7498-1: OSI Basic Reference Model', u: 'https://www.iso.org/standard/20269.html' },
    { t: 'ITU-T X.200: OSI Basic Reference Model', u: 'https://www.itu.int/rec/T-REC-X.200-199407-I/en' }
  ],
  scene: {
    h: 380, intro: 'Follow one HTTP request down the sender’s 7 layers, across the wire, and up the receiver’s stack.',
    nodes: [
      { id: 's7', x: 190, y: 40, kind: 'bar', w: 240, label: '7 · Application', sub: 'HTTP' },
      { id: 's6', x: 190, y: 86, kind: 'bar', w: 240, label: '6 · Presentation', sub: 'TLS / UTF-8' },
      { id: 's5', x: 190, y: 132, kind: 'bar', w: 240, label: '5 · Session', sub: 'session' },
      { id: 's4', x: 190, y: 178, kind: 'bar', w: 240, label: '4 · Transport', sub: 'TCP' },
      { id: 's3', x: 190, y: 224, kind: 'bar', w: 240, label: '3 · Network', sub: 'IP' },
      { id: 's2', x: 190, y: 270, kind: 'bar', w: 240, label: '2 · Data link', sub: 'Ethernet' },
      { id: 's1', x: 190, y: 316, kind: 'bar', w: 240, label: '1 · Physical', sub: 'copper' },
      { id: 'r7', x: 610, y: 40, kind: 'bar', w: 240, label: '7 · Application', sub: 'web server' },
      { id: 'r6', x: 610, y: 86, kind: 'bar', w: 240, label: '6 · Presentation', sub: '' },
      { id: 'r5', x: 610, y: 132, kind: 'bar', w: 240, label: '5 · Session', sub: '' },
      { id: 'r4', x: 610, y: 178, kind: 'bar', w: 240, label: '4 · Transport', sub: ':443' },
      { id: 'r3', x: 610, y: 224, kind: 'bar', w: 240, label: '3 · Network', sub: '' },
      { id: 'r2', x: 610, y: 270, kind: 'bar', w: 240, label: '2 · Data link', sub: '' },
      { id: 'r1', x: 610, y: 316, kind: 'bar', w: 240, label: '1 · Physical', sub: '' }
    ],
    links: [['s1', 'r1', { label: 'cable / fiber / radio' }]],
    steps: [
      { caption: 'The browser’s request starts as plain application data and passes through presentation (encoding, encryption) and session handling.', packets: [{ path: ['s7', 's6', 's5', 's4'], label: 'data', c: 'blue' }], hl: ['s7'] },
      { caption: 'Layer 4 wraps it in a segment that carries source and destination ports and sequence numbers.', packets: [{ path: ['s4', 's3'], label: 'TCP | data', c: 'green' }], hl: ['s4'] },
      { caption: 'Layer 3 adds an IP header with the source and destination IP addresses. It is now a packet.', packets: [{ path: ['s3', 's2'], label: 'IP | TCP | data', c: 'amber' }], hl: ['s3'] },
      { caption: 'Layer 2 adds an Ethernet header (MAC addresses) and a checksum trailer. It is now a frame.', packets: [{ path: ['s2', 's1'], label: 'Eth | IP | TCP | data', c: 'purple' }], hl: ['s2'] },
      { caption: 'Layer 1 turns the frame into signals (voltage, light or radio) and transmits the bits.', packets: [{ path: ['s1', 'r1'], label: '0110 1001…', c: 'teal' }], hl: ['s1', 'r1'] },
      { caption: 'The receiver reverses the process: each layer checks and removes only its own header.', packets: [{ path: ['r1', 'r2', 'r3', 'r4'], label: 'unwrapping…', c: 'purple' }], hl: ['r2', 'r3', 'r4'] },
      { caption: 'The web server application gets the original request and never sees the layers below.', packets: [{ path: ['r4', 'r5', 'r6', 'r7'], label: 'data', c: 'blue' }], hl: ['r7'] }
    ]
  }
});

NC.add({
  id: 'tcp-ip-model', track: 'foundations', title: 'TCP/IP Model', short: 'TCP/IP model', layer: 'All layers', level: 'Beginner',
  aka: ['internet protocol suite', 'four layers', 'rfc 1122'],
  summary: 'The four-layer model the internet actually runs on: Link, Internet, Transport and Application.',
  prereqs: ['osi-model'], related: ['encapsulation', 'router'],
  what: `<p>The <b>TCP/IP model</b> (the Internet Protocol Suite) is the practical stack defined in the IETF host requirements, RFC 1122 and RFC 1123. It collapses OSI’s seven layers into four:</p>
<table><tr><th>TCP/IP layer</th><th>≈ OSI</th><th>Protocols</th></tr>
<tr><td>Application</td><td>5–7</td><td>[[http|HTTP]], [[dns|DNS]], [[dhcp|DHCP]], SSH, SMTP</td></tr>
<tr><td>Transport</td><td>4</td><td>[[tcp|TCP]], [[udp|UDP]], QUIC</td></tr>
<tr><td>Internet</td><td>3</td><td>[[ip-address|IPv4]], [[ipv6|IPv6]], [[icmp|ICMP]]</td></tr>
<tr><td>Link</td><td>1–2</td><td>[[ethernet|Ethernet]], [[wifi|Wi-Fi]], [[arp|ARP]]</td></tr></table>`,
  how: `<p>The key insight is <b>which layers each device processes</b>. End hosts run all four layers. A [[router]] in the middle only goes up to the Internet layer. It unwraps the link-layer frame, reads the IP header, decides where to send it next, and wraps the packet in a <i>new</i> frame for the next link. It never looks at TCP ports or HTTP, unless it is also doing [[nat|NAT]] or [[firewall|firewalling]].</p>
<p>This is the end-to-end principle: the network core stays simple (forward packets), and intelligence such as reliability and encryption lives at the edges in the hosts.</p>`,
  analogy: 'A courier network. Only the sender and recipient open the parcel. Every depot in between reads only the address label and puts the parcel on the next truck.',
  basic: { title: 'Spot all four layers in one command', html: `<p><code>curl -v</code> shows each layer doing its job:</p>
<pre><code>$ curl -v https://example.com
*   Trying 203.0.113.10:443...        # Internet layer: an IP address was chosen (after DNS)
* Connected to example.com port 443   # Transport layer: TCP handshake succeeded
* SSL connection using TLSv1.3        # (TLS on top of TCP)
&gt; GET / HTTP/2                        # Application layer: the HTTP request
&lt; HTTP/2 200</code></pre>
<p>The link layer is invisible here because your OS handled it (see [[arp|ARP]]).</p>` },
  intermediate: { title: 'Read the layers in a packet capture', html: `<p><code>tcpdump -e</code> prints the link-layer header too. One DNS query shows all four layers:</p>
<pre><code>$ sudo tcpdump -i eth0 -nn -e -c 1 udp port 53
10:42:01.123456 aa:bb:cc:00:00:01 &gt; 11:22:33:44:55:66, ethertype IPv4 (0x0800), length 71:
    192.168.1.42.51515 &gt; 192.168.1.1.53: 4123+ A? example.com. (29)</code></pre>
<ul><li><b>Link</b>: source and destination MACs, EtherType 0x0800 (IPv4), 71 bytes on the wire.</li>
<li><b>Internet</b>: 192.168.1.42 → 192.168.1.1.</li>
<li><b>Transport</b>: UDP source port 51515 → destination port 53.</li>
<li><b>Application</b>: DNS query ID 4123, asking for the A record of example.com, 29 bytes.</li></ul>
<p>Check the arithmetic: 14 (Ethernet) + 20 (IPv4) + 8 (UDP) + 29 (DNS) = 71 bytes.</p>` },
  pitfalls: [
    'Arguing about whether TLS is “Layer 5 or 6”. In TCP/IP it simply runs on top of TCP and under the application.',
    'Assuming routers inspect ports. Plain routers don’t. NAT devices and firewalls do, which is why they break protocols that plain routing wouldn’t.'
  ],
  check: [
    { q: 'Which TCP/IP layers does a plain router process?', a: 'Link and Internet. It replaces the link header at every hop and reads the IP header to choose the next hop.' },
    { q: 'Which layer does DNS belong to?', a: 'Application. It runs over UDP (or TCP) port 53.' }
  ],
  refs: [
    { t: 'RFC 1122: Requirements for Internet Hosts (Communication Layers)', u: 'https://www.rfc-editor.org/rfc/rfc1122' },
    { t: 'RFC 1123: Requirements for Internet Hosts (Application and Support)', u: 'https://www.rfc-editor.org/rfc/rfc1123' }
  ],
  scene: {
    h: 320, intro: 'Watch how far up the stack each device goes: hosts use all four layers, routers stop at Internet.',
    zones: [{ x: 25, y: 5, w: 210, h: 265, label: 'Host A', c: 'blue' }, { x: 295, y: 125, w: 210, h: 145, label: 'Router', c: 'green' }, { x: 565, y: 5, w: 210, h: 265, label: 'Host B', c: 'blue' }],
    nodes: [
      { id: 'a4', x: 130, y: 50, kind: 'bar', w: 190, label: 'Application', sub: 'HTTP' },
      { id: 'a3', x: 130, y: 110, kind: 'bar', w: 190, label: 'Transport', sub: 'TCP' },
      { id: 'a2', x: 130, y: 170, kind: 'bar', w: 190, label: 'Internet', sub: 'IP' },
      { id: 'a1', x: 130, y: 230, kind: 'bar', w: 190, label: 'Link', sub: 'Ethernet' },
      { id: 'r2', x: 400, y: 170, kind: 'bar', w: 190, label: 'Internet', sub: 'route lookup' },
      { id: 'r1', x: 400, y: 230, kind: 'bar', w: 190, label: 'Link', sub: 'Ethernet' },
      { id: 'b4', x: 670, y: 50, kind: 'bar', w: 190, label: 'Application', sub: 'nginx' },
      { id: 'b3', x: 670, y: 110, kind: 'bar', w: 190, label: 'Transport', sub: ':443' },
      { id: 'b2', x: 670, y: 170, kind: 'bar', w: 190, label: 'Internet', sub: 'IP' },
      { id: 'b1', x: 670, y: 230, kind: 'bar', w: 190, label: 'Link', sub: 'Ethernet' }
    ],
    links: [['a1', 'r1', { label: 'wire' }], ['r1', 'b1', { label: 'wire' }]],
    steps: [
      { caption: 'Host A’s stack wraps the HTTP request in TCP, IP and Ethernet headers.', packets: [{ path: ['a4', 'a3', 'a2', 'a1'], label: 'wrapping', c: 'blue' }], hl: ['a4', 'a3', 'a2', 'a1'] },
      { caption: 'The frame crosses the cable to the router, which is Host A’s default gateway.', packets: [{ path: ['a1', 'r1'], label: 'frame', c: 'purple' }] },
      { caption: 'The router removes the Ethernet header and reads only the IP header. Routers work at the Internet layer.', packets: [{ path: ['r1', 'r2'], label: 'IP packet', c: 'amber' }], hl: ['r2'] },
      { caption: 'It looks up the destination, decrements the TTL, and builds a fresh frame for the next link.', packets: [{ path: ['r2', 'r1'], label: 'new frame', c: 'purple' }], set: { r2: 'TTL 64 → 63' }, hl: ['r1'] },
      { caption: 'The new frame crosses the next link to Host B.', packets: [{ path: ['r1', 'b1'], label: 'frame', c: 'purple' }] },
      { caption: 'Host B unwraps every layer and hands the request to the process listening on port 443.', packets: [{ path: ['b1', 'b2', 'b3', 'b4'], label: 'HTTP request', c: 'blue' }], hl: ['b4'] }
    ]
  }
});

NC.add({
  id: 'encapsulation', track: 'foundations', title: 'Encapsulation & PDUs', short: 'Encapsulation', layer: 'All layers', level: 'Beginner',
  aka: ['pdu', 'headers', 'mtu', 'mss', 'frame', 'packet', 'segment'],
  summary: 'Each layer wraps the data from the layer above in its own header. That is why a 1500-byte link carries only 1460 bytes of TCP payload.',
  prereqs: ['osi-model', 'tcp-ip-model'], related: ['ethernet', 'tcp', 'icmp', 'vpn'],
  what: `<p><b>Encapsulation</b> means each layer treats everything from the layer above as an opaque payload and prepends its own header (and sometimes a trailer). The result at each layer has a name, the <b>Protocol Data Unit (PDU)</b>: a <i>segment</i> (TCP) or <i>datagram</i> (UDP) at L4, a <i>packet</i> at L3, a <i>frame</i> at L2, and <i>bits</i> at L1.</p>`,
  how: `<p>Typical minimum header sizes for a TCP/IPv4 packet on Ethernet:</p>
<table><tr><th>Layer</th><th>Adds</th><th>Bytes</th></tr>
<tr><td>[[tcp|TCP]]</td><td>ports, sequence/ACK numbers, flags, window</td><td>20 (more with options)</td></tr>
<tr><td>[[ip-address|IPv4]]</td><td>source/destination IP, TTL, protocol</td><td>20 ([[ipv6|IPv6]]: 40)</td></tr>
<tr><td>[[ethernet|Ethernet]]</td><td>destination/source MAC, EtherType + FCS trailer</td><td>14 + 4</td></tr></table>
<p>The <b>MTU</b> (Maximum Transmission Unit) is the largest L3 packet a link carries. On standard Ethernet it is 1500 bytes. Subtract the IP and TCP headers and the largest TCP payload per segment, the <b>MSS</b>, is 1500 − 20 − 20 = <b>1460</b> bytes. Every tunnel ([[vpn|VPN]], VXLAN, GRE) adds another outer header and shrinks what is left. That is the root cause of many “small requests work, big ones hang” incidents.</p>`,
  analogy: 'Nested envelopes. Your letter goes in an envelope addressed to a department, that goes in a bigger envelope with a street address, and that goes in a shipping crate for one leg of the journey. Each handler opens only the envelope meant for them.',
  basic: { title: 'Find your MTU', html: `<pre><code>$ ip link show eth0 | grep -o 'mtu [0-9]*'
mtu 1500
# macOS: ifconfig en0 | grep mtu      Windows: netsh interface ipv4 show subinterfaces</code></pre>
<p>1500 means each IP packet on this link can be up to 1500 bytes, headers included.</p>` },
  intermediate: { title: 'Prove the path MTU with “don’t fragment” pings', html: `<p>An ICMP echo has 8 bytes of ICMP header and 20 bytes of IP header. 1472 + 8 + 20 = 1500.</p>
<pre><code># Linux: -M do sets Don't Fragment, -s sets the ICMP payload size
$ ping -c 1 -M do -s 1472 192.0.2.10    # fits in 1500 → reply
$ ping -c 1 -M do -s 1473 192.0.2.10
ping: local error: message too long, mtu=1500

# Through a WireGuard tunnel (typical MTU 1420), the largest payload that fits is 1392
$ ping -c 1 -M do -s 1392 10.0.5.20
# Windows: ping -f -l 1472 192.0.2.10</code></pre>
<p>If large transfers stall through a VPN or overlay network, find the real path MTU this way. Then lower the interface MTU or clamp the TCP MSS on the tunnel.</p>` },
  pitfalls: [
    'Blocking all ICMP. Path MTU discovery depends on ICMP “fragmentation needed” or “packet too big” messages. Without them, large packets vanish silently.',
    'Setting jumbo frames (MTU 9000) on only some devices in a path. Every hop must agree, or frames get dropped.'
  ],
  check: [
    { q: 'With an MTU of 1500, what is the maximum TCP payload per segment over IPv4 without options?', a: '1460 bytes: 1500 − 20 (IPv4) − 20 (TCP).' },
    { q: 'What is the PDU called at Layer 2?', a: 'A frame.' }
  ],
  refs: [
    { t: 'RFC 894: IP Datagrams over Ethernet', u: 'https://www.rfc-editor.org/rfc/rfc894' },
    { t: 'RFC 1191: Path MTU Discovery', u: 'https://www.rfc-editor.org/rfc/rfc1191' },
    { t: 'RFC 1122: Requirements for Internet Hosts', u: 'https://www.rfc-editor.org/rfc/rfc1122' }
  ],
  scene: {
    h: 340, intro: 'Watch the headers stack up on the way down, then come off again on the way up.',
    nodes: [
      { id: 'app', x: 400, y: 50, kind: 'bar', w: 600, label: 'Application', sub: '' },
      { id: 'tr', x: 400, y: 110, kind: 'bar', w: 600, label: 'Transport', sub: '' },
      { id: 'net', x: 400, y: 170, kind: 'bar', w: 600, label: 'Network', sub: '' },
      { id: 'link', x: 400, y: 230, kind: 'bar', w: 600, label: 'Data link', sub: '' },
      { id: 'phy', x: 400, y: 290, kind: 'bar', w: 600, label: 'Physical', sub: '' }
    ],
    links: [],
    steps: [
      { caption: 'The application produces data: an HTTP request.', set: { app: 'GET /index.html  (payload)' }, hl: ['app'] },
      { caption: 'Transport adds a TCP header (20 bytes minimum) with ports and sequence/ACK numbers. The unit is now a segment.', packets: [{ path: ['app', 'tr'], label: 'payload', c: 'blue' }], set: { app: 'GET /index.html  (payload)', tr: '[TCP 20B 51000→443] payload' }, hl: ['tr'] },
      { caption: 'Network adds a 20-byte IPv4 header with source and destination IP, TTL, and protocol = 6 (TCP). The unit is now a packet.', packets: [{ path: ['tr', 'net'], label: 'segment', c: 'green' }], set: { app: 'GET /index.html  (payload)', tr: '[TCP 20B 51000→443] payload', net: '[IPv4 20B] [TCP] payload' }, hl: ['net'] },
      { caption: 'Data link adds a 14-byte Ethernet header (MACs, EtherType 0x0800) and a 4-byte FCS checksum. The unit is now a frame.', packets: [{ path: ['net', 'link'], label: 'packet', c: 'amber' }], set: { app: 'GET /index.html  (payload)', tr: '[TCP 20B 51000→443] payload', net: '[IPv4 20B] [TCP] payload', link: '[Eth 14B] [IP][TCP] payload [FCS 4B]' }, hl: ['link'] },
      { caption: 'Physical transmits the frame as bits. The IP packet inside may be at most 1500 bytes (the MTU) on standard Ethernet.', packets: [{ path: ['link', 'phy'], label: 'frame', c: 'purple' }], set: { app: 'GET /index.html  (payload)', tr: '[TCP 20B 51000→443] payload', net: '[IPv4 20B] [TCP] payload', link: '[Eth 14B] [IP][TCP] payload [FCS 4B]', phy: '1011 0010 1100 …' }, hl: ['phy'] },
      { caption: 'The receiver peels headers off in reverse. Each layer reads only its own header and passes the rest up.', packets: [{ path: ['phy', 'link', 'net', 'tr', 'app'], label: 'decapsulate', c: 'teal' }], hl: ['app'] }
    ]
  }
});

NC.add({
  id: 'ethernet', track: 'link', title: 'Ethernet', short: 'Ethernet', layer: 'Layers 1–2', level: 'Beginner',
  aka: ['802.3', 'frame', 'cat6', 'fcs', 'duplex', 'lan'],
  summary: 'The dominant wired LAN technology (IEEE 802.3). It defines the cables and signals, and the frame format that carries almost every packet in a building or data center.',
  prereqs: ['encapsulation'], related: ['mac-address', 'switch', 'wifi', 'vlan'],
  what: `<p><b>Ethernet</b> covers both Layer 1 (cables, connectors, signalling at 1, 10, 25, 100, 400 Gb/s and beyond) and Layer 2 (the frame format and addressing). A frame looks like this:</p>
<table><tr><th>Field</th><th>Size</th><th>Purpose</th></tr>
<tr><td>Destination MAC</td><td>6 B</td><td>Who should receive it ([[mac-address]])</td></tr>
<tr><td>Source MAC</td><td>6 B</td><td>Who sent it</td></tr>
<tr><td>EtherType</td><td>2 B</td><td>What’s inside: 0x0800 IPv4, 0x86DD IPv6, 0x0806 [[arp|ARP]]</td></tr>
<tr><td>Payload</td><td>46–1500 B</td><td>Usually an IP packet</td></tr>
<tr><td>FCS</td><td>4 B</td><td>CRC-32 checksum to detect corruption</td></tr></table>`,
  how: `<p>Early Ethernet was a shared bus. Every device heard every frame, and collisions were handled with CSMA/CD. Modern Ethernet is <b>switched and full-duplex</b>: each device has its own cable to a [[switch]], can send and receive at the same time, and collisions don’t happen.</p>
<p>Receivers recompute the CRC and compare it with the FCS. A mismatched frame is <b>discarded silently</b>. Ethernet does not retransmit. Reliability is [[tcp|TCP]]’s job further up.</p>`,
  analogy: 'Ethernet is the road system and its standard shipping container. Everyone agrees on the container’s shape, the label position and the tamper seal (the FCS). Trucks of any speed can carry it.',
  basic: { title: 'Inspect your NIC', html: `<pre><code>$ ip link show eth0
2: eth0: &lt;BROADCAST,MULTICAST,UP,LOWER_UP&gt; mtu 1500 qdisc fq_codel state UP ...
    link/ether 3c:22:fb:12:34:56 brd ff:ff:ff:ff:ff:ff

$ sudo ethtool eth0 | grep -E 'Speed|Duplex|Link detected'
	Speed: 1000Mb/s
	Duplex: Full
	Link detected: yes</code></pre>
<p><code>LOWER_UP</code> and <code>Link detected: yes</code> mean the physical link works. <code>link/ether</code> is your MAC address.</p>` },
  intermediate: { title: 'Diagnose a bad cable or port from error counters', html: `<pre><code>$ ip -s link show eth0          # RX/TX errors and drops
$ sudo ethtool -S eth0 | grep -iE 'crc|err|drop'
     rx_crc_errors: 1843          # frames that failed the FCS check</code></pre>
<p>A rising <code>rx_crc_errors</code> count means corrupted frames are arriving, usually from a damaged cable, a dirty fiber connector or a failing transceiver. Applications see this as slowness, because TCP keeps retransmitting what Ethernet dropped. Also check that speed and duplex match on both ends. A half/full duplex mismatch causes late collisions and terrible throughput.</p>` },
  pitfalls: [
    'Assuming bad cabling causes clean failures. More often it causes intermittent loss that looks like an application bug.',
    'Mixing MTUs (1500 vs 9000 jumbo) inside one Layer-2 domain.'
  ],
  check: [
    { q: 'What happens to a frame whose FCS doesn’t match?', a: 'It is dropped silently. Ethernet has no retransmission; TCP recovers the loss.' },
    { q: 'What does EtherType 0x0806 indicate?', a: 'The payload is an ARP message.' }
  ],
  refs: [
    { t: 'IEEE 802.3 Ethernet Working Group', u: 'https://www.ieee802.org/3/' },
    { t: 'RFC 894: IP over Ethernet', u: 'https://www.rfc-editor.org/rfc/rfc894' },
    { t: 'IANA: IEEE 802 Numbers (EtherTypes)', u: 'https://www.iana.org/assignments/ieee-802-numbers/ieee-802-numbers.xhtml' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'a', x: 120, y: 150, icon: 'pc', label: 'Host A', sub: 'aa:aa:aa:00:00:01' },
      { id: 'sw', x: 400, y: 150, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'b', x: 680, y: 150, icon: 'server', label: 'Host B', sub: 'bb:bb:bb:00:00:02' }
    ],
    links: [['a', 'sw', { label: 'Cat6 · 1 Gb/s full duplex' }], ['sw', 'b', { label: 'Cat6 · 1 Gb/s' }]],
    steps: [
      { caption: 'Host A builds a frame: destination MAC = B, source MAC = A, EtherType = IPv4, the payload, and a CRC-32 FCS.', packets: [{ path: ['a', 'sw'], label: 'dst B | src A | IPv4 | data | FCS', c: 'blue' }], hl: ['a'] },
      { caption: 'The switch reads the destination MAC and forwards the frame out of the port where B is connected.', packets: [{ path: ['sw', 'b'], label: 'dst B | src A | IPv4 | data | FCS', c: 'blue' }], hl: ['sw'] },
      { caption: 'B recomputes the CRC and compares it with the FCS. They match, so the payload goes up to IP.', hl: ['b'], set: { b: 'FCS ok ✓' } },
      { caption: 'Electrical noise corrupts a second frame. It fails the FCS check and is dropped silently. TCP will notice and resend.', packets: [{ path: ['a', 'sw'], label: 'corrupted frame', c: 'red', drop: true }], set: { b: 'FCS ok ✓', sw: 'rx_crc_errors +1' } }
    ]
  }
});

NC.add({
  id: 'wifi', track: 'link', title: 'Wi-Fi', short: 'Wi-Fi', layer: 'Layers 1–2', level: 'Beginner',
  aka: ['802.11', 'wireless', 'wlan', 'ssid', 'wpa2', 'wpa3', 'access point'],
  summary: 'Wireless LAN (IEEE 802.11). Radios share the air, so an access point bridges wireless clients onto the wired network.',
  prereqs: ['ethernet'], related: ['mac-address', 'dhcp', 'switch'],
  what: `<p><b>Wi-Fi</b> is the IEEE 802.11 family. An <b>access point (AP)</b> broadcasts a network name (<b>SSID</b>) and bridges wireless frames onto [[ethernet|Ethernet]]. It runs in the 2.4, 5 and 6 GHz bands. Generations you’ll see on spec sheets: Wi-Fi 4 = 802.11n, Wi-Fi 5 = 802.11ac, Wi-Fi 6/6E = 802.11ax (6E adds 6 GHz), Wi-Fi 7 = 802.11be.</p>`,
  how: `<p>Unlike switched Ethernet, the air is a <b>shared, half-duplex medium</b>. Devices use CSMA/CA: they listen before talking and back off randomly to avoid collisions. Every client on a channel shares the airtime, so one slow, distant client slows everyone down.</p>
<p>Joining a network goes like this:</p>
<ol><li>The AP sends <b>beacons</b> (about 10 per second) advertising the SSID and its capabilities.</li><li>The client authenticates and <b>associates</b>.</li><li>WPA2/WPA3 runs a <b>4-way handshake</b> to derive per-session encryption keys. WPA3 first runs SAE, which resists offline password guessing. The passphrase itself never goes over the air.</li><li>The client now has an encrypted Layer-2 link and gets an IP address with [[dhcp|DHCP]].</li></ol>`,
  analogy: 'A meeting room with one microphone. Everyone can hear everyone, only one person talks at a time, and someone mumbling slowly from the back holds up the whole room.',
  basic: { title: 'See nearby networks, channels and signal', html: `<pre><code># Linux (NetworkManager)
$ nmcli -f SSID,CHAN,SIGNAL,SECURITY dev wifi list
SSID       CHAN  SIGNAL  SECURITY
HomeNet    36    82      WPA3
Neighbor   6     40      WPA2

# Windows
netsh wlan show interfaces
# macOS
system_profiler SPAirPortDataType</code></pre>
<p>A higher signal is better. Above about 70% is comfortable. Below about 40% expect retries and lower speeds.</p>` },
  intermediate: { title: 'Plan channels to avoid self-interference', html: `<ul><li><b>2.4 GHz</b>: only channels <b>1, 6 and 11</b> don’t overlap in most regions. Neighbouring APs should use different ones.</li>
<li><b>5 / 6 GHz</b>: many more non-overlapping 20 MHz channels, shorter range, less interference. Prefer them for performance.</li>
<li>Wider channels (80/160 MHz) give more speed per client but fewer independent channels. In dense offices, narrower channels often give better total throughput.</li>
<li>Roaming between APs is driven by the client. 802.11r (fast transition) and 802.11k/v help clients move without dropping calls.</li></ul>` },
  pitfalls: [
    'Adding more APs on the same channel, which increases contention instead of capacity.',
    'Judging Wi-Fi by signal bars alone. Retry rate and airtime use matter more.',
    'Using WPA2 with a weak passphrase. Captured handshakes can be cracked offline. Prefer WPA3.'
  ],
  check: [
    { q: 'Why is Wi-Fi described as half-duplex and shared?', a: 'All stations on a channel share the same radio medium and only one can transmit at a time, so they take turns using CSMA/CA.' },
    { q: 'Which 2.4 GHz channels don’t overlap?', a: '1, 6 and 11 (in most regulatory domains).' }
  ],
  refs: [
    { t: 'IEEE 802.11 Wireless LAN Working Group', u: 'https://www.ieee802.org/11/' },
    { t: 'Wi-Fi Alliance', u: 'https://www.wi-fi.org/' }
  ],
  scene: {
    h: 330,
    nodes: [
      { id: 'phone', x: 110, y: 80, icon: 'phone', label: 'Phone', sub: 'joined' },
      { id: 'lap', x: 110, y: 230, icon: 'laptop', label: 'Laptop', sub: 'not joined' },
      { id: 'ap', x: 390, y: 155, icon: 'ap', label: 'Access point', sub: 'SSID HomeNet · ch 36' },
      { id: 'rtr', x: 670, y: 155, icon: 'router', label: 'Router', sub: 'DHCP server' }
    ],
    links: [['phone', 'ap', { dashed: true }], ['lap', 'ap', { dashed: true, label: '5 GHz radio' }], ['ap', 'rtr', { label: 'Ethernet' }]],
    steps: [
      { caption: 'The AP broadcasts beacons about 10 times per second, advertising its SSID, channel and security type.', packets: [{ path: ['ap', 'lap'], label: 'Beacon: HomeNet', c: 'teal' }, { path: ['ap', 'phone'], label: 'Beacon: HomeNet', c: 'teal' }], hl: ['ap'] },
      { caption: 'The laptop picks HomeNet, then authenticates and sends an association request.', packets: [{ path: ['lap', 'ap'], label: 'Auth + Assoc Request', c: 'blue' }] },
      { caption: 'The AP accepts the association.', packets: [{ path: ['ap', 'lap'], label: 'Assoc Response', c: 'blue' }], set: { lap: 'associated' } },
      { caption: 'The 4-way handshake (after SAE on WPA3) derives fresh encryption keys. The password itself is never sent over the air.', packets: [{ path: ['ap', 'lap'], label: 'EAPOL 1 & 3', c: 'purple' }, { path: ['lap', 'ap'], label: 'EAPOL 2 & 4', c: 'purple' }], set: { lap: 'encrypted link' } },
      { caption: 'With a secure Layer-2 link, the laptop asks for an IP address with DHCP. The AP just bridges the frames.', packets: [{ path: ['lap', 'ap', 'rtr'], label: 'DHCP Discover', c: 'amber' }], set: { lap: 'encrypted link' } },
      { caption: 'The router’s DHCP server replies, and the laptop is online.', packets: [{ path: ['rtr', 'ap', 'lap'], label: 'DHCP Offer/Ack', c: 'green' }], set: { lap: '192.168.1.23' }, hl: ['lap'] }
    ]
  }
});

NC.add({
  id: 'mac-address', track: 'link', title: 'MAC Address', short: 'MAC address', layer: 'Layer 2 · Data link', level: 'Beginner',
  aka: ['hardware address', 'physical address', 'oui', 'eui-48', 'mac'],
  summary: 'A 48-bit hardware address that identifies a network interface on its local link. It changes at every router hop, while the IP address stays the same.',
  prereqs: ['ethernet'], related: ['arp', 'switch', 'ip-address', 'router'],
  what: `<p>A <b>MAC (Media Access Control) address</b> is a 48-bit identifier written as six hex pairs, for example <code>3c:22:fb:12:34:56</code>. The first three bytes are usually the <b>OUI</b>, the vendor ID assigned by the IEEE. The last three are assigned by the vendor. <code>ff:ff:ff:ff:ff:ff</code> is the <b>broadcast</b> address, which every device on the link accepts.</p>`,
  how: `<p>MAC addresses only matter <b>on one link</b>. When a packet crosses a [[router]], the router discards the old Ethernet header and writes a new one with its own MAC as the source and the next hop’s MAC as the destination. The IP addresses inside stay the same end to end, unless [[nat|NAT]] rewrites them.</p>
<p>So: <b>IP answers “who is the final destination?”, and MAC answers “who is the next hop on this wire?”</b> [[arp|ARP]] connects the two.</p>
<p>Two bits in the first byte have special meanings. The lowest bit set means a <i>multicast</i> address. The second-lowest bit set means <i>locally administered</i>, not burned in. Phones and laptops now often use <b>randomised, locally administered MACs</b> per network for privacy.</p>`,
  analogy: 'An IP address is the final delivery address on a parcel. A MAC address is the name of the person you hand it to for the next leg: the driver, then the depot clerk, then the next driver.',
  basic: { title: 'Find your MAC address', html: `<pre><code># Linux
$ ip link show | grep link/ether
    link/ether 3c:22:fb:12:34:56 brd ff:ff:ff:ff:ff:ff
# macOS
$ ifconfig en0 | grep ether
# Windows
&gt; getmac /v</code></pre>
<p>Look up the first three bytes (<code>3c:22:fb</code>) in the IEEE registry to see who made the NIC.</p>` },
  intermediate: { title: 'Read the special bits', html: `<p>Check the second hex digit of the first byte:</p>
<ul><li>If it is <b>2, 6, A or E</b>, the address is <b>locally administered</b>: randomised, virtual (VMs, containers) or set by hand. Example: <code>02:42:ac:11:00:02</code> is a Docker container NIC.</li>
<li>If the first byte is odd, it is a <b>multicast</b> group. <code>01:00:5e:…</code> carries IPv4 multicast and <code>33:33:…</code> carries IPv6 multicast.</li></ul>
<pre><code># Give an interface a locally administered MAC (Linux)
$ sudo ip link set dev eth1 address 02:00:00:aa:bb:cc</code></pre>
<p>In the cloud, the platform assigns NIC MACs and usually ignores spoofed ones. Don’t build security on MAC addresses: they are trivial to change.</p>` },
  pitfalls: [
    'Using MAC filtering as security. Anyone can clone an allowed MAC.',
    'Expecting to see a remote server’s MAC address. You only ever see the MAC of the next hop, usually your gateway.',
    'DHCP reservations “breaking” on phones, because the phone uses a random MAC per SSID.'
  ],
  check: [
    { q: 'A packet travels PC → router → server. Which fields change at the router?', a: 'The source and destination MACs (and the TTL). The source and destination IPs stay the same unless NAT is applied.' },
    { q: 'Is 02:42:ac:11:00:02 a burned-in vendor address?', a: 'No. The second hex digit is 2, which means locally administered. It is typical of Docker.' }
  ],
  refs: [
    { t: 'IEEE Registration Authority (OUI lookup)', u: 'https://standards.ieee.org/products-programs/regauth/' },
    { t: 'RFC 7042: IANA considerations for IEEE 802 parameters', u: 'https://www.rfc-editor.org/rfc/rfc7042' }
  ],
  scene: {
    h: 320,
    zones: [{ x: 20, y: 60, w: 300, h: 200, label: 'Link 1 · 10.0.1.0/24', c: 'blue' }, { x: 480, y: 60, w: 300, h: 200, label: 'Link 2 · 10.0.2.0/24', c: 'green' }],
    nodes: [
      { id: 'pc', x: 110, y: 160, icon: 'pc', label: 'PC 10.0.1.42', sub: 'MAC aa:01' },
      { id: 'r', x: 400, y: 160, icon: 'router', label: 'Router', sub: 'rr:01 | rr:02' },
      { id: 'srv', x: 690, y: 160, icon: 'server', label: 'Server 10.0.2.9', sub: 'MAC ss:09' }
    ],
    links: [['pc', 'r'], ['r', 'srv']],
    steps: [
      { caption: 'Hop 1: the frame is addressed to the router’s MAC (rr:01), while the IP packet inside is addressed to the final server.', packets: [{ path: ['pc', 'r'], label: 'MAC aa:01→rr:01 | IP .1.42→.2.9', c: 'blue' }], hl: ['pc'] },
      { caption: 'The router removes the old Ethernet header. MAC addresses only matter within one link.', hl: ['r'], set: { r: 'strip L2, keep IP' } },
      { caption: 'Hop 2: new MACs (rr:02 → ss:09), same IPs. The router found ss:09 with ARP.', packets: [{ path: ['r', 'srv'], label: 'MAC rr:02→ss:09 | IP .1.42→.2.9', c: 'green' }], hl: ['srv'] },
      { caption: 'The reply works the same way in reverse. The server only ever sees the router’s MAC, never the PC’s.', packets: [{ path: ['srv', 'r', 'pc'], label: 'reply', c: 'teal' }] }
    ]
  }
});

NC.add({
  id: 'switch', track: 'link', title: 'Switch', short: 'Switch', layer: 'Layer 2 · Data link', level: 'Beginner',
  aka: ['bridge', 'mac table', 'cam table', 'stp', 'spanning tree', 'flooding'],
  summary: 'A Layer-2 device that learns which MAC address lives on which port and forwards each frame only where it needs to go.',
  prereqs: ['ethernet', 'mac-address'], related: ['vlan', 'arp', 'router'],
  what: `<p>A <b>switch</b> (formally, a multi-port <i>bridge</i>) connects devices in a LAN. Unlike an old hub, which repeated every bit to every port, a switch keeps a <b>MAC address table</b> (also called the CAM table) and forwards each frame only out of the port where the destination lives.</p>`,
  how: `<p>A switch follows three rules for every frame:</p>
<ol><li><b>Learn</b>: record the frame’s <i>source</i> MAC against the port it arrived on.</li>
<li><b>Forward</b>: if the <i>destination</i> MAC is in the table, send the frame only out of that port.</li>
<li><b>Flood</b>: if the destination is unknown, or is the broadcast address, send it out of every port except the one it came in on.</li></ol>
<p>Entries age out (300 seconds by default in IEEE 802.1D), so the table follows devices that move. All ports in one switch, or one [[vlan|VLAN]], form a single <b>broadcast domain</b>. Only a [[router]] separates broadcast domains.</p>
<p>Redundant cables between switches would create loops where broadcasts circulate forever (a broadcast storm). The <b>Spanning Tree Protocol</b> (STP/RSTP) blocks redundant paths until they are needed.</p>`,
  analogy: 'A mailroom clerk who starts with no directory. When an envelope arrives, the clerk notes which desk it came from. When asked to deliver to an unknown person, the clerk shouts to the whole office once. After that, the clerk walks straight to the right desk.',
  basic: { title: 'Look at a MAC table', html: `<pre><code># Linux bridge (also used by Docker, KVM and others)
$ bridge fdb show br br0 | head
aa:aa:aa:00:00:01 dev veth1 master br0
bb:bb:bb:00:00:02 dev veth2 master br0

# Cisco-style switch
switch# show mac address-table
Vlan  Mac Address       Type     Ports
  10  aaaa.aa00.0001    DYNAMIC  Gi0/1
  10  bbbb.bb00.0002    DYNAMIC  Gi0/2</code></pre>` },
  intermediate: { title: 'Loops, storms and spanning tree', html: `<p>Connect two switches with two cables and disable STP. One broadcast (an [[arp|ARP]] request, say) loops forever, multiplying at each pass. Within seconds the links are saturated and the MAC tables flap. STP elects a root bridge and blocks one of the ports:</p>
<pre><code>switch# show spanning-tree vlan 10
  Root ID    Priority 24586 ...
Interface  Role Sts
Gi0/23     Root FWD
Gi0/24     Altn BLK      &lt;- redundant link held in reserve</code></pre>
<p>Hardening tips: enable BPDU Guard on access ports so a user can’t plug in a rogue switch, and port security to limit the MAC addresses per port (this defends against MAC-flooding attacks that turn a switch into a hub).</p>` },
  pitfalls: [
    'Thinking a switch stops broadcasts. It floods them to every port in the VLAN.',
    'Disabling STP “because it’s slow” and later creating a loop by accident.'
  ],
  check: [
    { q: 'What does a switch do with a frame for an unknown destination MAC?', a: 'It floods the frame out of every port (in that VLAN) except the one it arrived on.' },
    { q: 'Which part of a frame does the switch learn from?', a: 'The source MAC, which it maps to the ingress port.' }
  ],
  refs: [
    { t: 'IEEE 802.1 Working Group (bridging, STP, VLANs)', u: 'https://www.ieee802.org/1/' }
  ],
  scene: {
    h: 380,
    nodes: [
      { id: 'sw', x: 400, y: 170, icon: 'switch', label: 'Switch', sub: 'MAC table: empty' },
      { id: 'a', x: 130, y: 80, icon: 'pc', label: 'Host A', sub: 'port 1' },
      { id: 'b', x: 670, y: 80, icon: 'pc', label: 'Host B', sub: 'port 2' },
      { id: 'c', x: 400, y: 300, icon: 'pc', label: 'Host C', sub: 'port 3' }
    ],
    links: [['a', 'sw', { label: 'port 1' }], ['sw', 'b', { label: 'port 2' }], ['sw', 'c', { label: 'port 3' }]],
    steps: [
      { caption: 'A sends a frame to B. The switch learns that MAC A lives on port 1.', packets: [{ path: ['a', 'sw'], label: 'A → B', c: 'blue' }], set: { sw: 'A=p1' }, hl: ['sw'] },
      { caption: 'B is unknown, so the switch floods the frame to every other port. C’s NIC sees it isn’t addressed to C and discards it.', packets: [{ path: ['sw', 'b'], label: 'A → B', c: 'blue' }, { path: ['sw', 'c'], label: 'A → B', c: 'blue', drop: true }], set: { sw: 'A=p1' } },
      { caption: 'B replies. The switch learns that B is on port 2…', packets: [{ path: ['b', 'sw'], label: 'B → A', c: 'green' }], set: { sw: 'A=p1  B=p2' }, hl: ['sw'] },
      { caption: '…and forwards the reply only to port 1, because it already knows where A is.', packets: [{ path: ['sw', 'a'], label: 'B → A', c: 'green' }], set: { sw: 'A=p1  B=p2' } },
      { caption: 'From now on, A↔B traffic goes straight between their ports. C never sees it.', packets: [{ path: ['a', 'sw', 'b'], label: 'A → B', c: 'blue' }], set: { sw: 'A=p1  B=p2' } },
      { caption: 'Table entries age out (300 s by default) so the table keeps up with devices that move or leave.', hl: ['sw'], set: { sw: 'A=p1  B=p2  (aging)' } }
    ]
  }
});

NC.add({
  id: 'arp', track: 'link', title: 'ARP', short: 'ARP', layer: 'Layers 2–3 glue', level: 'Beginner',
  aka: ['address resolution protocol', 'neighbor', 'ndp', 'gratuitous arp', 'arp cache'],
  summary: 'Address Resolution Protocol: on the local link, “who has IP 192.168.1.1? Tell me your MAC.”',
  prereqs: ['mac-address', 'switch'], related: ['ip-address', 'default-gateway', 'ipv6', 'static-ip'],
  what: `<p>To send an IPv4 packet on Ethernet, a host needs the destination’s [[mac-address|MAC address]], but usually only knows its IP. <b>ARP</b> (RFC 826) fills the gap. The host broadcasts a request, the owner of the IP replies, and the result is cached for a while.</p>
<p>[[ipv6|IPv6]] doesn’t use ARP. Neighbor Discovery (NDP) does the same job with ICMPv6 multicast.</p>`,
  how: `<ol><li>The host checks its ARP cache. On a miss, it broadcasts <i>“Who has 192.168.1.1? Tell 192.168.1.42”</i> to <code>ff:ff:ff:ff:ff:ff</code>.</li>
<li>The [[switch]] floods the broadcast, and every host on the LAN reads it.</li>
<li>Only the owner replies, by unicast: <i>“192.168.1.1 is at 11:22:33:44:55:66”</i>.</li>
<li>Both sides cache the mapping, and the original packet goes out.</li></ol>
<p>Crucially, hosts only ARP for addresses <b>in their own subnet</b>. For anything remote, the host ARPs for its [[default-gateway|default gateway]] instead. That is why a wrong gateway IP shows up as “incomplete” ARP entries.</p>`,
  analogy: 'Calling out in a crowded room: “Who here is Priya? Raise your hand!” Then you remember where she sits for the next hour.',
  basic: { title: 'See your ARP (neighbor) cache', html: `<pre><code>$ ip neigh
192.168.1.1  dev eth0 lladdr 11:22:33:44:55:66 REACHABLE
192.168.1.7  dev eth0 lladdr 3c:22:fb:aa:bb:cc STALE
# Windows / macOS
&gt; arp -a</code></pre>
<p><code>REACHABLE</code> means recently confirmed. <code>STALE</code> means it will be re-checked on next use. <code>FAILED</code> or <code>INCOMPLETE</code> means nobody answered.</p>` },
  intermediate: { title: 'Debug a host that can’t reach its gateway', html: `<pre><code># Force a fresh lookup and watch it on the wire
$ sudo ip neigh flush dev eth0
$ sudo tcpdump -i eth0 -nn arp &amp;
$ ping -c1 192.168.1.1
ARP, Request who-has 192.168.1.1 tell 192.168.1.42, length 28
ARP, Reply 192.168.1.1 is-at 11:22:33:44:55:66, length 46

# Probe a specific IP directly
$ sudo arping -c 3 -I eth0 192.168.1.1</code></pre>
<p>Requests with no replies point to a wrong VLAN, a cable fault, or a gateway that is down. Two different MACs replying for one IP means an IP conflict, or <b>ARP spoofing</b>, a man-in-the-middle attack. Switches defend against spoofing with Dynamic ARP Inspection.</p>` },
  pitfalls: [
    'Expecting to ARP for a remote server. Hosts ARP for the gateway, not for off-subnet IPs.',
    'Stale ARP caches after swapping hardware behind the same IP. Gratuitous ARP announcements (or waiting for the cache to time out) fix this.'
  ],
  check: [
    { q: 'Is an ARP request broadcast or unicast? What about the reply?', a: 'The request is broadcast to ff:ff:ff:ff:ff:ff. The reply is normally unicast back to the requester.' },
    { q: 'Your PC wants to reach 8.8.8.8. Whose MAC does it ARP for?', a: 'Its default gateway’s, because 8.8.8.8 is outside the local subnet.' }
  ],
  refs: [
    { t: 'RFC 826: Address Resolution Protocol', u: 'https://www.rfc-editor.org/rfc/rfc826' },
    { t: 'RFC 5227: IPv4 Address Conflict Detection', u: 'https://www.rfc-editor.org/rfc/rfc5227' },
    { t: 'RFC 4861: Neighbor Discovery for IPv6', u: 'https://www.rfc-editor.org/rfc/rfc4861' }
  ],
  scene: {
    h: 360,
    nodes: [
      { id: 'pc', x: 120, y: 170, icon: 'pc', label: 'PC 192.168.1.42', sub: 'ARP cache: empty' },
      { id: 'sw', x: 400, y: 170, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'gw', x: 680, y: 80, icon: 'router', label: 'Router 192.168.1.1', sub: 'MAC 11:22:…:66' },
      { id: 'pc2', x: 680, y: 270, icon: 'pc', label: 'PC 192.168.1.7', sub: '' }
    ],
    links: [['pc', 'sw'], ['sw', 'gw'], ['sw', 'pc2']],
    steps: [
      { caption: 'The PC needs to send to 192.168.1.1 but only knows its IP. It broadcasts an ARP request to ff:ff:ff:ff:ff:ff.', packets: [{ path: ['pc', 'sw'], label: 'Who has .1? Tell .42', c: 'amber' }], hl: ['pc'] },
      { caption: 'The switch floods the broadcast. Every host reads it, but only the owner of .1 answers. The other PC ignores it.', packets: [{ path: ['sw', 'gw'], label: 'Who has .1?', c: 'amber' }, { path: ['sw', 'pc2'], label: 'Who has .1?', c: 'amber', drop: true }] },
      { caption: 'The router replies by unicast with its MAC.', packets: [{ path: ['gw', 'sw', 'pc'], label: '.1 is at 11:22:…:66', c: 'green' }], hl: ['gw'] },
      { caption: 'The PC caches the mapping for future packets.', set: { pc: 'cache: .1 → 11:22:…:66' }, hl: ['pc'] },
      { caption: 'Now the PC can address the frame to the right MAC and send its IP traffic.', packets: [{ path: ['pc', 'sw', 'gw'], label: 'IP packet', c: 'blue' }], set: { pc: 'cache: .1 → 11:22:…:66' } }
    ]
  }
});

NC.add({
  id: 'vlan', track: 'link', title: 'VLAN', short: 'VLAN', layer: 'Layer 2 · Data link', level: 'Intermediate',
  aka: ['802.1q', 'trunk', 'access port', 'tagging', 'segmentation', 'router on a stick'],
  summary: 'Virtual LANs split one physical switch into several isolated Layer-2 networks. Traffic between them has to go through a router.',
  prereqs: ['switch'], related: ['subnet', 'router', 'firewall'],
  what: `<p>A <b>VLAN</b> is a separate broadcast domain on shared switch hardware. Ports in VLAN 10 can’t talk to ports in VLAN 20 at Layer 2. It is as if they were on different physical switches. Typical uses are separating staff, guests, phones and servers. Each VLAN normally maps to its own IP [[subnet]].</p>`,
  how: `<ul><li><b>Access port</b>: belongs to one VLAN. The device attached to it doesn’t know VLANs exist.</li>
<li><b>Trunk port</b>: carries many VLANs between switches or to a router. Each frame gets a 4-byte <b>IEEE 802.1Q tag</b> containing a 12-bit VLAN ID. IDs 1–4094 are usable; 0 and 4095 are reserved.</li>
<li><b>Native VLAN</b>: the one VLAN whose frames cross a trunk untagged.</li></ul>
<p>To go <b>between</b> VLANs you need Layer 3: a [[router]] with one sub-interface per VLAN (“router on a stick”) or a Layer-3 switch. That routing point is also where you apply [[firewall]] rules between segments.</p>`,
  analogy: 'One office building, several companies. Each company has its own floor and its own announcements. Visiting another company means going through reception (the router), where security can check your badge.',
  basic: { title: 'Create a VLAN interface on Linux', html: `<pre><code># Tag traffic on eth0 with VLAN 10
$ sudo ip link add link eth0 name eth0.10 type vlan id 10
$ sudo ip addr add 192.168.10.5/24 dev eth0.10
$ sudo ip link set eth0.10 up
$ cat /proc/net/vlan/config</code></pre>
<p>The switch port that eth0 connects to must be a trunk that allows VLAN 10.</p>` },
  intermediate: { title: 'Access and trunk ports on a switch', html: `<pre><code>! Cisco IOS-style
interface Gi0/1
 switchport mode access
 switchport access vlan 10        ! staff PC
interface Gi0/2
 switchport mode access
 switchport access vlan 20        ! guest AP
interface Gi0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20   ! up to the router / firewall</code></pre>
<p>Cloud equivalent: you don’t configure VLANs in AWS or Azure. Isolation comes from VPC/VNet <b>subnets</b> plus route tables and security groups. The idea is the same: separate segments, with controlled routing between them.</p>` },
  pitfalls: [
    'Forgetting to allow a VLAN on the trunk. Hosts get no DHCP address, and the cause isn’t visible from the host.',
    'Native VLAN mismatches between two switches, which silently merge two VLANs.',
    'Treating VLANs as a security boundary without filtering between them at Layer 3.'
  ],
  check: [
    { q: 'How do two hosts in different VLANs communicate?', a: 'Through a Layer-3 device (a router or L3 switch) that routes between the VLANs’ subnets.' },
    { q: 'How many bits is a VLAN ID?', a: '12 bits, giving IDs 0–4095. 1–4094 are usable.' }
  ],
  refs: [
    { t: 'IEEE 802.1 Working Group (802.1Q VLAN bridging)', u: 'https://www.ieee802.org/1/' }
  ],
  scene: {
    h: 370,
    zones: [{ x: 30, y: 105, w: 220, h: 245, label: 'VLAN 10 · 192.168.10.0/24', c: 'blue' }, { x: 555, y: 150, w: 220, h: 150, label: 'VLAN 20 · 192.168.20.0/24', c: 'amber' }],
    nodes: [
      { id: 'r', x: 400, y: 60, icon: 'router', label: 'Router', sub: 'gw .10.1 / .20.1' },
      { id: 'sw', x: 400, y: 215, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'a', x: 140, y: 160, icon: 'pc', label: 'Host A', sub: 'VLAN 10' },
      { id: 'b', x: 140, y: 280, icon: 'pc', label: 'Host B', sub: 'VLAN 10' },
      { id: 'c', x: 665, y: 215, icon: 'pc', label: 'Host C', sub: 'VLAN 20' }
    ],
    links: [['r', 'sw', { label: 'trunk 802.1Q' }], ['a', 'sw'], ['b', 'sw'], ['c', 'sw']],
    steps: [
      { caption: 'A sends a broadcast. The switch floods it only to VLAN 10 ports, so B gets it and C never does.', packets: [{ path: ['a', 'sw', 'b'], label: 'broadcast', c: 'amber' }], hl: ['a', 'b'] },
      { caption: 'To reach C (VLAN 20), A sends to its gateway. The switch carries the frame up the trunk with an 802.1Q tag: VLAN 10.', packets: [{ path: ['a', 'sw', 'r'], label: 'tag 10 → C', c: 'blue' }], hl: ['r'] },
      { caption: 'The router routes between the two subnets, which is where a firewall policy would apply, and sends the frame back down tagged VLAN 20.', packets: [{ path: ['r', 'sw'], label: 'tag 20 → C', c: 'purple' }], hl: ['r'] },
      { caption: 'The switch removes the tag and delivers the frame to C on its access port.', packets: [{ path: ['sw', 'c'], label: 'untagged', c: 'purple' }], hl: ['c'] }
    ]
  }
});
