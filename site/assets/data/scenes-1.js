/* Beginner diagram text, part 1: Foundations, Local network, IP addressing.
   NC.sceneText(id, intro, [[title, caption, {say:{at,text}, l:[labels]}], ...]) — one entry per scene step, in order. */

NC.sceneText('osi-model', 'Left: your computer sending a web request. Right: the web server receiving it. Each bar is one layer. Watch the request travel down your layers, across the cable, and up the server’s layers.', [
  ['The app creates the message', 'Your browser writes a request like “please send me the home page”. At this point it is just plain data. The top three layers prepare it: they format it, encrypt it if needed, and keep track of the conversation.', { say: { at: 's7', text: 'GET /index.html' } }],
  ['Transport adds port numbers', 'Layer 4 wraps the data and adds port numbers: which program sent it, and which program should receive it (443 for a secure website). It also numbers the pieces so they can be put back in order.', { l: ['ports + data'] }],
  ['Network adds IP addresses', 'Layer 3 adds the source and destination IP addresses, like writing the full postal address on an envelope. Routers use this to find the way across the internet.', { l: ['IP | ports | data'] }],
  ['Data link adds MAC addresses', 'Layer 2 adds the MAC addresses for the very next device on this local network (usually your router), plus a checksum to detect damage. Now it is a “frame”.', { l: ['MAC | IP | ports | data'] }],
  ['Physical sends the bits', 'Layer 1 turns the frame into signals: electrical pulses on a cable, light in a fibre, or radio waves for Wi-Fi. On the wire it is just 1s and 0s.', { l: ['1 0 1 1 0 0 1…'] }],
  ['The server unwraps it, layer by layer', 'On the server, each layer reads and removes only its own label: Data link checks the MAC and checksum, Network checks the IP address, Transport uses the port to find the right program.', { l: ['removing labels…'] }],
  ['The web server receives the request', 'The web server program gets exactly the message your browser wrote, without ever needing to know about cables, MAC addresses or routing. That separation of jobs is the whole point of layers.', { say: { at: 'r7', text: 'Got it!' } }]
]);

NC.sceneText('tcp-ip-model', 'Host A (left) sends a web request to Host B (right) through one router in the middle. Notice that the router only uses its bottom two layers. It never looks at the application data.', [
  ['Host A wraps the request', 'Host A’s four layers each add their label: Transport adds ports, Internet adds IP addresses, Link adds MAC addresses.', { l: ['adding labels'] }],
  ['The frame goes to the router', 'The frame travels over the cable to the router, Host A’s “default gateway”, because Host B is on a different network.', { l: ['frame'] }],
  ['The router reads only the IP address', 'The router removes the Link-layer wrapper and looks only at the destination IP address. It does not open the transport or application layers. Your data stays untouched.', { say: { at: 'r2', text: 'Destination is Host B’s network' }, l: ['IP packet'] }],
  ['It re-wraps the packet for the next link', 'After choosing the next hop, the router lowers the packet’s TTL by one (a safety counter against loops) and wraps it in a brand-new frame with new MAC addresses for the next cable.', { l: ['new frame'] }],
  ['The frame reaches Host B', 'The new frame crosses the second link to Host B. On a real internet path this hop-by-hop process repeats at every router, often 10–20 times.', { l: ['frame'] }],
  ['Host B unwraps everything', 'Host B uses all four layers in reverse to unwrap the request and hand it to the web server program listening on port 443.', { l: ['HTTP request'] }]
]);

NC.sceneText('encapsulation', 'Each bar is one layer of the same computer. Watch a web request pick up a new header (label) at every layer on the way down, then lose them again on the way up at the receiver.', [
  ['Start with the data', 'The application creates the actual content: an HTTP request asking for /index.html. This is called the payload, the part you actually care about.'],
  ['Add a TCP header (20 bytes)', 'The transport layer adds about 20 bytes: source and destination ports, plus sequence numbers so the receiver can reorder pieces. Data plus this header is called a segment.', { l: ['payload'] }],
  ['Add an IP header (20 bytes)', 'The network layer adds about 20 more bytes: source and destination IP addresses and a TTL counter. Now it is called a packet.', { l: ['segment'] }],
  ['Add an Ethernet header and trailer (18 bytes)', 'The data link layer adds MAC addresses at the front and a checksum (FCS) at the end to detect damage. Now it is called a frame. Normal Ethernet allows the packet inside to be at most 1500 bytes, the MTU.', { l: ['packet'] }],
  ['Send it as bits', 'The physical layer converts the frame into signals on the wire. Notice that around 58 bytes of every full-size frame are labels, not your data, and tunnels like VPNs add even more.', { l: ['frame'] }],
  ['The receiver peels it in reverse', 'At the other end each layer removes its own header and passes the rest up, until the application receives the original payload. This unwrapping is called decapsulation.', { l: ['unwrapping'] }]
]);

