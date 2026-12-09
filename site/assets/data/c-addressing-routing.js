/* Tracks: addressing, routing. */

NC.add({
  id: 'ip-address', track: 'addressing', title: 'IP Address (IPv4)', short: 'IP address', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['ipv4', 'public ip', 'private ip', 'rfc 1918', 'address'],
  summary: 'A 32-bit logical address that identifies an interface across networks. It has a network part and a host part, and routers forward on it.',
  prereqs: ['tcp-ip-model', 'mac-address'], related: ['subnet', 'ipv6', 'nat', 'router', 'dhcp'],
  what: `<p>An <b>IPv4 address</b> is 32 bits, written as four decimal octets: <code>192.168.1.42</code>. Unlike a [[mac-address|MAC address]], it is <b>logical and hierarchical</b>. The leading bits identify the network (the prefix) and the rest identify the host. That hierarchy is what lets [[router|routers]] summarise millions of hosts into a few routes.</p>
<table><tr><th>Range</th><th>Meaning</th></tr>
<tr><td>10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16</td><td><b>Private</b> (RFC 1918). Not routed on the internet, so they need [[nat|NAT]].</td></tr>
<tr><td>127.0.0.0/8</td><td>Loopback (your own machine)</td></tr>
<tr><td>169.254.0.0/16</td><td>Link-local. Self-assigned when [[dhcp|DHCP]] fails.</td></tr>
<tr><td>100.64.0.0/10</td><td>Carrier-grade NAT (ISP side)</td></tr>
<tr><td>192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24</td><td>Documentation only (used on this site)</td></tr>
<tr><td>224.0.0.0/4</td><td>Multicast</td></tr></table>`,
  how: `<p>The [[subnet]] prefix (for example <code>/24</code>) says how many leading bits are the network. Before sending, a host asks one question: <b>is the destination in my subnet?</b> If yes, it delivers directly using [[arp|ARP]]. If not, it sends the packet to its [[default-gateway|default gateway]]. Every router along the path makes its own decision using only the destination IP.</p>
<p>IPv4 has only about 4.3 billion addresses, and they ran out years ago. Private ranges plus [[nat|NAT]] stretch the supply. [[ipv6|IPv6]] is the long-term fix.</p>`,
  analogy: 'A postal address: country/city/street is the network part, the house number is the host part. Sorting centres only read as much of the address as they need.',
  basic: { title: 'Find your private and public IP', html: `<pre><code>$ ip -4 addr show eth0 | grep inet
    inet 192.168.1.42/24 brd 192.168.1.255 scope global dynamic eth0
# Windows: ipconfig      macOS: ipconfig getifaddr en0

$ curl -4 https://ifconfig.me
198.51.100.7          # the public address your router's NAT uses</code></pre>
<p>If the two differ, you are behind NAT, as nearly every home and office is.</p>` },
  intermediate: { title: 'Think in binary', html: `<pre><code>192      .168      .1        .42
11000000 .10101000 .00000001 .00101010
|&lt;------ network (/24) ----&gt;| host |</code></pre>
<p>Python’s standard library classifies addresses for you:</p>
<pre><code>&gt;&gt;&gt; import ipaddress
&gt;&gt;&gt; ip = ipaddress.ip_address("192.168.1.42")
&gt;&gt;&gt; ip.is_private, ip.is_global, ip.is_loopback
(True, False, False)
&gt;&gt;&gt; ipaddress.ip_address("100.64.3.9").is_private   # CGNAT space
False</code></pre>
<p>Use this in scripts that validate firewall rules or cloud CIDR inputs, rather than writing your own regex.</p>` },
  pitfalls: [
    'Seeing 169.254.x.x and assuming the network works. It means DHCP failed.',
    'Overlapping private ranges between networks you will later connect (VPNs, cloud peering). Plan address space early.',
    'Hard-coding IPs in apps. Use DNS names.'
  ],
  check: [
    { q: 'Is 172.20.5.4 a public or private address?', a: 'Private. It falls within 172.16.0.0/12 (172.16.0.0 to 172.31.255.255).' },
    { q: 'Your laptop shows 169.254.12.7. What happened?', a: 'It couldn’t get an address from DHCP and self-assigned a link-local address.' }
  ],
  refs: [
    { t: 'RFC 791: Internet Protocol (IPv4)', u: 'https://www.rfc-editor.org/rfc/rfc791' },
    { t: 'RFC 1918: Private Address Allocation', u: 'https://www.rfc-editor.org/rfc/rfc1918' },
    { t: 'IANA IPv4 Special-Purpose Address Registry', u: 'https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml' },
    { t: 'RFC 5737: IPv4 Documentation Ranges', u: 'https://www.rfc-editor.org/rfc/rfc5737' }
  ],
  scene: {
    h: 330,
    zones: [{ x: 20, y: 70, w: 430, h: 200, label: 'Home LAN 192.168.1.0/24', c: 'blue' }],
    nodes: [
      { id: 'pc', x: 120, y: 170, icon: 'laptop', label: 'Laptop', sub: '192.168.1.42/24' },
      { id: 'r', x: 360, y: 170, icon: 'router', label: 'Home router', sub: 'LAN .1 | WAN 198.51.100.7' },
      { id: 'net', x: 560, y: 170, icon: 'globe', label: 'Internet', sub: '' },
      { id: 'srv', x: 715, y: 170, icon: 'server', label: 'Server', sub: '203.0.113.10' }
    ],
    links: [['pc', 'r'], ['r', 'net'], ['net', 'srv']],
    steps: [
      { caption: 'The /24 prefix splits 192.168.1.42 into a network part (192.168.1) and a host part (.42).', hl: ['pc'] },
      { caption: '203.0.113.10 is not inside 192.168.1.0/24, so the laptop hands the packet to its default gateway.', packets: [{ path: ['pc', 'r'], label: 'src .42 → dst 203.0.113.10', c: 'blue' }], hl: ['r'] },
      { caption: 'Private addresses aren’t routable on the internet, so the router NATs the source to its public IP. Every router after that forwards on the destination IP alone.', packets: [{ path: ['r', 'net', 'srv'], label: 'src 198.51.100.7 → dst 203.0.113.10', c: 'amber' }], hl: ['srv'] },
      { caption: 'The reply comes back to the public IP, and the router maps it back to 192.168.1.42.', packets: [{ path: ['srv', 'net', 'r', 'pc'], label: 'reply', c: 'green' }] }
    ]
  }
});

NC.add({
  id: 'ipv6', track: 'addressing', title: 'IPv6', short: 'IPv6', layer: 'Layer 3 · Network', level: 'Intermediate',
  aka: ['slaac', 'ndp', 'router advertisement', 'link-local', 'fe80', '2001:db8', 'dual stack'],
  summary: '128-bit addressing with enough space for every device to have a globally unique address. It configures itself with SLAAC and needs no NAT.',
  prereqs: ['ip-address'], related: ['arp', 'subnet', 'dhcp', 'icmp'],
  what: `<p><b>IPv6</b> addresses are 128 bits, written as eight groups of hex: <code>2001:0db8:0000:0000:0000:ff00:0042:8329</code>. You can drop leading zeros in each group and replace one run of all-zero groups with <code>::</code>, giving <code>2001:db8::ff00:42:8329</code>.</p>
<table><tr><th>Prefix</th><th>Type</th></tr>
<tr><td>2000::/3</td><td>Global unicast (public)</td></tr>
<tr><td>fe80::/10</td><td>Link-local. Every interface has one automatically.</td></tr>
<tr><td>fc00::/7</td><td>Unique local (roughly like RFC 1918)</td></tr>
<tr><td>ff00::/8</td><td>Multicast. IPv6 has <b>no broadcast</b>.</td></tr>
<tr><td>::1</td><td>Loopback</td></tr>
<tr><td>2001:db8::/32</td><td>Documentation</td></tr></table>`,
  how: `<p>LANs are almost always <b>/64</b>: 64 bits of network and 64 bits of interface ID. Hosts can configure themselves with <b>SLAAC</b>:</p>
<ol><li>Create a link-local <code>fe80::</code> address.</li><li>Send a Router Solicitation. The router answers with a Router Advertisement (RA) containing the /64 prefix and the gateway.</li><li>Combine the prefix with an interface ID (random for privacy) to form a global address.</li><li>Run Duplicate Address Detection (DAD) to make sure no one else is using it.</li></ol>
<p>Neighbor Discovery (ICMPv6) replaces [[arp|ARP]]. [[dhcp|DHCPv6]] is optional, mainly used for extra options or managed networks. Because every host can have a public address, [[nat|NAT]] isn’t needed. A stateful [[firewall]] provides the protection that NAT gave as a side effect.</p>`,
  analogy: 'IPv4 is a city with too few house numbers, so families share one front door (NAT). IPv6 gives every room in every house its own address, with addresses to spare.',
  basic: { title: 'Look at your IPv6 addresses', html: `<pre><code>$ ip -6 addr show eth0
    inet6 2001:db8:1:0:5c1a:9e4f:22b0:7d13/64 scope global dynamic
    inet6 fe80::3e22:fbff:fe12:3456/64 scope link
$ ping -6 -c 2 ::1
$ curl -6 https://ifconfig.me       # your global IPv6, if your ISP provides one</code></pre>` },
  intermediate: { title: 'Subnet a /48 and run dual stack', html: `<p>A site often receives a <b>/48</b>. The 16 bits between /48 and /64 give <b>65,536 /64 subnets</b>, so you never have to squeeze subnet sizes again.</p>
<pre><code>&gt;&gt;&gt; import ipaddress
&gt;&gt;&gt; site = ipaddress.ip_network("2001:db8:abcd::/48")
&gt;&gt;&gt; subs = site.subnets(new_prefix=64)
&gt;&gt;&gt; [str(next(subs)) for _ in range(3)]
['2001:db8:abcd::/64', '2001:db8:abcd:1::/64', '2001:db8:abcd:2::/64']</code></pre>
<p>Most networks run <b>dual stack</b> (IPv4 and IPv6 together). Clients use “Happy Eyeballs” (RFC 8305): they try both and use whichever connects first. A broken IPv6 path then shows up as a slight delay rather than an outage. That makes it easy to miss, so test both explicitly with <code>curl -4</code> and <code>curl -6</code>.</p>` },
  pitfalls: [
    'Filtering all ICMPv6. Neighbor Discovery and Path MTU Discovery stop working.',
    'Assuming “no NAT” means “exposed”. You still need a stateful firewall that denies inbound traffic by default.',
    'Using subnets longer than /64 on LANs. SLAAC requires a /64.'
  ],
  check: [
    { q: 'Compress 2001:0db8:0000:0000:0000:0000:0000:0001.', a: '2001:db8::1' },
    { q: 'What replaces ARP in IPv6?', a: 'Neighbor Discovery Protocol (NDP), using ICMPv6 Neighbor Solicitation and Advertisement messages.' }
  ],
  refs: [
    { t: 'RFC 8200: IPv6 Specification', u: 'https://www.rfc-editor.org/rfc/rfc8200' },
    { t: 'RFC 4291: IPv6 Addressing Architecture', u: 'https://www.rfc-editor.org/rfc/rfc4291' },
    { t: 'RFC 4862: Stateless Address Autoconfiguration', u: 'https://www.rfc-editor.org/rfc/rfc4862' },
    { t: 'RFC 4861: Neighbor Discovery', u: 'https://www.rfc-editor.org/rfc/rfc4861' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'h', x: 140, y: 150, icon: 'laptop', label: 'Host', sub: 'fe80::a1b2 (link-local)' },
      { id: 'r', x: 450, y: 150, icon: 'router', label: 'Router', sub: 'prefix 2001:db8:1::/64' },
      { id: 'net', x: 690, y: 150, icon: 'globe', label: 'Internet', sub: '' }
    ],
    links: [['h', 'r'], ['r', 'net']],
    steps: [
      { caption: 'On boot, the host gives itself a link-local fe80:: address. It works only on this link.', hl: ['h'] },
      { caption: 'It sends a Router Solicitation to the all-routers multicast group ff02::2.', packets: [{ path: ['h', 'r'], label: 'RS → ff02::2', c: 'blue' }] },
      { caption: 'The router answers with a Router Advertisement that carries the /64 prefix and says “use me as your gateway”.', packets: [{ path: ['r', 'h'], label: 'RA: 2001:db8:1::/64', c: 'green' }], hl: ['r'] },
      { caption: 'SLAAC: the host combines the prefix with its own random interface ID to form a global address.', set: { h: '2001:db8:1::5c1a:9e4f' }, hl: ['h'] },
      { caption: 'Duplicate Address Detection: a Neighbor Solicitation checks that nobody else on the link already uses that address.', packets: [{ path: ['h', 'r'], label: 'NS: anyone using it?', c: 'amber' }], set: { h: '2001:db8:1::5c1a:9e4f' } },
      { caption: 'No NAT needed: the global address is reachable end to end, subject to firewalls.', packets: [{ path: ['h', 'r', 'net'], label: 'IPv6 packet', c: 'blue' }], set: { h: '2001:db8:1::5c1a:9e4f' } }
    ]
  }
});

NC.add({
  id: 'subnet', track: 'addressing', title: 'Subnet & CIDR', short: 'Subnet / CIDR', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['cidr', 'netmask', 'prefix', 'subnet mask', '/24', 'subnetting', 'vpc cidr'],
  summary: 'A prefix such as /24 marks which addresses are “local”. CIDR lets you cut address space into right-sized blocks.',
  prereqs: ['ip-address'], related: ['default-gateway', 'routing-table', 'vlan', 'static-ip'],
  what: `<p>A <b>subnet</b> is a block of addresses that share the same network prefix. <b>CIDR notation</b> writes the prefix length after a slash: <code>192.168.1.0/24</code> means the first 24 bits are fixed (mask <code>255.255.255.0</code>) and the last 8 bits number the hosts.</p>
<table><tr><th>Prefix</th><th>Mask</th><th>Addresses</th><th>Usable hosts</th></tr>
<tr><td>/24</td><td>255.255.255.0</td><td>256</td><td>254</td></tr>
<tr><td>/26</td><td>255.255.255.192</td><td>64</td><td>62</td></tr>
<tr><td>/28</td><td>255.255.255.240</td><td>16</td><td>14</td></tr>
<tr><td>/30</td><td>255.255.255.252</td><td>4</td><td>2</td></tr>
<tr><td>/31</td><td>255.255.255.254</td><td>2</td><td>2 (point-to-point links, RFC 3021)</td></tr>
<tr><td>/32</td><td>255.255.255.255</td><td>1</td><td>one host route</td></tr></table>
<p>Usable hosts = 2<sup>(32−prefix)</sup> − 2, because the first address is the <i>network</i> address and the last is the <i>broadcast</i> address.</p>`,
  how: `<p>A host decides “local or remote?” by ANDing the destination with its mask and comparing the result with its own network. <code>192.168.1.50 AND 255.255.255.0 = 192.168.1.0</code>, which is the same network, so the packet is delivered directly. <code>192.168.2.20</code> gives 192.168.2.0, which is different, so the packet goes to the [[default-gateway|gateway]].</p>
<p>The same arithmetic drives [[routing-table|routing tables]]: a route is a prefix, and the most specific matching prefix wins.</p>`,
  analogy: 'A street with numbered houses. The prefix is the street name, and a longer prefix means a shorter street with fewer houses. If the address is on your street you walk there. If not, you go to the bus stop (the gateway).',
  basic: { title: 'Split a /24 into four /26s', html: `<table><tr><th>Subnet</th><th>Network</th><th>Usable</th><th>Broadcast</th></tr>
<tr><td>192.168.1.0/26</td><td>.0</td><td>.1 – .62</td><td>.63</td></tr>
<tr><td>192.168.1.64/26</td><td>.64</td><td>.65 – .126</td><td>.127</td></tr>
<tr><td>192.168.1.128/26</td><td>.128</td><td>.129 – .190</td><td>.191</td></tr>
<tr><td>192.168.1.192/26</td><td>.192</td><td>.193 – .254</td><td>.255</td></tr></table>
<pre><code>$ ipcalc 192.168.1.42/26     # (apt install ipcalc)
Network:   192.168.1.0/26
HostMin:   192.168.1.1
HostMax:   192.168.1.62
Broadcast: 192.168.1.63</code></pre>` },
  intermediate: { title: 'Plan a cloud VPC/VNet', html: `<p>Carve a 10.0.0.0/16 VPC into /20 subnets (4,096 addresses each) for each tier and availability zone:</p>
<pre><code>import ipaddress
vpc = ipaddress.ip_network("10.0.0.0/16")
for s in list(vpc.subnets(new_prefix=20))[:3]:
    print(s, s.num_addresses)
# 10.0.0.0/20 4096
# 10.0.16.0/20 4096
# 10.0.32.0/20 4096</code></pre>
<ul><li><b>AWS and Azure both reserve 5 addresses per subnet</b>, so a /28 gives you 11 usable, not 14.</li>
<li>Kubernetes with Azure CNI or the AWS VPC CNI gives <i>every pod</i> a subnet IP. Size those subnets for nodes × max pods, not just node count.</li>
<li>Never overlap with on-prem or peered networks. You can’t route between two copies of 10.0.0.0/16.</li></ul>` },
  pitfalls: [
    'Choosing subnets that are too small for growth. Resizing later means re-addressing.',
    'Using the network or broadcast address as a host IP.',
    'A mask mismatch between hosts on the same LAN: one thinks the other is remote and sends via the gateway.'
  ],
  check: [
    { q: 'How many usable hosts are in a /27?', a: '30. 2⁵ = 32 addresses, minus the network and broadcast addresses.' },
    { q: 'Are 10.1.4.200/22 and 10.1.7.3/22 in the same subnet?', a: 'Yes. A /22 starting at 10.1.4.0 covers 10.1.4.0 to 10.1.7.255.' }
  ],
  refs: [
    { t: 'RFC 4632: Classless Inter-Domain Routing (CIDR)', u: 'https://www.rfc-editor.org/rfc/rfc4632' },
    { t: 'RFC 950: Internet Standard Subnetting Procedure', u: 'https://www.rfc-editor.org/rfc/rfc950' },
    { t: 'RFC 3021: Using 31-bit prefixes on point-to-point links', u: 'https://www.rfc-editor.org/rfc/rfc3021' }
  ],
  scene: {
    h: 340,
    zones: [{ x: 20, y: 60, w: 330, h: 250, label: '192.168.1.0/24', c: 'blue' }, { x: 450, y: 60, w: 330, h: 250, label: '192.168.2.0/24', c: 'green' }],
    nodes: [
      { id: 'a', x: 100, y: 120, icon: 'pc', label: 'A', sub: '192.168.1.42' },
      { id: 'b', x: 100, y: 245, icon: 'pc', label: 'B', sub: '192.168.1.50' },
      { id: 'sw1', x: 260, y: 185, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'r', x: 400, y: 185, icon: 'router', label: 'Router', sub: '.1.1 | .2.1' },
      { id: 'sw2', x: 540, y: 185, icon: 'switch', label: 'Switch', sub: '' },
      { id: 's', x: 690, y: 185, icon: 'server', label: 'Server', sub: '192.168.2.20' }
    ],
    links: [['a', 'sw1'], ['b', 'sw1'], ['sw1', 'r'], ['r', 'sw2'], ['sw2', 's']],
    steps: [
      { caption: 'A checks: 192.168.1.50 AND 255.255.255.0 = 192.168.1.0, the same as A’s own network, so B is local.', hl: ['a', 'b'] },
      { caption: 'Same subnet: deliver directly through the switch (after ARP). No router involved.', packets: [{ path: ['a', 'sw1', 'b'], label: 'direct', c: 'green' }] },
      { caption: 'Now 192.168.2.20 AND 255.255.255.0 = 192.168.2.0, which differs from 192.168.1.0, so the server is remote.', hl: ['a', 's'] },
      { caption: 'Different subnet: send to the default gateway, which forwards into 192.168.2.0/24.', packets: [{ path: ['a', 'sw1', 'r', 'sw2', 's'], label: 'via gateway', c: 'amber' }], hl: ['r'] }
    ]
  }
});