NC.sceneText('ethernet', 'Two computers connected by cables to a switch. Watch a normal frame get delivered, then see what happens to a frame damaged on the way.', [
  ['Host A sends a frame', 'Host A builds a frame: “to” MAC address (B), “from” MAC address (A), a label saying what is inside (an IPv4 packet), the data, and a checksum at the end.', { l: ['to B | from A | data | checksum'] }],
  ['The switch delivers it to B only', 'The switch reads the destination MAC address and sends the frame out of the single port where Host B is plugged in, not to everyone.', { l: ['to B | from A | data | checksum'] }],
  ['B checks the checksum', 'Host B recalculates the checksum from the data it received. It matches, so the frame arrived undamaged and the data is passed up to the next layer.', { say: { at: 'b', text: 'Checksum OK ✓' } }],
  ['A damaged frame is thrown away', 'Electrical noise (say, from a damaged cable) corrupts the next frame. The checksum no longer matches, so it is silently dropped. Ethernet never resends; TCP, higher up, notices the gap and resends the data.', { l: ['damaged frame'] }]
]);

NC.sceneText('wifi', 'A phone that is already connected, a laptop that wants to join, the Wi-Fi access point, and the router behind it. Watch the laptop discover the network, prove it knows the password, and get an IP address.', [
  ['The access point announces itself', 'About ten times a second the access point broadcasts a “beacon”: “I am HomeNet, on channel 36, secured with WPA3”. This is how your device builds its list of available networks.', { l: ['I am HomeNet', 'I am HomeNet'] }],
  ['The laptop asks to join', 'You pick HomeNet, and the laptop sends a request to connect (associate) to this access point.', { l: ['Can I join?'] }],
  ['The access point accepts', 'The access point agrees to the association. The laptop is now linked by radio, but nothing is encrypted yet.', { l: ['Yes, joined'] }],
  ['They prove the password, without sending it', 'A short four-message handshake proves both sides know the Wi-Fi password, without ever transmitting it, and creates fresh encryption keys just for this session. From now on everything over the air is encrypted.', { l: ['handshake 1 & 3', 'handshake 2 & 4'], say: { at: 'lap', text: 'Encrypted ✓' } }],
  ['The laptop asks for an IP address', 'Having a radio link is not enough to use the internet. The laptop broadcasts a DHCP request for an IP address, and the access point passes it to the router.', { l: ['Need an IP address'] }],
  ['The router hands out an address', 'The router’s DHCP server gives the laptop 192.168.1.23, plus the gateway and DNS settings. The laptop is now online.', { l: ['Use 192.168.1.23'] }]
]);

NC.sceneText('mac-address', 'A PC on one network, a router, and a server on another network. Watch closely: the MAC addresses change at the router, but the IP addresses stay the same.', [
  ['Hop 1: addressed to the router’s MAC', 'The PC wants the server (IP 10.0.2.9). The server is on another network, so the frame is addressed to the router’s MAC (rr:01), while the IP packet inside is addressed to the server.', { l: ['MAC → router | IP → server'] }],
  ['The router drops the old MAC labels', 'The router throws away the old frame header. MAC addresses only mean something on one local link, so they are useless beyond it.', { say: { at: 'r', text: 'New link, new MAC labels' } }],
  ['Hop 2: new MAC addresses, same IP addresses', 'The router builds a new frame: from its own MAC (rr:02) to the server’s MAC (ss:09). The IP addresses inside are unchanged. The final destination never changes, only the next hop does.', { l: ['MAC → server | IP → server'] }],
  ['The reply works the same way', 'The server’s reply goes to the router’s MAC first, then the router re-labels it for the PC. The server never learns the PC’s MAC address.', { l: ['reply'] }]
]);

NC.sceneText('switch', 'A brand-new switch with three computers plugged in. Its MAC address table starts empty. Watch it learn who is on which port just by watching traffic.', [
  ['A sends to B, and the switch learns', 'A frame from A arrives on port 1. The switch notes the sender: “MAC A lives on port 1”.', { l: ['from A to B'] }],
  ['Unknown destination: flood', 'The switch doesn’t know where B is yet, so it sends a copy out of every other port (flooding). B accepts it; C sees it isn’t for C and discards it.', { l: ['from A to B', 'from A to B'] }],
  ['B replies, and the switch learns again', 'B’s reply arrives on port 2. The switch learns “MAC B lives on port 2”.', { l: ['from B to A'] }],
  ['Known destination: deliver directly', 'The switch already knows A is on port 1, so the reply goes only there. No flooding needed.', { l: ['from B to A'] }],
  ['From now on, direct delivery only', 'A and B now talk port-to-port, and C never sees their traffic. This is what makes switches faster and more private than old hubs.', { l: ['from A to B'] }],
  ['Entries expire after a while', 'If a device stays silent for about 5 minutes, its entry is forgotten. That keeps the table correct when devices move to another port.']
]);