NC.add({
  id: 'static-ip', track: 'addressing', title: 'Static IP', short: 'Static IP', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['manual ip', 'fixed ip', 'reservation', 'netplan', 'elastic ip'],
  summary: 'An address you configure by hand, along with the mask, gateway and DNS, so a device can always be found at the same IP.',
  prereqs: ['subnet'], related: ['dhcp', 'arp', 'default-gateway', 'dns'],
  what: `<p>A <b>static IP</b> is set manually on the device instead of being leased from [[dhcp|DHCP]]. Infrastructure that others must find at a known address uses one: [[router|routers]], [[dns|DNS servers]], printers, and some servers and network appliances.</p>
<p>A static configuration has <b>four parts</b>, and all of them must be right: the address, the [[subnet|mask/prefix]], the [[default-gateway|default gateway]], and the DNS servers.</p>`,
  how: `<p>Because no server tracks static addresses, two devices can end up with the same IP. Modern operating systems send an <b>ARP probe</b> first (RFC 5227) and warn about conflicts, but many embedded devices don’t.</p>
<p>Good practice:</p>
<ul><li>Keep static IPs <b>outside the DHCP pool</b>.</li>
<li>Record them in IPAM or a spreadsheet.</li>
<li>Prefer a <b>DHCP reservation</b> (the MAC always gets the same IP). You get a predictable address with central management.</li></ul>`,
  analogy: 'A reserved, labelled parking spot versus first-come parking. Great until someone else parks there because nobody wrote it down.',
  basic: { title: 'Set a static IP', html: `<pre><code># Ubuntu (netplan): /etc/netplan/01-static.yaml
network:
  version: 2
  ethernets:
    eth0:
      addresses: [192.168.1.10/24]
      routes:
        - to: default
          via: 192.168.1.1
      nameservers:
        addresses: [1.1.1.1, 9.9.9.9]
$ sudo netplan apply

# Windows
netsh interface ipv4 set address name="Ethernet" static 192.168.1.10 255.255.255.0 192.168.1.1</code></pre>` },
  intermediate: { title: 'Static addressing in the cloud', html: `<ul><li><b>Private static IP</b>: in AWS you choose the ENI’s private IP when you launch the instance. In Azure you set the NIC’s IP allocation to <i>Static</i>. The platform DHCP still hands it out, but it never changes.</li>
<li><b>Public static IP</b>: an AWS Elastic IP, or an Azure Public IP with the <i>Static</i> SKU. Needed for allow-listing by partners and for DNS A records.</li>
<li><b>Don’t</b> configure static IPs inside the guest OS on cloud VMs. The platform’s networking expects DHCP, and you can lose access.</li></ul>` },
  pitfalls: [
    'A typo in the gateway or mask. The LAN works but nothing beyond it does.',
    'Choosing an IP inside the DHCP range, which causes intermittent conflicts later.',
    'Forgetting DNS servers, so “ping 8.8.8.8 works but ping google.com doesn’t”.'
  ],
  check: [
    { q: 'What four settings make up a static IPv4 configuration?', a: 'IP address, subnet mask (prefix), default gateway, and DNS servers.' },
    { q: 'What gives you a fixed IP while keeping central control?', a: 'A DHCP reservation that binds a MAC address to an IP.' }
  ],
  refs: [
    { t: 'RFC 5227: IPv4 Address Conflict Detection', u: 'https://www.rfc-editor.org/rfc/rfc5227' },
    { t: 'Netplan documentation', u: 'https://netplan.readthedocs.io/' }
  ],
  scene: {
    h: 350,
    nodes: [
      { id: 'pr', x: 140, y: 170, icon: 'printer', label: 'Printer', sub: 'static 192.168.1.10' },
      { id: 'sw', x: 400, y: 170, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'r', x: 660, y: 70, icon: 'router', label: 'Router / DHCP', sub: 'pool .100–.200' },
      { id: 'lap', x: 660, y: 270, icon: 'laptop', label: 'Laptop', sub: 'manually set .10' }
    ],
    links: [['pr', 'sw'], ['sw', 'r'], ['sw', 'lap']],
    steps: [
      { caption: 'The printer has a fixed address, so every PC can always find it at 192.168.1.10.', hl: ['pr'] },
      { caption: 'Someone gives a laptop the same .10 by hand. Before using it, the laptop sends an ARP probe (RFC 5227): “is anyone using .10?”', packets: [{ path: ['lap', 'sw'], label: 'ARP probe: .10?', c: 'amber' }] },
      { caption: 'The switch floods the probe.', packets: [{ path: ['sw', 'pr'], label: 'ARP probe: .10?', c: 'amber' }, { path: ['sw', 'r'], label: 'ARP probe: .10?', c: 'amber' }] },
      { caption: 'The printer answers, and the laptop detects the conflict. Without the probe, both devices would lose traffic intermittently.', packets: [{ path: ['pr', 'sw', 'lap'], label: '.10 is at pp:10', c: 'red' }], set: { lap: 'CONFLICT on .10' }, hl: ['lap'] },
      { caption: 'Fix: give the laptop a free static IP outside the DHCP pool and record it, or switch it back to DHCP.', set: { lap: 'now .11 (recorded)' }, hl: ['lap'] }
    ]
  }
});

NC.add({
  id: 'dhcp', track: 'addressing', title: 'DHCP', short: 'DHCP', layer: 'Application (configures L3)', level: 'Beginner',
  aka: ['dora', 'lease', 'dynamic host configuration', 'ip helper', 'dhcp relay'],
  summary: 'Dynamic Host Configuration Protocol: Discover, Offer, Request, Acknowledge. It hands out an IP, mask, gateway and DNS server automatically, with a lease.',
  prereqs: ['subnet', 'switch'], related: ['static-ip', 'udp', 'default-gateway', 'dns'],
  what: `<p><b>DHCP</b> lets a device join a network with zero configuration. A DHCP server leases it an address from a pool, plus <b>options</b>: subnet mask (option 1), [[default-gateway|router]] (option 3), [[dns|DNS servers]] (option 6), domain name, lease time and more. It runs over [[udp|UDP]]: clients use port 68 and servers use port 67.</p>`,
  how: `<p>The exchange is often remembered as <b>DORA</b>:</p>
<ol><li><b>Discover</b>: the client broadcasts from 0.0.0.0 to 255.255.255.255 because it has no IP yet.</li>
<li><b>Offer</b>: a server proposes an address and options.</li>
<li><b>Request</b>: the client asks for that offer. This is broadcast, so other servers learn they weren’t chosen.</li>
<li><b>Acknowledge</b>: the server confirms, and the lease starts.</li></ol>
<p>At 50% of the lease (T1) the client renews directly with the server. At 87.5% (T2) it broadcasts to any server. Broadcasts don’t cross [[router|routers]], so a router configured as a <b>DHCP relay</b> (“ip helper”) forwards requests to a central server.</p>`,
  analogy: 'A hotel front desk: you arrive with nothing, and they give you a room number, the Wi-Fi password and directions to the lobby, valid until check-out unless you extend.',
  basic: { title: 'Release and renew', html: `<pre><code># Windows
ipconfig /release
ipconfig /renew
ipconfig /all          # shows DHCP server, lease obtained/expires

# Linux (dhclient)
sudo dhclient -r eth0 &amp;&amp; sudo dhclient -v eth0
DHCPDISCOVER on eth0 to 255.255.255.255 port 67
DHCPOFFER of 192.168.1.123 from 192.168.1.1
DHCPREQUEST for 192.168.1.123 on eth0 to 255.255.255.255 port 67
DHCPACK of 192.168.1.123 from 192.168.1.1
bound to 192.168.1.123 -- renewal in 41870 seconds.</code></pre>` },
  intermediate: { title: 'Run a small DHCP server with dnsmasq', html: `<pre><code># /etc/dnsmasq.conf
interface=eth1
dhcp-range=192.168.1.100,192.168.1.200,255.255.255.0,12h
dhcp-option=option:router,192.168.1.1
dhcp-option=option:dns-server,192.168.1.1
dhcp-host=aa:bb:cc:dd:ee:ff,192.168.1.10     # reservation</code></pre>
<p>Watch it on the wire with <code>sudo tcpdump -i eth1 -nn port 67 or port 68</code>. Security: a rogue DHCP server, even a misconfigured home router plugged into an office port, can hand out a bad gateway and take down a floor. Managed switches block this with <b>DHCP snooping</b>, which trusts only the uplink ports.</p>` },
  pitfalls: [
    'A pool that is too small, or a lease that is too long, on a busy guest network. The pool runs out and new devices get 169.254.x.x.',
    'Forgetting the DHCP relay when you add a new VLAN.',
    'Two DHCP servers on one LAN handing out conflicting settings.'
  ],
  check: [
    { q: 'Why are Discover and Request broadcast?', a: 'Discover is broadcast because the client has no IP and doesn’t know any server. Request is broadcast so every server that made an offer learns which one was accepted.' },
    { q: 'Which ports does DHCP use?', a: 'UDP 67 (server) and UDP 68 (client).' }
  ],
  refs: [
    { t: 'RFC 2131: Dynamic Host Configuration Protocol', u: 'https://www.rfc-editor.org/rfc/rfc2131' },
    { t: 'RFC 2132: DHCP Options', u: 'https://www.rfc-editor.org/rfc/rfc2132' },
    { t: 'RFC 8415: DHCP for IPv6', u: 'https://www.rfc-editor.org/rfc/rfc8415' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'c', x: 130, y: 150, icon: 'laptop', label: 'Client', sub: 'no IP yet' },
      { id: 'sw', x: 400, y: 150, icon: 'switch', label: 'Switch', sub: '' },
      { id: 'srv', x: 670, y: 150, icon: 'server', label: 'DHCP server', sub: 'pool .100–.200' }
    ],
    links: [['c', 'sw'], ['sw', 'srv']],
    steps: [
      { caption: 'D (Discover): “Any DHCP servers?” sent from 0.0.0.0 to 255.255.255.255, UDP 68 → 67.', packets: [{ path: ['c', 'sw', 'srv'], label: 'DISCOVER (broadcast)', c: 'amber' }], hl: ['c'] },
      { caption: 'O (Offer): the server proposes 192.168.1.123 plus a mask, gateway, DNS server and lease time.', packets: [{ path: ['srv', 'sw', 'c'], label: 'OFFER 192.168.1.123', c: 'green' }], hl: ['srv'] },
      { caption: 'R (Request): the client asks for that offer. It is broadcast so any other servers know they lost.', packets: [{ path: ['c', 'sw', 'srv'], label: 'REQUEST .123', c: 'amber' }] },
      { caption: 'A (Acknowledge): the lease is confirmed and the client configures its interface.', packets: [{ path: ['srv', 'sw', 'c'], label: 'ACK (lease 24h)', c: 'green' }], set: { c: '.123/24 · gw .1 · dns .1' }, hl: ['c'] },
      { caption: 'At 50% of the lease (T1), the client renews directly with the server by unicast to keep the same address.', packets: [{ path: ['c', 'sw', 'srv'], label: 'REQUEST (renew, unicast)', c: 'blue' }] },
      { caption: 'The server ACKs again and the lease clock restarts. If the server never answers, the client broadcasts at 87.5% (T2).', packets: [{ path: ['srv', 'sw', 'c'], label: 'ACK (lease extended)', c: 'green' }], hl: ['c'] }
    ]
  }
});

NC.add({
  id: 'nat', track: 'addressing', title: 'NAT / PAT', short: 'NAT', layer: 'Layers 3–4', level: 'Intermediate',
  aka: ['network address translation', 'pat', 'masquerade', 'snat', 'dnat', 'port forwarding', 'cgnat', 'nat gateway'],
  summary: 'Network Address Translation rewrites private source addresses (and ports) to a shared public IP. It is why one home IP serves every device in the house.',
  prereqs: ['ip-address', 'subnet'], related: ['ports', 'router', 'firewall', 'tcp', 'udp'],
  what: `<p><b>NAT</b> rewrites IP addresses in packet headers as they pass through a [[router]]. The common form is <b>PAT/NAPT</b> (“overload”, “masquerade”). Many private hosts share one public IP, and they are told apart by source [[ports|port]]. The router keeps a <b>translation table</b> (conntrack) that maps each inside address:port to an outside port.</p>
<ul><li><b>SNAT</b>: rewrite the source, for outbound traffic. This is what your home router does.</li><li><b>DNAT / port forwarding</b>: rewrite the destination, for inbound traffic. Example: public :8080 to 192.168.1.10:80.</li></ul>`,
  how: `<p>Outbound: the router replaces <code>192.168.1.42:51000</code> with <code>198.51.100.7:40001</code> and records the mapping. Replies to :40001 are translated back. <b>Unsolicited inbound packets have no mapping and are dropped.</b> That gives NAT a firewall-like side effect, but it isn’t a security control.</p>
<p>Costs: NAT breaks end-to-end addressing (peer-to-peer apps and VoIP need workarounds such as STUN/TURN), and the table is a finite resource. Each public IP has about 64k ports per destination. That limit is behind real outages such as cloud <b>SNAT port exhaustion</b>.</p>`,
  analogy: 'An office with one public phone number and a receptionist. Outgoing calls show the main number. When someone calls back, the receptionist checks the log of who called whom and transfers the call. Random cold calls with no log entry go nowhere.',
  basic: { title: 'See NAT in action', html: `<pre><code>$ ip -4 addr show | grep inet     # private: 192.168.1.42
$ curl -4 https://ifconfig.me      # public: 198.51.100.7  (your router's WAN IP)</code></pre>
<p>Port forwarding on a home router (“forward TCP 2222 to 192.168.1.10:22”) is DNAT: it creates a <i>static</i> inbound mapping.</p>` },
  intermediate: { title: 'Build NAT with iptables, then debug exhaustion', html: `<pre><code># Linux box as a NAT gateway for 192.168.1.0/24 out of eth0
sysctl -w net.ipv4.ip_forward=1
iptables -t nat -A POSTROUTING -s 192.168.1.0/24 -o eth0 -j MASQUERADE
# Port forward public :8080 to an internal web server
iptables -t nat -A PREROUTING -i eth0 -p tcp --dport 8080 -j DNAT --to-destination 192.168.1.10:80

# Inspect live translations
conntrack -L -p tcp | head
conntrack -C        # current entry count</code></pre>
<p><b>Cloud gotcha</b>: Azure Load Balancer outbound rules, AWS and Azure NAT Gateways, and Kubernetes nodes all SNAT. Many pods making new connections to <i>the same</i> destination IP:port can run out of source ports, and you see connection timeouts that only happen under load. Fixes: connection pooling and keep-alive, more outbound IPs, or a NAT gateway with more ports.</p>` },
  pitfalls: [
    'Treating NAT as a firewall. Use real firewall rules.',
    'Logging only post-NAT IPs, which makes it impossible to tell which internal host did something.',
    'Double NAT (ISP CGNAT plus your router), which breaks port forwarding.'
  ],
  check: [
    { q: 'Two internal hosts both use source port 51000 to the same server. How does PAT keep them apart?', a: 'It assigns each a different public source port, for example 40001 and 40002, and records both mappings.' },
    { q: 'Why does an inbound connection to a NAT’d host fail by default?', a: 'There is no translation entry telling the router which internal host should receive it, unless port forwarding (DNAT) is configured.' }
  ],
  refs: [
    { t: 'RFC 3022: Traditional IP NAT', u: 'https://www.rfc-editor.org/rfc/rfc3022' },
    { t: 'RFC 4787: NAT Behavioral Requirements for UDP', u: 'https://www.rfc-editor.org/rfc/rfc4787' },
    { t: 'RFC 6598: Shared Address Space (CGNAT 100.64.0.0/10)', u: 'https://www.rfc-editor.org/rfc/rfc6598' }
  ],
  scene: {
    h: 360,
    zones: [{ x: 20, y: 30, w: 250, h: 300, label: 'LAN 192.168.1.0/24', c: 'blue' }],
    nodes: [
      { id: 'a', x: 110, y: 100, icon: 'laptop', label: 'A', sub: '192.168.1.42' },
      { id: 'b', x: 110, y: 260, icon: 'pc', label: 'B', sub: '192.168.1.43' },
      { id: 'r', x: 370, y: 180, icon: 'router', label: 'NAT router', sub: 'public 198.51.100.7' },
      { id: 'net', x: 560, y: 180, icon: 'globe', label: 'Internet', sub: '' },
      { id: 's', x: 715, y: 180, icon: 'server', label: 'Server', sub: '203.0.113.10:443' }
    ],
    links: [['a', 'r'], ['b', 'r'], ['r', 'net'], ['net', 's']],
    steps: [
      { caption: 'A opens a connection with source 192.168.1.42, port 51000.', packets: [{ path: ['a', 'r'], label: '.42:51000 → :443', c: 'blue' }] },
      { caption: 'The router rewrites the source to its public IP and a free port, and records the mapping.', packets: [{ path: ['r', 'net', 's'], label: '198.51.100.7:40001', c: 'blue' }], set: { r: '40001→.42:51000' }, hl: ['r'] },
      { caption: 'B happens to use the same source port, 51000. That is not a problem.', packets: [{ path: ['b', 'r'], label: '.43:51000 → :443', c: 'purple' }] },
      { caption: 'B gets a different public port. Port translation is how many devices share one IPv4 address.', packets: [{ path: ['r', 'net', 's'], label: '198.51.100.7:40002', c: 'purple' }], set: { r: '40001→.42 · 40002→.43' }, hl: ['r'] },
      { caption: 'The server replies to 198.51.100.7:40002.', packets: [{ path: ['s', 'net', 'r'], label: '→ :40002', c: 'green' }] },
      { caption: 'The router looks up its table and rewrites the destination back to B. A never sees this traffic.', packets: [{ path: ['r', 'b'], label: '→ .43:51000', c: 'green' }], hl: ['b'] },
      { caption: 'An unsolicited inbound packet has no mapping and is dropped, unless you configure port forwarding.', packets: [{ path: ['net', 'r'], label: 'unsolicited :3389', c: 'red', drop: true }] }
    ]
  }
});

NC.add({
  id: 'router', track: 'routing', title: 'Router', short: 'Router', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['routing', 'gateway', 'layer 3 switch', 'forwarding', 'ttl'],
  summary: 'A Layer-3 device that connects networks and forwards each packet toward its destination IP, one hop at a time.',
  prereqs: ['ip-address', 'subnet', 'mac-address'], related: ['default-gateway', 'routing-table', 'switch', 'nat', 'vlan'],
  what: `<p>A <b>router</b> joins two or more IP networks. A [[switch]] moves frames <i>within</i> a LAN using MACs. A router moves packets <i>between</i> networks using IP addresses, and it marks the edge of a broadcast domain: broadcasts don’t cross it.</p>
<p>A home “router” is really several devices in one box: a router, a [[switch]], a [[wifi|Wi-Fi AP]], a [[nat|NAT]] gateway, a [[dhcp|DHCP]] server and a [[dns|DNS]] forwarder.</p>`,
  how: `<p>For every packet, the router:</p>
<ol><li>Receives the frame, checks it, and removes the Layer-2 header.</li>
<li>Looks up the destination IP in its [[routing-table|routing table]] using <b>longest prefix match</b>.</li>
<li>Decrements the <b>TTL</b>. If it reaches 0, it drops the packet and sends [[icmp|ICMP Time Exceeded]]. This stops loops, and it is how traceroute works.</li>
<li>Builds a new Layer-2 frame for the outgoing link, using [[arp|ARP]] for the next hop’s MAC, and sends it.</li></ol>
<p>Routers split work into a <b>control plane</b>, which builds the table with [[static-routing|static routes]], [[ospf|OSPF]] or [[bgp|BGP]], and a <b>data plane</b>, which forwards packets using that table, often in hardware.</p>`,
  analogy: 'A sorting hub at a road junction. It reads only the destination city, checks its signpost table, and sends the parcel down the right road. It doesn’t care what’s inside or how the parcel arrived.',
  basic: { title: 'Watch the hops', html: `<pre><code>$ traceroute -n 1.1.1.1        # Windows: tracert -d 1.1.1.1
 1  192.168.1.1   1.0 ms        # your home router
 2  100.64.0.1    8.4 ms        # ISP (CGNAT range)
 3  198.51.100.33 9.1 ms
 4  1.1.1.1      11.2 ms</code></pre>
<p>Each line is one router that decremented the TTL.</p>` },
  intermediate: { title: 'Turn a Linux box into a router', html: `<pre><code># Two NICs: eth0 = 10.0.1.1/24, eth1 = 10.0.2.1/24
sudo ip addr add 10.0.1.1/24 dev eth0
sudo ip addr add 10.0.2.1/24 dev eth1
sudo sysctl -w net.ipv4.ip_forward=1   # the one setting that makes a host forward packets
ip route
10.0.1.0/24 dev eth0 proto kernel scope link src 10.0.1.1
10.0.2.0/24 dev eth1 proto kernel scope link src 10.0.2.1</code></pre>
<p>Hosts in 10.0.1.0/24 now use 10.0.1.1 as their gateway to reach 10.0.2.0/24. This is how VPN servers, Kubernetes nodes and cloud “network virtual appliances” route traffic, and it’s why <code>ip_forward</code> is the first thing to check when they don’t.</p>` },
  pitfalls: [
    'Forgetting that the reply path needs routing too. Routing is per direction.',
    'Leaving ip_forward off on a Linux router, VPN server or NVA.'
  ],
  check: [
    { q: 'Which header fields does a router change on every hop?', a: 'The Layer-2 source and destination MACs, the TTL, and the IP header checksum (IPv4). The IP addresses stay the same unless NAT is applied.' },
    { q: 'What stops a packet from looping forever?', a: 'TTL (Hop Limit in IPv6). Each router decrements it and drops the packet at 0.' }
  ],
  refs: [
    { t: 'RFC 1812: Requirements for IPv4 Routers', u: 'https://www.rfc-editor.org/rfc/rfc1812' },
    { t: 'RFC 791: Internet Protocol (TTL)', u: 'https://www.rfc-editor.org/rfc/rfc791' }
  ],
  scene: {
    h: 320,
    zones: [{ x: 20, y: 60, w: 280, h: 220, label: 'LAN 1 · 10.0.1.0/24', c: 'blue' }, { x: 500, y: 60, w: 280, h: 220, label: 'LAN 2 · 10.0.2.0/24', c: 'green' }],
    nodes: [
      { id: 'pc', x: 140, y: 170, icon: 'pc', label: 'PC', sub: '10.0.1.42' },
      { id: 'r', x: 400, y: 170, icon: 'router', label: 'Router', sub: 'eth0 .1.1 | eth1 .2.1' },
      { id: 's', x: 660, y: 170, icon: 'server', label: 'Server', sub: '10.0.2.20' }
    ],
    links: [['pc', 'r', { label: 'eth0' }], ['r', 's', { label: 'eth1' }]],
    steps: [
      { caption: 'The PC sends the packet to its gateway, the router’s eth0, with TTL 64.', packets: [{ path: ['pc', 'r'], label: 'TTL 64 → 10.0.2.20', c: 'blue' }] },
      { caption: 'The router looks up 10.0.2.20 in its routing table and finds it directly connected on eth1.', hl: ['r'], set: { r: 'lookup: 10.0.2.0/24 → eth1' } },
      { caption: 'It decrements the TTL, writes a new Ethernet header for LAN 2, and forwards the packet.', packets: [{ path: ['r', 's'], label: 'TTL 63 → 10.0.2.20', c: 'blue' }], set: { r: 'lookup: 10.0.2.0/24 → eth1' }, hl: ['s'] },
      { caption: 'Broadcasts from LAN 1 are not forwarded. The router is the edge of the broadcast domain.', packets: [{ path: ['pc', 'r'], label: 'broadcast ff:ff…', c: 'red', drop: true }] }
    ]
  }
});