NC.sceneText('arp', 'A PC that knows the router’s IP address (192.168.1.1) but not its MAC address. Watch it ask everyone on the local network, using ARP.', [
  ['The PC shouts a question', 'The PC sends a broadcast, a message to every device on the local network: “Who has 192.168.1.1? Please tell 192.168.1.42.”', { l: ['Who has 192.168.1.1?'] }],
  ['Everyone hears it, and only the owner cares', 'The switch floods the broadcast to all ports. The other PC reads it, sees that 192.168.1.1 isn’t its address, and ignores it.', { l: ['Who has .1?', 'Who has .1?'] }],
  ['The router answers directly', 'The router recognises its own IP and replies only to the PC: “192.168.1.1 is at MAC 11:22:33:44:55:66.”', { l: ['I am .1, my MAC is 11:22…'] }],
  ['The answer is remembered', 'The PC saves the answer in its ARP cache for a few minutes, so it doesn’t have to ask again for every packet.', { say: { at: 'pc', text: 'Saved: .1 = 11:22…' } }],
  ['Now real traffic can flow', 'With the MAC address known, the PC can put its IP packets into frames addressed to the router and send them.', { l: ['IP packet'] }]
]);

NC.sceneText('vlan', 'One physical switch split into two virtual networks: VLAN 10 (blue, hosts A and B) and VLAN 20 (amber, host C). A router connects to the switch over a trunk link that carries both VLANs.', [
  ['Broadcasts stay inside their VLAN', 'A sends a broadcast. The switch only delivers it to ports in VLAN 10, so B gets it and C never does, even though all three share the same switch.', { l: ['broadcast'] }],
  ['To reach another VLAN, go to the router', 'A wants to talk to C in VLAN 20. VLANs are separated on purpose, so the frame goes up the trunk to the router, carrying a small tag that says “VLAN 10”.', { l: ['tagged VLAN 10'] }],
  ['The router routes it into VLAN 20', 'The router passes the traffic between the two networks. This is also where firewall rules can decide whether it is allowed. It sends the frame back down, now tagged “VLAN 20”.', { l: ['tagged VLAN 20'] }],
  ['The switch removes the tag and delivers', 'The switch strips the tag and delivers a normal frame to C. C never knows VLANs exist.', { l: ['normal frame'] }]
]);

NC.sceneText('ip-address', 'A laptop on a home network, the home router, the internet, and a server far away. Watch how the IP address tells every device where the packet must finally go.', [
  ['An address has two parts', 'The laptop’s address 192.168.1.42/24 means: network 192.168.1 (the “street”) and device 42 (the “house number”). The /24 says where the split is.', { say: { at: 'pc', text: 'I am 192.168.1.42' } }],
  ['Not local, so send it to the router', 'The server, 203.0.113.10, is not on the 192.168.1 network, so the laptop hands the packet to its default gateway, the home router.', { l: ['from .42 to 203.0.113.10'] }],
  ['Private addresses swapped, then routed', 'Addresses like 192.168.x.x are private and can’t travel on the internet, so the router swaps in your home’s public address (NAT). Every router after that looks only at the destination IP to choose the next step.', { l: ['from public IP to 203.0.113.10'] }],
  ['The reply finds its way home', 'The server replies to your public address, and your router remembers which device asked, so it forwards the reply to the laptop.', { l: ['reply'] }]
]);

NC.sceneText('ipv6', 'A device joining an IPv6 network. Unlike IPv4, it can create its own global address without a DHCP server. This is called SLAAC.', [
  ['It starts with a local-only address', 'On power-up the device immediately gives itself an fe80:: “link-local” address. It works only on this local network, but it’s enough to ask questions.', { say: { at: 'h', text: 'fe80::a1b2 (local only)' } }],
  ['It asks for routers', 'It sends a Router Solicitation to a special group address that all routers listen to: “Are there any routers here?”', { l: ['Any routers here?'] }],
  ['The router shares the network prefix', 'The router replies with a Router Advertisement: “This network is 2001:db8:1::/64, and you can use me as your gateway.”', { l: ['Network is 2001:db8:1::/64'] }],
  ['The device builds its own address', 'It combines that 64-bit network prefix with its own (usually random) 64-bit identifier to form a full, globally unique address.', { say: { at: 'h', text: 'My address: 2001:db8:1::5c1a…' } }],
  ['It checks nobody else has it', 'Before using it, the device asks “is anyone already using this address?” (Duplicate Address Detection). No answer means it is free.', { l: ['Anyone using this?'] }],
  ['Online, with no NAT needed', 'The device can now reach the internet directly with its own global address. A firewall, not NAT, keeps unwanted incoming traffic out.', { l: ['IPv6 packet'] }]
]);