NC.add({
  id: 'default-gateway', track: 'routing', title: 'Default Gateway', short: 'Default gateway', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['gateway', 'default route', '0.0.0.0/0', 'next hop'],
  summary: 'The router a host sends everything to when the destination isn’t in its own subnet. It is the 0.0.0.0/0 route.',
  prereqs: ['router', 'arp', 'subnet'], related: ['routing-table', 'dhcp', 'static-ip'],
  what: `<p>The <b>default gateway</b> is a host’s exit from its local network. In the routing table it appears as the <b>default route</b>: <code>0.0.0.0/0 via 192.168.1.1</code>. Because /0 matches every address, but with the shortest possible prefix, it catches everything not matched by something more specific. It must be an address <b>inside the host’s own subnet</b>, because the host has to reach it directly with [[arp|ARP]].</p>`,
  how: `<ol><li>The destination is not in my [[subnet]], so I use the default route.</li>
<li>I ARP for the <b>gateway’s</b> MAC, not the final destination’s.</li>
<li>I send a frame addressed to the gateway’s MAC carrying an IP packet addressed to the final destination.</li>
<li>The gateway [[router]] takes it from there.</li></ol>
<p>Usually [[dhcp|DHCP]] supplies it (option 3), or you set it in a [[static-ip|static]] configuration.</p>`,
  analogy: 'The front door of your building. You can walk to any flat inside directly, but for anywhere else in the city you always leave by the same door first.',
  basic: { title: 'Find and test your gateway', html: `<pre><code>$ ip route show default
default via 192.168.1.1 dev eth0 proto dhcp src 192.168.1.42 metric 100
# Windows: ipconfig | findstr Gateway     macOS: route -n get default

$ ping -c 2 192.168.1.1     # reaching the gateway proves L1-L3 on your LAN
$ ping -c 2 1.1.1.1         # reaching beyond it proves routing works</code></pre>
<p>If the gateway answers but 1.1.1.1 doesn’t, the problem is upstream of your LAN.</p>` },
  intermediate: { title: 'When there are two exits', html: `<pre><code>$ ip route
default via 192.168.1.1 dev eth0 metric 100     # wired
default via 10.20.0.1  dev wlan0 metric 600     # Wi-Fi: higher metric = less preferred
10.8.0.0/16 dev wg0 scope link                  # VPN: more specific, so it wins for 10.8/16</code></pre>
<ul><li>With several default routes, the lowest <b>metric</b> wins.</li>
<li>More-specific routes always beat the default. That is how split-tunnel [[vpn|VPNs]] send only corporate prefixes through the tunnel.</li>
<li>In the cloud the gateway is virtual: Azure uses the first usable IP of the subnet (.1), and so does AWS (the VPC router at .1). You can override where traffic goes with route tables (UDRs).</li></ul>` },
  pitfalls: [
    'A gateway outside the host’s subnet. The OS rejects it or traffic silently fails.',
    'A missing gateway. The LAN works, but everything else fails with “Network is unreachable”.',
    'Two NICs, each with a default route, and the wrong one preferred.'
  ],
  check: [
    { q: 'Your PC sends a packet to 8.8.8.8. What is the destination MAC on the frame?', a: 'The default gateway’s MAC. The IP destination is still 8.8.8.8.' },
    { q: 'Why must the gateway be in the same subnet as the host?', a: 'The host must be able to ARP for it and deliver frames to it directly.' }
  ],
  refs: [
    { t: 'RFC 1122 §3.3.1: Routing outbound datagrams', u: 'https://www.rfc-editor.org/rfc/rfc1122#section-3.3.1' },
    { t: 'RFC 2132: DHCP option 3 (Router)', u: 'https://www.rfc-editor.org/rfc/rfc2132' }
  ],
  scene: {
    h: 320,
    zones: [{ x: 20, y: 60, w: 430, h: 220, label: 'LAN 192.168.1.0/24', c: 'blue' }],
    nodes: [
      { id: 'pc', x: 120, y: 170, icon: 'laptop', label: 'PC', sub: 'gw 192.168.1.1' },
      { id: 'r', x: 360, y: 170, icon: 'router', label: 'Gateway', sub: '192.168.1.1' },
      { id: 'net', x: 560, y: 170, icon: 'globe', label: 'Internet', sub: '' },
      { id: 's', x: 715, y: 170, icon: 'server', label: 'Server', sub: '203.0.113.10' }
    ],
    links: [['pc', 'r'], ['r', 'net'], ['net', 's']],
    steps: [
      { caption: 'The PC wants 203.0.113.10. That isn’t in 192.168.1.0/24, so it uses the default route 0.0.0.0/0 via 192.168.1.1.', hl: ['pc'] },
      { caption: 'It ARPs for the gateway’s MAC, not the server’s.', packets: [{ path: ['pc', 'r'], label: 'ARP: who has .1?', c: 'amber' }] },
      { caption: 'The gateway answers with its MAC.', packets: [{ path: ['r', 'pc'], label: '.1 is at rr:01', c: 'green' }] },
      { caption: 'The frame goes to the gateway’s MAC, while the IP destination stays the server.', packets: [{ path: ['pc', 'r'], label: 'MAC rr:01 · IP 203.0.113.10', c: 'blue' }], hl: ['r'] },
      { caption: 'The gateway forwards it onward.', packets: [{ path: ['r', 'net', 's'], label: 'forwarded', c: 'blue' }], hl: ['s'] },
      { caption: 'Without a configured gateway, the PC can reach its own LAN, but every off-subnet destination fails with “Network is unreachable”.', set: { pc: 'gw: (missing)' }, packets: [{ path: ['pc'], label: 'no route!', c: 'red', drop: true }] }
    ]
  }
});

NC.add({
  id: 'routing-table', track: 'routing', title: 'Routing Table (Routes)', short: 'Routing table', layer: 'Layer 3 · Network', level: 'Intermediate',
  aka: ['routes', 'longest prefix match', 'fib', 'rib', 'metric', 'udr', 'route table'],
  summary: 'The list of “to reach this prefix, send it here” entries. The most specific matching prefix always wins.',
  prereqs: ['router', 'default-gateway'], related: ['static-routing', 'ospf', 'bgp', 'subnet'],
  what: `<p>Every host and router has a <b>routing table</b>. Each entry has a destination prefix, a next hop (or a directly connected interface), the outgoing interface, and a metric. Entries come from three sources:</p>
<ul><li><b>Connected</b>: subnets on the device’s own interfaces.</li><li><b>Static</b>: typed in by an admin ([[static-routing]]).</li><li><b>Dynamic</b>: learned from routing protocols ([[ospf|OSPF]], [[bgp|BGP]]).</li></ul>`,
  how: `<p><b>Longest prefix match</b>: among all entries that contain the destination, pick the one with the longest prefix, because it is the most specific. Order in the table doesn’t matter. A /24 beats a /16, which beats the /0 default. Only when two prefixes are equally long do metrics (and, on routers, administrative distance or protocol preference) break the tie.</p>
<table><tr><th>Destination</th><th>Matches</th><th>Winner</th></tr>
<tr><td>10.1.5.9</td><td>10.1.0.0/16, 10.1.5.0/24, 0.0.0.0/0</td><td><b>10.1.5.0/24</b></td></tr>
<tr><td>10.1.7.9</td><td>10.1.0.0/16, 0.0.0.0/0</td><td><b>10.1.0.0/16</b></td></tr>
<tr><td>8.8.8.8</td><td>0.0.0.0/0</td><td><b>default</b></td></tr></table>`,
  analogy: 'Signposts at a junction: “Mumbai Airport Terminal 2 →” beats “Mumbai →”, which beats “All other destinations →”. You follow the most specific sign that applies.',
  basic: { title: 'Read your routing table', html: `<pre><code>$ ip route
default via 192.168.1.1 dev eth0 proto dhcp metric 100
10.8.0.0/16 dev wg0 scope link
192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.42

# Ask the kernel which route a destination would use
$ ip route get 10.8.3.4
10.8.3.4 dev wg0 src 10.8.0.2 uid 1000
# Windows: route print     macOS: netstat -rn</code></pre>` },
  intermediate: { title: 'Effective routes in the cloud and in Kubernetes', html: `<ul><li><b>Azure</b>: <code>az network nic show-effective-route-table -g RG -n vm-nic -o table</code> shows system routes, UDRs and BGP routes merged together. A UDR <code>0.0.0.0/0 → VirtualAppliance 10.0.0.4</code> forces internet traffic through a firewall NVA.</li>
<li><b>AWS</b>: each subnet has one route table, and the most specific route wins there too. <code>local</code> covers the VPC CIDR. <code>0.0.0.0/0 → igw-…</code> makes a subnet public; <code>→ nat-…</code> makes it private with egress.</li>
<li><b>Kubernetes</b>: on a node, <code>ip route</code> shows one route per other node’s pod CIDR (with Calico or kubenet), or a route via the overlay device (with VXLAN-based CNIs).</li></ul>
<pre><code># Policy routing on Linux: traffic from 10.0.2.0/24 uses a different table
ip rule add from 10.0.2.0/24 table 100
ip route add default via 10.0.2.254 table 100</code></pre>` },
  pitfalls: [
    'Assuming the first or top route wins. Prefix length wins, and order is irrelevant.',
    'Adding a broad UDR (0.0.0.0/0) that also captures traffic you didn’t intend, such as platform health probes.'
  ],
  check: [
    { q: 'A table has 10.0.0.0/8 via A and 10.20.0.0/16 via B. Where does 10.20.3.3 go?', a: 'Via B. /16 is more specific than /8.' },
    { q: 'When do metrics matter?', a: 'Only between routes with the same prefix length.' }
  ],
  refs: [
    { t: 'RFC 1812 §5.2.4: Route selection', u: 'https://www.rfc-editor.org/rfc/rfc1812' },
    { t: 'RFC 4632: CIDR', u: 'https://www.rfc-editor.org/rfc/rfc4632' }
  ],
  scene: {
    h: 410,
    nodes: [
      { id: 'r', x: 400, y: 190, icon: 'router', label: 'Router', sub: 'longest prefix wins' },
      { id: 'campus', x: 130, y: 80, icon: 'cloud', label: 'Campus', sub: '10.1.0.0/16' },
      { id: 'branch', x: 130, y: 290, icon: 'cloud', label: 'Branch', sub: '10.1.5.0/24' },
      { id: 'isp', x: 680, y: 190, icon: 'globe', label: 'ISP', sub: '0.0.0.0/0' },
      { id: 'src', x: 400, y: 330, icon: 'pc', label: 'Sender', sub: '' }
    ],
    links: [['r', 'campus', { label: '10.1.0.0/16' }], ['r', 'branch', { label: '10.1.5.0/24' }], ['r', 'isp', { label: 'default' }], ['src', 'r']],
    steps: [
      { caption: '10.1.7.9 matches only 10.1.0.0/16 (and the default). /16 is longer than /0, so the packet goes to Campus.', packets: [{ path: ['src', 'r', 'campus'], label: 'to 10.1.7.9', c: 'blue' }], hl: ['campus'] },
      { caption: '10.1.5.9 matches /16 and /24. The longer prefix, /24, is more specific, so the packet goes to Branch.', packets: [{ path: ['src', 'r', 'branch'], label: 'to 10.1.5.9', c: 'purple' }], hl: ['branch'] },
      { caption: '8.8.8.8 matches nothing specific, so it takes the default route 0.0.0.0/0 to the ISP.', packets: [{ path: ['src', 'r', 'isp'], label: 'to 8.8.8.8', c: 'amber' }], hl: ['isp'] },
      { caption: 'The order of entries in the table doesn’t matter; prefix length does. Metrics only break ties between equal prefixes.', hl: ['r'] }
    ]
  }
});

NC.add({
  id: 'static-routing', track: 'routing', title: 'Static Routing', short: 'Static routing', layer: 'Layer 3 · Network', level: 'Intermediate',
  aka: ['static route', 'ip route add', 'floating static', 'udr', 'return path'],
  summary: 'Routes an admin writes by hand. They are simple, predictable and cheap, but they don’t react when a link fails.',
  prereqs: ['routing-table'], related: ['ospf', 'vpn', 'default-gateway'],
  what: `<p>A <b>static route</b> is a manually configured entry: “to reach 10.2.0.0/16, send to 10.0.0.2”. It is ideal for small networks, stub sites with one exit, default routes toward an ISP, and cloud route tables. Bigger meshes need dynamic routing ([[ospf|OSPF]], [[bgp|BGP]]).</p>`,
  how: `<p>The router installs the route exactly as written. It never checks whether the next hop can actually reach the destination. If a link beyond the next hop fails, traffic is black-holed until someone fixes it, unless you add tracking or a <b>floating static route</b> (a backup with a worse administrative distance).</p>
<p>The classic mistake is forgetting the <b>return path</b>. Routing is per direction: every router on the way back needs a route to the source network too.</p>`,
  analogy: 'Printed directions taped to the dashboard. Perfect until there’s a road closure. Unlike a satnav, they won’t reroute you.',
  basic: { title: 'Add a static route on Linux', html: `<pre><code># Temporary (lost at reboot)
sudo ip route add 10.2.0.0/16 via 10.0.0.2
ip route get 10.2.0.5

# Persistent with netplan
      routes:
        - to: 10.2.0.0/16
          via: 10.0.0.2
# Windows: route -p add 10.2.0.0 mask 255.255.0.0 10.0.0.2</code></pre>` },
  intermediate: { title: 'Backup paths and cloud route tables', html: `<pre><code>! Cisco-style: primary default via ISP-A, floating backup via ISP-B
ip route 0.0.0.0 0.0.0.0 203.0.113.1
ip route 0.0.0.0 0.0.0.0 198.51.100.1 200   ! AD 200, used only if the first disappears</code></pre>
<p>The backup only takes over if the primary route is <i>removed</i>, for example when the interface goes down. If the ISP fails further upstream while your link stays up, you need IP SLA or BFD tracking.</p>
<p><b>Azure UDR example</b>: in the spoke subnet’s route table, <code>10.0.0.0/8 → VirtualAppliance 10.100.0.4</code> sends all internal traffic through a hub firewall. You need a matching route on the firewall side for return traffic, or you get asymmetric routing and the stateful firewall drops the replies.</p>` },
  pitfalls: [
    'Configuring only the forward route, so the replies are dropped.',
    'A static route pointing at a next hop that isn’t directly reachable.',
    'Static routes forgotten in a config for years that silently override newer dynamic routes.'
  ],
  check: [
    { q: 'R1 has a route to the branch, and pings from HQ still fail. What’s the most likely cause?', a: 'There is no return route on the branch side (R2) back to HQ’s network.' },
    { q: 'What makes a static route “floating”?', a: 'A worse administrative distance, so it is installed only when the better route disappears.' }
  ],
  refs: [
    { t: 'RFC 1812: Requirements for IPv4 Routers', u: 'https://www.rfc-editor.org/rfc/rfc1812' },
    { t: 'Linux ip-route(8) manual', u: 'https://man7.org/linux/man-pages/man8/ip-route.8.html' }
  ],
  scene: {
    h: 330,
    zones: [{ x: 20, y: 70, w: 210, h: 210, label: 'HQ 10.1.0.0/16', c: 'blue' }, { x: 570, y: 70, w: 210, h: 210, label: 'Branch 10.2.0.0/16', c: 'green' }],
    nodes: [
      { id: 'pc', x: 110, y: 170, icon: 'pc', label: 'HQ PC', sub: '10.1.0.9' },
      { id: 'r1', x: 310, y: 170, icon: 'router', label: 'R1', sub: 'no route to 10.2/16' },
      { id: 'r2', x: 490, y: 170, icon: 'router', label: 'R2', sub: 'no route to 10.1/16' },
      { id: 'srv', x: 680, y: 170, icon: 'server', label: 'Branch server', sub: '10.2.0.5' }
    ],
    links: [['pc', 'r1'], ['r1', 'r2', { label: '10.0.0.0/30' }], ['r2', 'srv']],
    steps: [
      { caption: 'R1 has no route for 10.2.0.0/16, so it drops the packet and returns ICMP “destination unreachable”.', packets: [{ path: ['pc', 'r1'], label: 'to 10.2.0.5', c: 'red', drop: true }], hl: ['r1'] },
      { caption: 'An admin adds the route on R1: ip route add 10.2.0.0/16 via 10.0.0.2', set: { r1: '10.2/16 via 10.0.0.2' }, hl: ['r1'] },
      { caption: 'The forward path works now.', packets: [{ path: ['pc', 'r1', 'r2', 'srv'], label: 'to 10.2.0.5', c: 'blue' }] },
      { caption: '…but the reply dies at R2, which has no route back to 10.1.0.0/16. Routing is per direction.', packets: [{ path: ['srv', 'r2'], label: 'reply to 10.1.0.9', c: 'red', drop: true }], hl: ['r2'] },
      { caption: 'Add the return route on R2, and the round trip completes.', set: { r2: '10.1/16 via 10.0.0.1' }, packets: [{ path: ['srv', 'r2', 'r1', 'pc'], label: 'reply', c: 'green' }] }
    ]
  }
});