NC.sceneText('subnet', 'Two subnets joined by a router: 192.168.1.0/24 on the left and 192.168.2.0/24 on the right. Watch host A decide whether each destination is local or remote.', [
  ['Is B on my network?', 'A (192.168.1.42/24) compares B’s address, 192.168.1.50. The first three numbers (the /24 part) match, so B is on the same subnet.', { say: { at: 'a', text: 'Same subnet → direct' } }],
  ['Same subnet: deliver directly', 'A finds B’s MAC address with ARP and sends the frame through the switch. No router is involved.', { l: ['direct'] }],
  ['Is the server on my network?', 'The server is 192.168.2.20. Its network part (192.168.2) differs from A’s (192.168.1), so it is on another subnet.', { say: { at: 'a', text: 'Different subnet → gateway' } }],
  ['Different subnet: go through the router', 'A sends the packet to its default gateway, the router, which forwards it into the 192.168.2.0/24 network to the server.', { l: ['via the router'] }]
]);

NC.sceneText('static-ip', 'A printer with a fixed (static) IP address, a router running DHCP, and a laptop that someone manually gave the same address by mistake.', [
  ['The printer has a fixed address', 'The printer is always 192.168.1.10, so every computer knows where to find it. Nobody tracks this automatically: it was typed in by hand.', { say: { at: 'pr', text: 'Always 192.168.1.10' } }],
  ['Someone reuses .10 by mistake', 'A laptop is manually set to 192.168.1.10 too. Before using it, modern systems first send a probe: “is anyone already using .10?”', { l: ['Anyone using .10?'] }],
  ['The probe reaches every device', 'The switch passes the question to everyone on the network, including the printer.', { l: ['Anyone using .10?', 'Anyone using .10?'] }],
  ['Conflict detected', 'The printer answers “.10 is me!”. The laptop now knows the address is taken. Without this check, both devices would lose connections at random.', { l: ['.10 is me!'] }],
  ['The fix: plan your static addresses', 'Give each static device a unique address outside the DHCP range (here .100–.200), and write it down, or use a DHCP reservation instead.']
]);

NC.sceneText('dhcp', 'A new laptop with no IP address joins the network. A DHCP server hands out addresses automatically, in four messages remembered as D-O-R-A.', [
  ['D: Discover, “I need an address”', 'The laptop has no IP yet, so it broadcasts to everyone: “Is there a DHCP server here? I need settings.”', { l: ['Any DHCP server?'] }],
  ['O: Offer, “you can have .123”', 'The server picks a free address from its pool and offers it, along with the subnet mask, gateway, DNS server and how long the lease lasts.', { l: ['Offer: 192.168.1.123'] }],
  ['R: Request, “yes, I’ll take it”', 'The laptop accepts. It broadcasts this too, so any other DHCP servers know their offers weren’t chosen.', { l: ['I’ll take .123'] }],
  ['A: Acknowledge, “it’s yours”', 'The server confirms the lease. The laptop configures its address, gateway and DNS, and is ready to use the network.', { l: ['Confirmed (24 h lease)'] }],
  ['Halfway through: renew', 'At 50% of the lease time the laptop quietly asks the same server to extend it, so it usually keeps the same address.', { l: ['Please extend my lease'] }],
  ['Lease extended', 'The server agrees and the clock restarts. If the server ever stops answering, the laptop eventually asks any DHCP server.', { l: ['Extended ✓'] }]
]);

NC.sceneText('nat', 'Two devices at home (A and B) share one public IP address, 198.51.100.7. Watch the router rewrite addresses and keep a table so replies reach the right device.', [
  ['A sends a request', 'Laptop A (private address .42, port 51000) connects to a website on port 443.', { l: ['from .42:51000'] }],
  ['The router swaps in the public address', 'Private addresses can’t travel on the internet, so the router rewrites the sender as its public IP and a free port (40001), and writes this mapping in its table.', { l: ['from 198.51.100.7:40001'] }],
  ['B sends a request too', 'Phone B (private .43) happens to use the same source port, 51000. That’s no problem.', { l: ['from .43:51000'] }],
  ['B gets a different public port', 'The router uses a different public port (40002) for B. Port numbers are how one public address is shared by many devices.', { l: ['from 198.51.100.7:40002'] }],
  ['A reply arrives', 'The website replies to 198.51.100.7, port 40002.', { l: ['to port 40002'] }],
  ['The table says it belongs to B', 'The router looks up port 40002, finds “that’s B”, rewrites the destination to 192.168.1.43:51000, and forwards it. A never sees it.', { l: ['to .43:51000'] }],
  ['Uninvited traffic is dropped', 'A packet arrives that nobody inside asked for. There is no table entry, so the router doesn’t know who it’s for and drops it, unless you set up port forwarding.', { l: ['uninvited'] }]
]);