NC.add({
  id: 'ospf', track: 'routing', title: 'OSPF', short: 'OSPF', layer: 'Layer 3 · Network', level: 'Intermediate',
  aka: ['open shortest path first', 'link state', 'igp', 'dijkstra', 'spf', 'lsa', 'area 0'],
  summary: 'Open Shortest Path First: routers share a full map of the network and each one computes the lowest-cost paths. It reroutes automatically when links fail.',
  prereqs: ['static-routing'], related: ['bgp', 'routing-table', 'router'],
  what: `<p><b>OSPF</b> is a <b>link-state interior gateway protocol (IGP)</b>, used <i>inside</i> one organisation’s network. Every router learns the complete topology of its area and independently runs Dijkstra’s shortest-path-first (SPF) algorithm. OSPF runs directly over IP (protocol 89) and uses the multicast addresses 224.0.0.5 and 224.0.0.6.</p>`,
  how: `<ol><li><b>Hello</b>: routers discover neighbors. The default timers on broadcast and point-to-point links are a hello every 10 s and a dead interval of 40 s.</li>
<li><b>Adjacency</b>: neighbors synchronise their databases. MTU, area, timers and authentication must match.</li>
<li><b>Flood LSAs</b>: each router advertises its links and their <b>costs</b> in Link-State Advertisements.</li>
<li><b>SPF</b>: each router computes the lowest-total-cost tree to every destination and installs those routes in its [[routing-table|routing table]].</li>
<li><b>Reconverge</b>: when a link changes, a new LSA floods and everyone reruns SPF.</li></ol>
<p>Cost defaults to reference bandwidth ÷ interface bandwidth. Large networks are split into <b>areas</b>, and every area must connect to the backbone, <b>area 0</b>.</p>`,
  analogy: 'Every driver gets the same live city map with travel times on each road, and each one works out their own fastest route. When a road closes, the map update goes to everyone and they all reroute.',
  basic: { title: 'Two routers with FRRouting', html: `<pre><code># /etc/frr/frr.conf on R1
router ospf
 ospf router-id 1.1.1.1
 network 10.0.12.0/30 area 0      ! link to R2
 network 192.168.1.0/24 area 0    ! R1's LAN

$ sudo vtysh -c "show ip ospf neighbor"
Neighbor ID  Pri State     Dead Time  Address    Interface
2.2.2.2        1 Full/DR   35.012s    10.0.12.2  eth1
$ sudo vtysh -c "show ip route ospf"</code></pre>
<p><code>Full</code> means the databases are synchronised and routes are being exchanged.</p>` },
  intermediate: { title: 'Fix cost and stuck adjacencies', html: `<ul><li><b>Cost trap</b>: with the default 100 Mb/s reference bandwidth, 100 Mb, 1 Gb and 10 Gb links all get cost 1, so OSPF can’t tell them apart. Set <code>auto-cost reference-bandwidth 100000</code> (100 Gb/s) on <i>every</i> router.</li>
<li><b>Stuck in ExStart/Exchange</b>: almost always an MTU mismatch between the neighbors.</li>
<li><b>Stuck in Init/2-Way</b>: hello or dead timers, area ID, subnet or authentication don’t match. On broadcast segments, 2-Way between two DROthers is normal.</li>
<li><b>Faster failover</b>: add BFD for sub-second link failure detection instead of waiting out the 40 s dead interval.</li></ul>` },
  pitfalls: [
    'Inconsistent reference bandwidth across routers, which causes weird path choices.',
    'Putting everything in one giant area, which makes SPF runs and LSA floods expensive.',
    'Running OSPF on user-facing interfaces without making them passive or using authentication.'
  ],
  check: [
    { q: 'Why is OSPF called link-state?', a: 'Routers flood descriptions of their links (state and cost), so every router holds the full map and computes routes itself.' },
    { q: 'Two OSPF neighbors are stuck in ExStart. First thing to check?', a: 'The interface MTU on both sides.' }
  ],
  refs: [
    { t: 'RFC 2328: OSPF Version 2', u: 'https://www.rfc-editor.org/rfc/rfc2328' },
    { t: 'RFC 5340: OSPF for IPv6 (OSPFv3)', u: 'https://www.rfc-editor.org/rfc/rfc5340' },
    { t: 'FRRouting OSPFv2 documentation', u: 'https://docs.frrouting.org/en/latest/ospfd.html' }
  ],
  scene: {
    h: 380,
    nodes: [
      { id: 'r1', x: 120, y: 180, icon: 'router', label: 'R1', sub: '' },
      { id: 'r2', x: 400, y: 70, icon: 'router', label: 'R2', sub: '' },
      { id: 'r3', x: 400, y: 290, icon: 'router', label: 'R3', sub: '' },
      { id: 'r4', x: 680, y: 180, icon: 'router', label: 'R4', sub: 'LAN 10.4.0.0/16' }
    ],
    links: [['r1', 'r2', { label: '10G · cost 1' }], ['r2', 'r4', { label: '10G · cost 1' }], ['r1', 'r3', { label: '1G · cost 10' }], ['r3', 'r4', { label: '1G · cost 10' }]],
    steps: [
      { caption: 'Routers send Hellos to 224.0.0.5 every 10 s to discover neighbors and form adjacencies.', packets: [{ path: ['r1', 'r2'], label: 'Hello', c: 'teal' }, { path: ['r1', 'r3'], label: 'Hello', c: 'teal' }, { path: ['r4', 'r2'], label: 'Hello', c: 'teal' }, { path: ['r4', 'r3'], label: 'Hello', c: 'teal' }] },
      { caption: 'Each router floods Link-State Advertisements describing its links and their costs.', packets: [{ path: ['r1', 'r2', 'r4'], label: 'LSA (R1)', c: 'amber' }, { path: ['r4', 'r3', 'r1'], label: 'LSA (R4)', c: 'amber' }] },
      { caption: 'Every router now holds an identical map of the area, the LSDB.', set: { r1: 'LSDB synced', r2: 'LSDB synced', r3: 'LSDB synced', r4: 'LSDB synced' }, hl: ['r1', 'r2', 'r3', 'r4'] },
      { caption: 'Each one runs Dijkstra’s SPF. From R1, the path via R2 costs 2 and the path via R3 costs 20.', set: { r1: 'best: via R2 (cost 2)' }, hl: ['r1'] },
      { caption: 'Traffic follows the lowest-cost path.', packets: [{ path: ['r1', 'r2', 'r4'], label: 'data → 10.4.0.0/16', c: 'blue' }] },
      { caption: 'The R2–R4 link fails. R2 floods an updated LSA, and every router reruns SPF. This is convergence.', down: [['r2', 'r4']], set: { r2: 'link to R4 DOWN' }, packets: [{ path: ['r2', 'r1'], label: 'LSA update', c: 'red' }, { path: ['r2', 'r1', 'r3'], label: 'LSA update', c: 'red' }] },
      { caption: 'Traffic reroutes via R3 automatically, with no admin involved.', set: { r1: 'best: via R3 (cost 20)' }, packets: [{ path: ['r1', 'r3', 'r4'], label: 'data → 10.4.0.0/16', c: 'blue' }], hl: ['r1'] }
    ]
  }
});

NC.add({
  id: 'bgp', track: 'routing', title: 'BGP', short: 'BGP', layer: 'Application (routes L3)', level: 'Intermediate',
  aka: ['border gateway protocol', 'as path', 'autonomous system', 'asn', 'ebgp', 'ibgp', 'peering', 'rpki'],
  summary: 'Border Gateway Protocol: the policy-driven routing protocol that glues the internet’s roughly 75,000 networks (autonomous systems) together.',
  prereqs: ['routing-table'], related: ['ospf', 'tcp', 'vpn', 'load-balancer'],
  what: `<p>The internet is made of <b>Autonomous Systems (ASes)</b>: networks run by one organisation, such as ISPs, clouds and large enterprises, each with an ASN. <b>BGP</b> is how they tell each other which IP prefixes they can reach. It is a <b>path-vector</b> protocol: each route carries the list of ASes it has passed through (<b>AS_PATH</b>). That list prevents loops and acts as a rough distance.</p>
<p>BGP runs over [[tcp|TCP]] port 179 between configured peers. <b>eBGP</b> runs between different ASes, and <b>iBGP</b> inside one.</p>`,
  how: `<p>Unlike [[ospf|OSPF]], BGP doesn’t hunt for the fastest path. It applies <b>policy</b>. The simplified best-path order (Cisco adds “weight” first):</p>
<ol><li>Highest <b>LOCAL_PREF</b>: your own preference for an exit.</li><li>Locally originated routes.</li><li>Shortest <b>AS_PATH</b>.</li><li>Lowest origin type.</li><li>Lowest <b>MED</b>: a neighbor’s hint about which entry it prefers.</li><li>eBGP over iBGP.</li><li>Lowest IGP cost to the next hop, then tie-breakers.</li></ol>
<p>Networks influence how traffic reaches them by announcing specific prefixes, <b>prepending</b> their ASN to make a path look longer, or using communities. Because anyone can announce anything, origin validation with <b>RPKI</b> (RFC 6811) helps stop hijacks and leaks.</p>`,
  analogy: 'Airlines agreeing on routes. Each one advertises “we fly to these cities, via these partners”. You pick by policy and contracts (preferred partner, fewest layovers), not by the shortest distance on a map.',
  basic: { title: 'A minimal eBGP session (FRRouting)', html: `<pre><code>router bgp 64496
 bgp router-id 192.0.2.2
 neighbor 192.0.2.1 remote-as 64497
 address-family ipv4 unicast
  network 198.51.100.0/24          ! announce our prefix
 exit-address-family

$ sudo vtysh -c "show bgp summary"
Neighbor     V   AS    MsgRcvd MsgSent Up/Down  State/PfxRcd
192.0.2.1    4 64497      1205    1188 02:11:04          912345</code></pre>
<p>A number in <code>State/PfxRcd</code> means the session is Established and receiving prefixes. A word such as <code>Active</code> or <code>Idle</code> means it isn’t up.</p>` },
  intermediate: { title: 'Where DevOps and cloud engineers meet BGP', html: `<ul><li><b>Hybrid cloud</b>: Azure ExpressRoute, AWS Direct Connect and site-to-site [[vpn|VPN gateways]] exchange routes with on-prem over BGP. Advertising overlapping or too-broad prefixes there is a classic outage.</li>
<li><b>Kubernetes</b>: Calico can peer nodes with top-of-rack switches over BGP so pod IPs are routable. MetalLB’s BGP mode announces <code>LoadBalancer</code> IPs to your routers.</li>
<li><b>Anycast</b>: CDNs and DNS providers announce the same prefix from many locations, and BGP delivers each user to the nearest one.</li></ul>
<pre><code># Prefer ISP-A for outbound by raising LOCAL_PREF on routes learned from it
route-map FROM-ISP-A permit 10
 set local-preference 200
router bgp 64496
 address-family ipv4 unicast
  neighbor 192.0.2.1 route-map FROM-ISP-A in</code></pre>` },
  pitfalls: [
    'Announcing prefixes you received from one provider to another (a route leak), which can turn your network into transit for half the internet.',
    'Having no prefix limits or filters on eBGP sessions.',
    'Expecting BGP to fail over quickly by itself. The default hold time is 180 s. Use BFD.'
  ],
  check: [
    { q: 'Which transport and port does BGP use?', a: 'TCP port 179.' },
    { q: 'Two paths have equal LOCAL_PREF. One has AS_PATH 64497 64499, the other 64498 64499 64499 64499. Which wins, and why might the second look like that?', a: 'The first, because its AS_PATH is shorter. The second was probably prepended by AS 64499 to discourage traffic on that path.' }
  ],
  refs: [
    { t: 'RFC 4271: BGP-4', u: 'https://www.rfc-editor.org/rfc/rfc4271' },
    { t: 'RFC 6811: BGP Prefix Origin Validation (RPKI)', u: 'https://www.rfc-editor.org/rfc/rfc6811' },
    { t: 'RFC 5398: AS Numbers for Documentation', u: 'https://www.rfc-editor.org/rfc/rfc5398' },
    { t: 'FRRouting BGP documentation', u: 'https://docs.frrouting.org/en/latest/bgp.html' }
  ],
  scene: {
    h: 380,
    nodes: [
      { id: 'you', x: 120, y: 180, icon: 'cloud', label: 'AS 64496 (you)', sub: '' },
      { id: 't1', x: 400, y: 70, icon: 'cloud', label: 'AS 64497', sub: 'transit A' },
      { id: 't2', x: 400, y: 290, icon: 'cloud', label: 'AS 64498', sub: 'transit B' },
      { id: 'dst', x: 680, y: 180, icon: 'cloud', label: 'AS 64499', sub: '203.0.113.0/24' }
    ],
    links: [['you', 't1', { label: 'eBGP' }], ['you', 't2', { label: 'eBGP' }], ['t1', 'dst', { label: 'eBGP' }], ['t2', 'dst', { label: 'eBGP' }]],
    steps: [
      { caption: 'AS 64499 announces its prefix to both upstreams, prepending its ASN toward AS 64498 so that path looks longer.', packets: [{ path: ['dst', 't1'], label: '203.0.113.0/24 · 64499', c: 'green' }, { path: ['dst', 't2'], label: '· 64499 64499 64499', c: 'amber' }], hl: ['dst'] },
      { caption: 'Each AS adds itself to the AS_PATH and passes the route on over its TCP/179 sessions.', packets: [{ path: ['t1', 'you'], label: 'path 64497 64499', c: 'green' }, { path: ['t2', 'you'], label: 'path 64498 64499 64499 64499', c: 'amber' }] },
      { caption: 'Your router compares them. LOCAL_PREF is equal, so the shortest AS_PATH wins: via AS 64497.', set: { you: 'best: via 64497' }, hl: ['you'] },
      { caption: 'Traffic follows the chosen path. BGP is policy-driven: you could override this with LOCAL_PREF.', packets: [{ path: ['you', 't1', 'dst'], label: 'to 203.0.113.10', c: 'blue' }] },
      { caption: 'The 64497–64499 session drops, and AS 64497 withdraws the route…', down: [['t1', 'dst']], packets: [{ path: ['t1', 'you'], label: 'WITHDRAW 203.0.113.0/24', c: 'red' }], set: { you: 'best: via 64497' } },
      { caption: '…so your router falls back to the remaining path through AS 64498.', set: { you: 'best: via 64498' }, packets: [{ path: ['you', 't2', 'dst'], label: 'to 203.0.113.10', c: 'blue' }], hl: ['you'] }
    ]
  }
});

NC.add({
  id: 'icmp', track: 'routing', title: 'ICMP, Ping & Traceroute', short: 'ICMP / ping', layer: 'Layer 3 · Network', level: 'Beginner',
  aka: ['ping', 'traceroute', 'tracert', 'mtr', 'echo request', 'time exceeded', 'unreachable', 'icmpv6'],
  summary: 'The Internet Control Message Protocol carries errors and diagnostics. Ping and traceroute are built on it, and Path MTU Discovery depends on it.',
  prereqs: ['router'], related: ['encapsulation', 'firewall', 'ipv6'],
  what: `<p><b>ICMP</b> is IP’s companion for control messages. It has no ports. Messages have a <b>type</b> and a <b>code</b>:</p>
<table><tr><th>Type</th><th>Meaning</th><th>Used by</th></tr>
<tr><td>8 / 0</td><td>Echo request / reply</td><td><code>ping</code></td></tr>
<tr><td>3</td><td>Destination unreachable (code 4 = fragmentation needed)</td><td>Routers, firewalls, PMTUD</td></tr>
<tr><td>11</td><td>Time exceeded (TTL hit 0)</td><td><code>traceroute</code></td></tr></table>
<p>[[ipv6|IPv6]] uses ICMPv6, which also carries Neighbor Discovery and is therefore <b>essential</b>, not optional.</p>`,
  how: `<p><b>Traceroute</b> exploits the [[router|TTL]]. It sends probes with TTL=1, 2, 3 and so on. Each router that decrements a probe to 0 sends back a Time Exceeded message, revealing its address and the round-trip time. Linux and macOS traceroute send UDP probes by default; Windows <code>tracert</code> sends ICMP echoes. Both rely on the ICMP replies.</p>`,
  analogy: 'Sonar plus a delivery-failure note. Ping is “are you there?”. Traceroute sends letters that self-destruct after 1, 2, 3 stops, and each post office that destroys one mails you a note saying where it happened.',
  basic: { title: 'Ping and read the output', html: `<pre><code>$ ping -c 4 192.0.2.1
64 bytes from 192.0.2.1: icmp_seq=1 ttl=63 time=1.21 ms
...
4 packets transmitted, 4 received, 0% packet loss
rtt min/avg/max/mdev = 1.10/1.25/1.41/0.11 ms</code></pre>
<p><code>ttl=63</code> tells you the reply crossed one router (it most likely started at 64). Loss and jitter (<code>mdev</code>) matter more than a single latency number.</p>` },
  intermediate: { title: 'Find where packets die with mtr', html: `<pre><code>$ mtr -n -c 100 -r 203.0.113.10
HOST              Loss%  Snt  Avg  Best  Wrst
1. 192.168.1.1     0.0%  100  1.1   0.9   3.0
2. 100.64.0.1      0.0%  100  8.2   7.6  15.1
3. 198.51.100.33  40.0%  100 12.0  10.8  40.2   &lt;- loss here only…
4. 203.0.113.10    0.0%  100 14.3  13.9  18.4   &lt;- …but not at the destination</code></pre>
<p>Loss at a middle hop that <b>doesn’t continue</b> to later hops is just that router rate-limiting ICMP replies to protect its CPU. That is not a problem. Loss that starts at a hop and <b>persists to the end</b> is real. Also: blocking ICMP type 3 code 4 (or ICMPv6 Packet Too Big) breaks Path MTU Discovery, and large transfers hang.</p>` },
  pitfalls: [
    'Concluding “host down” because ping fails. Many hosts and cloud firewalls block echo. Test the real port with TCP instead.',
    'Panicking over mid-path loss in traceroute or mtr that doesn’t persist.',
    'Blocking all ICMP for “security”, which breaks PMTUD and IPv6.'
  ],
  check: [
    { q: 'Which ICMP message makes traceroute work?', a: 'Type 11, Time Exceeded, sent by each router that decrements the TTL to 0.' },
    { q: 'Ping to a server fails but https://server works. Is the server down?', a: 'No. ICMP echo is probably filtered, and the TCP service is fine.' }
  ],
  refs: [
    { t: 'RFC 792: Internet Control Message Protocol', u: 'https://www.rfc-editor.org/rfc/rfc792' },
    { t: 'RFC 4443: ICMPv6', u: 'https://www.rfc-editor.org/rfc/rfc4443' },
    { t: 'RFC 1191: Path MTU Discovery', u: 'https://www.rfc-editor.org/rfc/rfc1191' }
  ],
  scene: {
    h: 300,
    nodes: [
      { id: 'pc', x: 90, y: 150, icon: 'laptop', label: 'You', sub: '' },
      { id: 'r1', x: 300, y: 150, icon: 'router', label: 'R1', sub: '192.168.1.1' },
      { id: 'r2', x: 510, y: 150, icon: 'router', label: 'R2', sub: '100.64.0.1' },
      { id: 's', x: 715, y: 150, icon: 'server', label: 'Target', sub: '203.0.113.10' }
    ],
    links: [['pc', 'r1'], ['r1', 'r2'], ['r2', 's']],
    steps: [
      { caption: 'ping: ICMP Echo Request (type 8) to the target.', packets: [{ path: ['pc', 'r1', 'r2', 's'], label: 'Echo Request', c: 'blue' }] },
      { caption: 'The target answers with an Echo Reply (type 0). Round-trip time is measured.', packets: [{ path: ['s', 'r2', 'r1', 'pc'], label: 'Echo Reply · 14 ms', c: 'green' }] },
      { caption: 'traceroute: the first probe has TTL=1. R1 decrements it to 0 and drops it…', packets: [{ path: ['pc', 'r1'], label: 'probe TTL=1', c: 'amber', drop: true }], hl: ['r1'] },
      { caption: '…and reports back with Time Exceeded, which reveals hop 1.', packets: [{ path: ['r1', 'pc'], label: 'Time Exceeded (R1)', c: 'purple' }], set: { pc: 'hop1 = R1' } },
      { caption: 'Next probe, TTL=2: it survives R1 and dies at R2.', packets: [{ path: ['pc', 'r1', 'r2'], label: 'probe TTL=2', c: 'amber', drop: true }], hl: ['r2'] },
      { caption: 'R2 reports back, revealing hop 2.', packets: [{ path: ['r2', 'r1', 'pc'], label: 'Time Exceeded (R2)', c: 'purple' }], set: { pc: 'hop2 = R2' } },
      { caption: 'The probe with TTL=3 survives both routers and reaches the target.', packets: [{ path: ['pc', 'r1', 'r2', 's'], label: 'probe TTL=3', c: 'amber' }], hl: ['s'] },
      { caption: 'The target answers (port unreachable or echo reply), so traceroute knows it has arrived and stops.', packets: [{ path: ['s', 'r2', 'r1', 'pc'], label: 'reached ✓', c: 'green' }], set: { pc: '3 hops' } }
    ]
  }
});
