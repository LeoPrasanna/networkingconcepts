/* Beginner explanations: IP addressing + Routing. */

NC.explain('ip-address', [
  ['The problem: finding one computer among billions', `<p>A [[mac-address|MAC address]] is fine for finding a device on your local network, but it's useless for finding a computer on the other side of the world. MAC addresses are handed out by manufacturer, not by location, so there's no way to know where <code>3c:22:fb:12:34:56</code> lives. The internet needed addresses that work like postal addresses, where the address itself tells you roughly <b>where</b> to send something. Those are <b>IP addresses</b>.</p>`],
  ['What an IP address is', `<p>An IPv4 address is a <b>32-bit number</b>, written as four numbers from 0 to 255 separated by dots, like <code>192.168.1.42</code>. It is given to a network interface, either automatically by [[dhcp|DHCP]] or by hand (a [[static-ip|static IP]]).</p>
<p>Every IP address has two parts:</p>
<ul><li>The <b>network part</b> says which network the device is on, like the city and street in a postal address.</li>
<li>The <b>host part</b> says which device on that network, like the house number.</li></ul>
<p>Where the split happens is set by the <b>prefix length</b> (the <code>/24</code> you often see), explained in [[subnet|Subnet & CIDR]]. In <code>192.168.1.42/24</code>, the network is <code>192.168.1</code> and the host is <code>42</code>.</p>`],
  ['Why the network/host split is so powerful', `<p>Because addresses are grouped by network, routers don't need to know about every single computer. A router in Mumbai only needs to know "all addresses starting with 203.0.113 are that way". One rule covers thousands of devices. That's how the internet's routers can handle billions of devices with routing tables of "only" about a million entries.</p>`],
  ['Public vs private addresses', `<p>There are only about 4.3 billion IPv4 addresses, which isn't enough for every phone, laptop and smart bulb on Earth. To cope, some ranges are reserved as <b>private</b>. Anyone can use them inside their own network, but they aren't reachable from the internet:</p>
<ul><li><code>10.0.0.0</code> to <code>10.255.255.255</code></li><li><code>172.16.0.0</code> to <code>172.31.255.255</code></li><li><code>192.168.0.0</code> to <code>192.168.255.255</code> (almost every home network)</li></ul>
<p>Your laptop at home has a private address like 192.168.1.42. When it talks to the internet, your router swaps it for the one <b>public</b> address your ISP gave you, using [[nat|NAT]]. That's why "what is my IP?" websites show a different number from your laptop's settings.</p>
<p>A few other special ones are worth knowing: <code>127.0.0.1</code> is "this computer itself" (localhost), and <code>169.254.x.x</code> means the device <b>failed</b> to get an address from DHCP and gave itself a placeholder.</p>`],
  ['How a packet uses the IP address', `<p>Before sending, your computer asks one question: <b>is the destination on my own network?</b> If yes, it delivers directly on the LAN. If not, it hands the packet to its [[default-gateway|default gateway]]. From there, each [[router]] looks only at the destination IP address and forwards the packet one step closer, until it reaches the destination network.</p>`],
  ['Where you meet it', `<ul><li>Your device's network settings, and <code>ipconfig</code> or <code>ip addr</code>.</li>
<li>Router admin pages, firewall rules ("allow 10.0.0.0/8"), cloud VNet/VPC address ranges.</li>
<li>Server logs show the client IP. Behind a [[proxy]] or [[load-balancer|load balancer]] that may be the proxy's address instead of the real user's.</li></ul>`],
  ['Key takeaway', `<p>An IP address is a location-style address for a device: network part plus host part. Routers forward packets by looking at the destination IP. Private ranges are reused inside homes and companies and translated to public addresses by NAT. [[ipv6|IPv6]] is the long-term fix for running out of addresses.</p>`]
]);

NC.explain('ipv6', [
  ['Why IPv6 had to exist', `<p>IPv4 gives about 4.3 billion addresses. In the 1980s that seemed endless. Today there are far more phones, laptops, servers and smart devices than that, and the regional internet registries handed out their last big blocks of IPv4 years ago. Tricks like [[nat|NAT]] stretch the supply, but they add complexity and break some applications.</p>
<p><b>IPv6</b> is the permanent fix. It uses <b>128-bit</b> addresses, giving about 340 undecillion (3.4 × 10<sup>38</sup>) of them, enough to give every device its own public address with room to spare.</p>`],
  ['What an IPv6 address looks like', `<p>IPv6 addresses are written as eight groups of four hexadecimal digits: <code>2001:0db8:0000:0000:0000:ff00:0042:8329</code>. Two shortcuts make them easier to read:</p>
<ul><li>Leading zeros in a group can be dropped: <code>0db8</code> becomes <code>db8</code>.</li>
<li>One run of all-zero groups can be replaced with <code>::</code>.</li></ul>
<p>So that address becomes <code>2001:db8::ff00:42:8329</code>. Like IPv4, there's a network part and a host part. On a normal LAN the split is always in the middle, a <b>/64</b>: 64 bits for the network and 64 bits for the device.</p>`],
  ['How devices get an IPv6 address by themselves', `<p>One of IPv6's nicest features is that devices can configure themselves without a [[dhcp|DHCP]] server. This is called <b>SLAAC</b>:</p>
<ol><li>The device immediately creates a <b>link-local</b> address starting with <code>fe80::</code>, which works only on the local network.</li>
<li>It asks "are there any routers here?" The router replies with a <b>Router Advertisement</b> that includes the network's prefix, for example <code>2001:db8:1::/64</code>.</li>
<li>The device adds its own 64-bit identifier (usually random, for privacy) to make a full global address.</li>
<li>It checks that nobody else is already using that address, then starts using it.</li></ol>
<p>IPv6 also replaces [[arp|ARP]] with <b>Neighbor Discovery</b>, and it has no broadcast at all. Instead it uses multicast, which only reaches devices that care.</p>`],
  ['No NAT, but still protected', `<p>With IPv6, your laptop can have a real public address, so there's no need for NAT. Some people worry this means "exposed to the internet". In practice your router's <b>[[firewall]]</b> still blocks unsolicited incoming connections by default. NAT was never a real security feature; the firewall is.</p>`],
  ['Where you meet it', `<ul><li><b>Mobile networks</b>: most Indian and global mobile carriers (Jio, Airtel, T-Mobile and others) give phones IPv6 addresses today.</li>
<li><b>Home broadband</b> increasingly supports it. Run <code>curl -6 ifconfig.me</code> to check.</li>
<li><b>Dual stack</b>: most networks run IPv4 and IPv6 side by side. Your device tries both and uses whichever works.</li>
<li><b>Cloud and Kubernetes</b> support dual-stack VNets, VPCs and clusters, which matters as IPv4 addresses get more expensive.</li></ul>`],
  ['Key takeaway', `<p>IPv6 solves IPv4 exhaustion with 128-bit addresses written in hex. LANs are /64. Devices can configure themselves with SLAAC. ARP and broadcast are replaced by Neighbor Discovery and multicast, and firewalls, not NAT, provide protection.</p>`]
]);

NC.explain('subnet', [
  ['The problem: how does a device know who is "local"?', `<p>When your laptop wants to send something to <code>192.168.1.50</code>, should it deliver it directly over the local network, or hand it to the router? It needs a rule to decide which addresses are "on my network" and which are "somewhere else". That rule is the <b>subnet</b>.</p>`],
  ['What a subnet is', `<p>A subnet (sub-network) is a <b>range of IP addresses that share the same network part</b>. It's written in <b>CIDR notation</b>: an address, a slash, and a number. <code>192.168.1.0/24</code> means "the first 24 bits are the network; the rest identify devices". The same thing is sometimes written as a <b>subnet mask</b>, <code>255.255.255.0</code>.</p>
<p>A <code>/24</code> covers 192.168.1.0 to 192.168.1.255, which is 256 addresses. Two of them are reserved: the first (<code>.0</code>) names the network itself, and the last (<code>.255</code>) is the broadcast address. That leaves <b>254 usable addresses</b> for devices.</p>
<p>The bigger the number after the slash, the <b>smaller</b> the network: a /24 has 256 addresses, a /26 has 64, a /28 has 16. The rule is 2 raised to the power of (32 minus the prefix).</p>`],
  ['How the "local or remote?" decision works', `<p>Your laptop is <code>192.168.1.42/24</code>. Before sending anything, it compares the destination's network part with its own:</p>
<ul><li><code>192.168.1.50</code> has the same first 24 bits (192.168.1), so it's <b>local</b>. Deliver directly with [[arp|ARP]] and the [[switch]].</li>
<li><code>192.168.2.20</code> has a different network part (192.168.2), so it's <b>remote</b>. Send it to the [[default-gateway|default gateway]].</li>
<li><code>8.8.8.8</code> is <b>remote</b> too, so it also goes to the gateway.</li></ul>
<p>Technically, the computer performs a binary AND of the address with the mask and compares the results. The idea is simply "same street or not?"</p>`],
  ['Why we split networks into subnets', `<ul><li><b>Organisation</b>: one subnet for staff, one for servers, one for guests, often matching [[vlan|VLANs]].</li>
<li><b>Security</b>: traffic between subnets passes through a [[router]] or [[firewall]], where you can control it.</li>
<li><b>Efficiency</b>: broadcasts stay inside their subnet instead of reaching every device.</li>
<li><b>Address planning</b>: you can hand out right-sized blocks, like a /28 for 11 load balancers or a /20 for 4,000 Kubernetes pods.</li></ul>`],
  ['Where you meet it', `<ul><li><b>Every device's network settings</b> show an address plus a mask or prefix.</li>
<li><b>Cloud</b>: creating an Azure VNet or AWS VPC means choosing a range like 10.0.0.0/16 and carving it into subnets. Azure and AWS each reserve 5 addresses per subnet, so a /28 gives you 11 usable, not 14.</li>
<li><b>Kubernetes</b>: pod and service address ranges are subnets. If you size them too small you run out of addresses for pods.</li>
<li><b>Connecting networks</b> (VPN, peering): if both sides use the same subnet, say 10.0.0.0/16, they can't be connected. Planning address ranges early avoids painful re-addressing later.</li></ul>`],
  ['Key takeaway', `<p>A subnet is a block of addresses sharing a network part, written like 192.168.1.0/24. Devices use it to decide "deliver directly" or "send to the gateway". A bigger prefix number means a smaller network, with 2<sup>(32−prefix)</sup> addresses, minus the first and last for normal networks.</p>`]
]);

NC.explain('static-ip', [
  ['The problem: some devices must always be at the same address', `<p>Most devices get their IP address automatically from [[dhcp|DHCP]], and it can change from time to time. That's fine for a phone. But imagine the office printer changing address every week, or your router, or a DNS server. Every other device that needs to find them would break. Some devices need an address that <b>never changes</b>.</p>`],
  ['What a static IP is', `<p>A <b>static IP</b> is an address you type into the device's settings yourself, instead of leasing one from DHCP. When you do that, you must also set the other three things DHCP would normally provide:</p>
<ol><li><b>IP address</b>: for example 192.168.1.10</li>
<li><b>Subnet mask or prefix</b>: for example 255.255.255.0 (/24), which tells the device what's local (see [[subnet]])</li>
<li><b>[[default-gateway|Default gateway]]</b>: for example 192.168.1.1, the way out of the local network</li>
<li><b>DNS servers</b>: for example 1.1.1.1, needed to turn names into addresses ([[dns]])</li></ol>
<p>Getting any one of these wrong causes classic symptoms. A wrong gateway means the local network works but the internet doesn't. Missing DNS means "I can ping 8.8.8.8 but websites don't load".</p>`],
  ['The risk: two devices with the same address', `<p>Nobody keeps track of static addresses automatically. If you accidentally give two devices the same IP, both will lose connections at random as the network gets confused about which one is the real owner. Modern computers check first by sending an [[arp|ARP]] probe ("is anyone already using .10?") and warn you, but many simple devices don't.</p>
<p>The best practice:</p>
<ul><li>Keep static IPs <b>outside the range DHCP hands out</b>. For example, DHCP uses .100–.200, and static devices use .2–.50.</li>
<li><b>Write them down</b> (in a spreadsheet or an IPAM tool).</li>
<li>Or use a <b>DHCP reservation</b> instead: the device still uses DHCP, but the router always gives it the same address, based on its MAC. You get a fixed address while it's still managed centrally.</li></ul>`],
  ['Where you meet it', `<ul><li><b>Home</b>: your router itself (usually 192.168.1.1 or 192.168.0.1), a NAS or a home server, port forwarding targets.</li>
<li><b>Offices</b>: printers, servers, network gear, cameras.</li>
<li><b>Cloud</b>: you mark a VM's private IP as "static" in Azure or AWS (the platform's DHCP keeps giving it the same one), and reserve <b>static public IPs</b> (Azure Public IP, AWS Elastic IP) for things that partners allow-list or that DNS records point to. Don't configure static IPs inside the VM's own settings in the cloud: that can cut off access to it.</li></ul>`],
  ['Key takeaway', `<p>A static IP is a manually set, never-changing address, used for infrastructure that others must always find. You must set the address, mask, gateway and DNS correctly yourself, and keep static addresses out of the DHCP pool to avoid conflicts. DHCP reservations are often the easier choice.</p>`]
]);

NC.explain('dhcp', [
  ['The problem: configuring every device by hand', `<p>For a device to use a network, it needs an IP address, a subnet mask, a gateway and DNS servers. Typing these into every phone, laptop and TV by hand would be slow and error-prone, and impossible in a café where hundreds of strangers connect every day. <b>DHCP</b> (Dynamic Host Configuration Protocol) hands out all these settings <b>automatically</b>.</p>`],
  ['What DHCP is', `<p>A <b>DHCP server</b> keeps a <b>pool</b> of addresses, for example 192.168.1.100 to 192.168.1.200. When a device joins the network, the server <b>lends</b> it one address for a period of time, called a <b>lease</b> (often 24 hours), along with the other settings. In homes, the DHCP server is built into the broadband router. In offices and data centres it's a dedicated service. In the cloud, the platform runs it for you.</p>`],
  ['How it works: the four-message conversation (DORA)', `<p>A new device has no IP address yet, so it can't send normal targeted messages. It starts by shouting to everyone:</p>
<ol><li><b>Discover</b>: the device broadcasts "Is there a DHCP server here? I need an address."</li>
<li><b>Offer</b>: the server replies "You can have 192.168.1.123, with gateway .1, DNS .1, for 24 hours."</li>
<li><b>Request</b>: the device answers "Yes please, I'll take 192.168.1.123." This is broadcast too, so any other servers that made offers know they weren't chosen.</li>
<li><b>Acknowledge</b>: the server confirms "It's yours." The device configures itself and is online.</li></ol>
<p>Halfway through the lease, the device quietly asks the same server to <b>renew</b> it, so it usually keeps the same address for as long as it stays connected.</p>`],
  ['DHCP across different networks', `<p>DHCP's first messages are broadcasts, and broadcasts don't cross [[router|routers]]. Companies don't want a DHCP server in every [[vlan|VLAN]], so routers are configured as a <b>DHCP relay</b> (also called "IP helper"). The router catches the broadcast and forwards it to a central DHCP server, which knows which subnet the request came from and hands out the right address.</p>`],
  ['When DHCP goes wrong', `<ul><li><b>No answer</b>: the device gives itself a <code>169.254.x.x</code> address and can't reach anything. Check the DHCP server, the relay, or the VLAN.</li>
<li><b>Pool exhausted</b>: a busy guest network with long leases runs out of addresses, and new devices can't connect.</li>
<li><b>Rogue DHCP server</b>: someone plugs in a home router at the office and it starts handing out wrong gateways, breaking the network for everyone nearby. Managed switches prevent this with "DHCP snooping".</li></ul>`],
  ['Where you meet it', `<p>Practically everywhere: home Wi-Fi, offices, hotels, mobile hotspots, and every cloud VM (Azure and AWS give VMs their IPs through DHCP, even "static" ones). Running <code>ipconfig /all</code> on Windows shows which DHCP server you used and when your lease expires.</p>`],
  ['Key takeaway', `<p>DHCP automatically lends devices an IP address plus mask, gateway and DNS, through a four-step Discover, Offer, Request, Acknowledge conversation. Leases are renewed in the background, and relays let one central server serve many subnets.</p>`]
]);

NC.explain('nat', [
  ['The problem: many devices, one public address', `<p>Your home has maybe 10–20 devices: phones, laptops, a TV, smart speakers. Your internet provider gives your home <b>one</b> public IPv4 address. Private addresses like 192.168.1.x can't be used on the internet ([[ip-address|IP address]] explains why). So how do all those devices browse the web at the same time through one public address? <b>NAT</b>, Network Address Translation.</p>`],
  ['What NAT does', `<p>Your router sits between your private network and the internet. Every time a packet goes <b>out</b>, the router <b>rewrites the source address</b> from your device's private IP to the home's public IP. When the reply comes <b>back</b>, it rewrites the destination back to the right private device.</p>
<p>But if 10 devices share one public IP, how does the router know which device a reply is for? It also changes the <b>source port number</b> (see [[ports]]) and keeps a <b>translation table</b>:</p>
<table><tr><th>Inside (private)</th><th>Outside (public)</th></tr>
<tr><td>192.168.1.42 : 51000 (laptop)</td><td>198.51.100.7 : 40001</td></tr>
<tr><td>192.168.1.43 : 51000 (phone)</td><td>198.51.100.7 : 40002</td></tr></table>
<p>A reply arriving at port 40002 must be for the phone. This version of NAT is technically called <b>PAT</b> or NAPT (Port Address Translation), and it's what nearly every home and office router does.</p>`],
  ['The side effect: incoming connections are blocked', `<p>When a packet arrives from the internet that <b>doesn't match</b> any entry in the table, the router has no idea which device it's for, so it drops it. That's why you can't simply host a game server or a website on your home laptop: nobody outside can start a connection to it.</p>
<p>If you do want that, you set up <b>port forwarding</b>: a permanent rule such as "anything arriving on public port 8080 goes to 192.168.1.10 port 80". This is called destination NAT (DNAT).</p>
<p>Blocking unknown incoming traffic looks like security, but NAT is <b>not</b> a firewall. Use a real [[firewall]] for protection.</p>`],
  ['Where you meet it', `<ul><li><b>Every home router</b>. Compare your laptop's IP with what <code>curl ifconfig.me</code> shows.</li>
<li><b>Mobile networks</b>: your carrier often adds another layer of NAT (carrier-grade NAT), so many customers share one public address. That's why you usually can't host anything on a mobile connection.</li>
<li><b>Cloud</b>: VMs and Kubernetes pods without public IPs reach the internet through a NAT gateway or the load balancer's outbound NAT. Under heavy load, many connections to the same destination can <b>run out of ports</b> on the shared public IP ("SNAT port exhaustion"). It shows up as random connection timeouts, and it's a classic production incident.</li>
<li><b>Docker</b>: <code>docker run -p 8080:80</code> is port forwarding (DNAT) on your machine.</li></ul>`],
  ['Key takeaway', `<p>NAT lets many private devices share one public IP by rewriting addresses and ports and remembering the mapping. Replies find their way back; unsolicited incoming traffic doesn't, unless you configure port forwarding. It's a workaround for IPv4's shortage, and [[ipv6|IPv6]] makes it unnecessary.</p>`]
]);

NC.explain('router', [
  ['The problem: networks need to be connected to each other', `<p>A [[switch]] connects devices <b>within</b> one network. But your home network needs to reach your ISP's network, which connects to other ISPs, which reach Google's network. The internet is literally a "network of networks". The device that <b>joins different networks together</b> and moves packets between them is the <b>router</b>.</p>`],
  ['What a router does', `<p>A router has interfaces on two or more networks. For example, one leg is in your home LAN (192.168.1.1) and another faces your ISP. For every packet that arrives, it asks one question: <b>"Where should this go next?"</b> It answers by looking only at the <b>destination [[ip-address|IP address]]</b> and comparing it against its [[routing-table|routing table]], a list of "to reach these addresses, send via there".</p>
<p>Routers work at Layer 3 of the [[osi-model|OSI model]]. Unlike a switch, a router <b>does not pass on broadcasts</b>, so it's a natural boundary between networks.</p>`],
  ['What happens to a packet inside a router', `<ol><li>The packet arrives inside an Ethernet frame addressed to the router's [[mac-address|MAC address]].</li>
<li>The router removes that frame wrapper and reads the IP header.</li>
<li>It finds the best matching entry in its routing table for the destination IP.</li>
<li>It reduces the packet's <b>TTL</b> (time to live) by one. If the TTL reaches zero, the packet is dropped and an error goes back to the sender. This stops packets looping forever if routes are misconfigured, and it's how [[icmp|traceroute]] works.</li>
<li>It wraps the packet in a <b>new</b> frame for the outgoing network and sends it to the next hop.</li></ol>
<p>Your packet goes through this process at every router between you and the destination, often 10 to 20 times for a website.</p>`],
  ['Your "home router" is really five devices', `<p>The box from your ISP is a router plus a [[switch]] (the LAN ports), a [[wifi|Wi-Fi]] access point, a [[nat|NAT]] gateway and a [[dhcp|DHCP]] server, usually with a [[dns|DNS]] forwarder and a basic [[firewall]] too. In businesses and data centres, these are usually separate devices.</p>`],
  ['Where you meet it', `<ul><li><b>Home</b>: your broadband router is your [[default-gateway|default gateway]].</li>
<li><b>Internet</b>: ISPs and cloud providers run huge routers that exchange routes with [[bgp|BGP]].</li>
<li><b>Cloud</b>: Azure and AWS have invisible virtual routers in every VNet/VPC. You control them with route tables. Firewalls and VPN gateways in the cloud are routers too.</li>
<li><b>Linux</b>: any Linux machine becomes a router when you turn on IP forwarding. VPN servers and Kubernetes nodes rely on this.</li></ul>`],
  ['Key takeaway', `<p>A router connects different networks and forwards each packet one hop closer to its destination, based on the destination IP and its routing table. It decrements the TTL, rewrites the link-layer header, and stops broadcasts at the network's edge.</p>`]
]);

NC.explain('default-gateway', [
  ['The problem: how does a device leave its own network?', `<p>A device on your home network can reach other local devices directly. But your laptop doesn't know the way to Google, Netflix or your company's VPN. It doesn't need to. It just needs to know <b>one</b> device that does: the <b>default gateway</b>.</p>`],
  ['What the default gateway is', `<p>The default gateway is the [[router]] that a device sends packets to whenever the destination is <b>not</b> on its own [[subnet]]. At home it's your broadband router, usually <code>192.168.1.1</code> or <code>192.168.0.1</code>. In the [[routing-table|routing table]], it appears as the <b>default route</b>, written <code>0.0.0.0/0</code>, which means "everything I don't have a more specific route for".</p>
<p>Think of it as the front door of your building. You can walk to any flat inside directly, but to go anywhere else in the city you always leave through the same door, and the street outside takes it from there.</p>`],
  ['How it is used, step by step', `<p>Your laptop (192.168.1.42/24) wants to reach a website at 203.0.113.10:</p>
<ol><li>"Is 203.0.113.10 in my subnet 192.168.1.0/24?" No.</li>
<li>"Then I send it to my default gateway, 192.168.1.1."</li>
<li>It uses [[arp|ARP]] to find the <b>gateway's</b> MAC address. Not the website's: that would be impossible to reach directly.</li>
<li>It sends a frame addressed to the gateway's MAC, carrying an IP packet addressed to the website.</li>
<li>The gateway router forwards it onward, and the same thing happens at each router along the way.</li></ol>
<p>The gateway must be <b>inside the device's own subnet</b>. Otherwise the device can't reach it directly to hand over the packet.</p>`],
  ['When the gateway is wrong or missing', `<p>This is one of the most common network problems, and it has a very recognisable symptom: <b>local things work, everything else doesn't</b>. You can print to the office printer, but no websites load. Your server talks to the database next to it, but can't download updates. On Linux you'll see "Network is unreachable". A quick check is to ping the gateway. If that works but the internet doesn't, the problem is beyond your LAN.</p>`],
  ['Where you meet it', `<ul><li>Network settings on every device (usually provided by [[dhcp|DHCP]]; set by hand for a [[static-ip|static IP]]).</li>
<li><b>Laptop with Wi-Fi and a cable</b>: two possible gateways. The OS picks one using a priority number called the metric.</li>
<li><b>VPNs</b> often add routes that override the default gateway for certain networks (split tunnel) or for everything (full tunnel).</li>
<li><b>Cloud</b>: Azure and AWS give each subnet a virtual gateway at the first usable address (.1). You redirect traffic with route tables, for example "send 0.0.0.0/0 through a firewall".</li></ul>`],
  ['Key takeaway', `<p>The default gateway is the router a device sends all non-local traffic to (the 0.0.0.0/0 route). It must be in the same subnet, and if it's wrong or missing, the LAN still works but nothing beyond it does.</p>`]
]);

NC.explain('routing-table', [
  ['The problem: choosing the right way out', `<p>A [[router]] often has several possible exits: one towards the office network, one towards a branch, one towards the internet. For every packet it must decide which exit to use, and it must decide extremely fast. The rulebook it uses is the <b>routing table</b>. Every computer and phone has one too, usually a small one.</p>`],
  ['What is in a routing table', `<p>Each line, called a <b>route</b>, says: <i>"to reach this range of addresses, send packets via this next hop, out of this interface."</i> For example:</p>
<table><tr><th>Destination</th><th>Next hop</th><th>Meaning</th></tr>
<tr><td>192.168.1.0/24</td><td>directly connected</td><td>My own LAN, so deliver directly</td></tr>
<tr><td>10.20.0.0/16</td><td>10.0.0.2</td><td>The branch office is reached via router 10.0.0.2</td></tr>
<tr><td>0.0.0.0/0</td><td>192.168.1.1</td><td>Everything else goes to the [[default-gateway|default gateway]]</td></tr></table>
<p>Routes come from three places: <b>connected</b> (networks the router is directly plugged into), <b>static</b> (typed in by an admin, see [[static-routing]]), and <b>dynamic</b> (learned automatically from other routers with protocols like [[ospf|OSPF]] and [[bgp|BGP]]).</p>`],
  ['The golden rule: the most specific route wins', `<p>Often several routes match the same destination. The router always picks the one with the <b>longest prefix</b>, the most specific match. This is called <b>longest prefix match</b>.</p>
<p>Example: a router has routes for <code>10.1.0.0/16</code> (the whole campus) and <code>10.1.5.0/24</code> (one building). A packet for <code>10.1.5.9</code> matches both, but /24 is more specific than /16, so it goes to the building. A packet for <code>10.1.7.9</code> matches only the /16. A packet for <code>8.8.8.8</code> matches neither, so it falls through to the default route <code>0.0.0.0/0</code>, which is the least specific route possible.</p>
<p>It's like signposts at a junction: "Mumbai Airport Terminal 2 →" beats "Mumbai →", which beats "All other destinations →". The <b>order</b> of routes in the table doesn't matter, only how specific they are. Metrics only break ties between routes of the same length.</p>`],
  ['Where you meet it', `<ul><li><code>ip route</code> (Linux), <code>route print</code> (Windows), <code>netstat -rn</code> (macOS). Connecting to a [[vpn|VPN]] and watching new routes appear is a great way to learn.</li>
<li><b>Cloud</b>: Azure "effective routes" on a NIC, and AWS subnet route tables. Whether a subnet is "public" in AWS is literally whether its route table has <code>0.0.0.0/0 → internet gateway</code>.</li>
<li><b>Kubernetes nodes</b> have routes for other nodes' pod ranges.</li>
<li><b>Debugging</b>: "why does traffic go that way?" is almost always answered by reading the routing table and applying longest prefix match.</li></ul>`],
  ['Key takeaway', `<p>A routing table lists destinations and where to send traffic for them. The router always picks the most specific matching route (longest prefix), and 0.0.0.0/0 is the catch-all default.</p>`]
]);

NC.explain('static-routing', [
  ['The problem: telling routers about networks they cannot see', `<p>A router automatically knows the networks it is directly plugged into. But if your head office router needs to reach a branch office that sits behind another router, it has no idea that the branch exists. Someone, or something, has to tell it. The simplest way is to <b>type the route in by hand</b>. That's a <b>static route</b>.</p>`],
  ['What a static route is', `<p>A static route is a manual entry in the [[routing-table|routing table]]: "to reach <code>10.2.0.0/16</code>, send packets to router <code>10.0.0.2</code>". The router obeys it exactly and forever, until someone changes it.</p>
<p><b>Good things</b>: simple, predictable, no extra protocols, no CPU or bandwidth overhead, and easy to understand when you read the config.</p>
<p><b>Bad things</b>: it doesn't adapt. If the link or router on that path fails, the static route stays in place and traffic disappears into a black hole until a human fixes it. In big networks with many routers, keeping hundreds of manual routes correct becomes a nightmare. That's what dynamic routing like [[ospf|OSPF]] solves.</p>`],
  ['The classic mistake: forgetting the way back', `<p>Routing works <b>one direction at a time</b>. Suppose you add a route on the head office router so it can reach the branch. Packets now arrive at the branch, but when the branch server replies, the <b>branch router</b> needs its own route back to the head office network. Without it, the replies are dropped. The symptom is confusing: you can see requests arriving in the branch logs, but the head office never gets an answer.</p>
<p>Always ask: <b>does every router on the way back also know the route?</b></p>`],
  ['Backups with static routes', `<p>You can add a second static route to the same destination with a worse priority. It's called a <b>floating static route</b>, and it's used only if the main route disappears. It's a cheap way to fail over to a backup internet connection, though it only kicks in if the primary route is actually removed (for example, the cable goes down).</p>`],
  ['Where you meet it', `<ul><li><b>Small offices</b>: one default static route to the ISP, plus a few to branch sites.</li>
<li><b>Linux servers</b>: <code>ip route add 10.2.0.0/16 via 10.0.0.2</code> to reach a private network through a specific gateway.</li>
<li><b>Cloud</b>: Azure user-defined routes (UDRs) and AWS route table entries are static routes. A very common pattern is sending all traffic from a subnet through a firewall appliance. If you forget the matching return route, you get asymmetric routing, and the firewall drops the replies.</li>
<li><b>VPNs</b> without BGP rely on static routes on both sides.</li></ul>`],
  ['Key takeaway', `<p>Static routes are manually configured paths: simple and predictable, but they never adapt to failures. Remember that every route needs a matching route back. For large or changing networks, use dynamic routing instead.</p>`]
]);

NC.explain('ospf', [
  ['The problem: too many routes to manage by hand', `<p>A company with 50 routers and hundreds of networks can't maintain [[static-routing|static routes]] by hand. Every new subnet would need typing into many routers, and every failed link would need a human to reroute traffic at 3 a.m. Routers need to <b>discover the network and adapt by themselves</b>. Inside an organisation, the most common protocol for this is <b>OSPF</b>, Open Shortest Path First.</p>`],
  ['What OSPF does', `<p>OSPF is a <b>link-state</b> routing protocol. In plain words: every router tells every other router exactly what it's connected to and how "expensive" each link is. As a result, <b>every router ends up with the same complete map</b> of the network. Each router then works out the cheapest path to every destination using Dijkstra's shortest-path algorithm, the same kind of maths a satnav uses.</p>
<p>The "expense" is called <b>cost</b>, and it's normally based on link speed: faster links get lower cost. So a path over two fast links can beat a path over one slow link.</p>`],
  ['How it works, step by step', `<ol><li><b>Say hello</b>: routers send small "Hello" messages on each link every 10 seconds to find neighbouring OSPF routers.</li>
<li><b>Become neighbours</b>: if settings match (area, timers, MTU and so on), two routers form an adjacency and swap everything they know.</li>
<li><b>Share the map</b>: each router floods descriptions of its links to all others. These messages are called LSAs (link-state advertisements).</li>
<li><b>Calculate</b>: every router runs the shortest-path calculation on the shared map and installs the best routes in its [[routing-table|routing table]].</li>
<li><b>React to change</b>: if a link fails, the routers next to it notice (missed Hellos), flood an update, and everyone recalculates. Traffic moves to another path within seconds, with no human involved. This is called <b>convergence</b>.</li></ol>
<p>Large networks are divided into <b>areas</b> to keep the maps small, all connected through a central backbone, <b>area 0</b>.</p>`],
  ['Where you meet it', `<ul><li><b>Enterprise and campus networks</b>, connecting buildings, floors and data centres inside one company.</li>
<li><b>Data centres</b>, between core and distribution layers (though some modern designs use BGP everywhere).</li>
<li><b>Linux</b>: the free FRRouting software can run OSPF, which makes it great for labs.</li>
<li><b>Exams and interviews</b>: CCNA and network-engineering interviews love OSPF questions about neighbour states and cost.</li></ul>`],
  ['OSPF vs BGP', `<p>OSPF is for <b>inside</b> one organisation, where you trust every router and want the fastest path. [[bgp|BGP]] is for <b>between</b> organisations on the internet, where each one applies its own business policies about which routes to accept and advertise.</p>`],
  ['Key takeaway', `<p>OSPF lets routers inside an organisation share a full map of links and costs, compute the cheapest paths themselves, and automatically reroute within seconds when something fails.</p>`]
]);

NC.explain('bgp', [
  ['The problem: tens of thousands of networks, run by different organisations', `<p>The internet isn't one network. It's made of more than 75,000 independently run networks, called <b>Autonomous Systems (ASes)</b>: ISPs like Jio or Airtel, cloud providers like Microsoft and Amazon, universities, banks and big companies. Each has its own number (an ASN). They don't fully trust each other, they have business contracts about who carries whose traffic, and nobody is in charge of the whole thing. Somehow they have to tell each other which addresses they can reach. That's the job of <b>BGP</b>, the Border Gateway Protocol, often called "the glue of the internet".</p>`],
  ['What BGP does', `<p>Routers at the edge of each network open a BGP session (over [[tcp|TCP]] port 179) with routers in neighbouring networks. Through these sessions they <b>announce</b> the IP address blocks they own or can reach. For example: "AS 64499 says: send traffic for 203.0.113.0/24 to me."</p>
<p>Each network that passes the announcement on adds its own AS number to a list called the <b>AS_PATH</b>. When the announcement reaches you, it might read "64497 64499", meaning "go via AS 64497, which reaches AS 64499". This list prevents loops (a network ignores routes that already contain its own number) and gives a rough sense of distance.</p>`],
  ['How BGP chooses a path: policy first', `<p>Unlike [[ospf|OSPF]], BGP doesn't look for the fastest path. It picks paths based on <b>policy</b>, meaning business rules. In simplified order:</p>
<ol><li>Highest <b>local preference</b>: "We prefer routes from our cheaper provider."</li>
<li><b>Shortest AS_PATH</b>: fewer networks in between.</li>
<li>Several tie-breakers after that.</li></ol>
<p>Networks also influence how others reach them. For example, they can <b>prepend</b> their own AS number several times to make one path look longer and less attractive.</p>`],
  ['When BGP goes wrong, the internet notices', `<p>Because BGP is built on trust, mistakes spread fast. If a network wrongly announces addresses it doesn't own (a <b>hijack</b>) or passes on routes it shouldn't (a <b>leak</b>), large parts of the internet can be sent the wrong way. Several famous outages of big websites were BGP mistakes. Modern protections like <b>RPKI</b> let networks check that an announcement comes from the real owner.</p>`],
  ['Where DevOps and cloud engineers meet BGP', `<ul><li><b>Hybrid cloud</b>: Azure ExpressRoute, AWS Direct Connect and site-to-site [[vpn|VPN gateways]] exchange routes with your on-premises network using BGP.</li>
<li><b>Kubernetes</b>: Calico can advertise pod networks with BGP, and MetalLB can announce LoadBalancer IPs to your routers.</li>
<li><b>Anycast</b>: CDNs and DNS providers announce the same address from many cities, and BGP naturally sends each user to the nearest one.</li></ul>`],
  ['Key takeaway', `<p>BGP is how independent networks (Autonomous Systems) tell each other which IP blocks they can reach. Routes carry an AS_PATH, and choices are driven by policy, not speed. It holds the internet together, and its mistakes can break large parts of it.</p>`]
]);

NC.explain('icmp', [
  ['The problem: when a packet fails, nobody is told', `<p>IP just forwards packets; it doesn't report problems. If a [[router]] can't deliver a packet (no route, the destination is unreachable, the packet is too big, or it has been travelling too long), the sender needs to be told, otherwise it would wait forever. <b>ICMP</b> (Internet Control Message Protocol) is the network's <b>error-reporting and diagnostic</b> system.</p>`],
  ['What ICMP is', `<p>ICMP messages travel inside IP packets, like a note from a post office saying "couldn't deliver this". It doesn't use [[ports]]. Each message has a <b>type</b>:</p>
<ul><li><b>Echo request / echo reply</b>: "are you there?" and "yes!". This is what <code>ping</code> uses.</li>
<li><b>Destination unreachable</b>: "I can't get this to its destination", with a reason code. One code, "fragmentation needed", tells the sender a packet was too big for a link.</li>
<li><b>Time exceeded</b>: "this packet's TTL ran out at my router". This is what <code>traceroute</code> uses.</li></ul>`],
  ['How ping works', `<p><code>ping 8.8.8.8</code> sends an echo request and measures how long the reply takes, the <b>round-trip time</b>. It tells you whether the destination is reachable at the network level, how fast the path is, and whether packets are being lost along the way. It's usually the first command anyone runs when "the network is down".</p>
<p>But a failed ping doesn't always mean "down". Many servers and cloud [[firewall|firewalls]] block ping on purpose. A website can work perfectly while ping fails, so always test the real service too (for example <code>curl</code> to the web port).</p>`],
  ['How traceroute works: a clever trick', `<p>Every packet has a <b>TTL</b> (time to live) counter, and every router reduces it by one, dropping the packet when it hits zero. Traceroute uses this on purpose:</p>
<ol><li>It sends a packet with TTL = 1. The first router drops it and sends back "time exceeded". Now you know hop 1.</li>
<li>It sends another with TTL = 2. It dies at the second router, which reveals hop 2.</li>
<li>It keeps going until the packet reaches the destination.</li></ol>
<p>The result is a list of every router on the path, with timings. That's how you find out <b>where</b> a slowdown or failure starts.</p>`],
  ['Why you must not block all ICMP', `<p>Some people block all ICMP for "security". That breaks things quietly. Path MTU discovery relies on "packet too big" messages, so without them large transfers through [[vpn|VPNs]] can hang forever. [[ipv6|IPv6]] uses ICMPv6 for basic neighbour discovery, so blocking it breaks IPv6 entirely. Block selectively, never everything.</p>`],
  ['Where you meet it', `<p><code>ping</code>, <code>traceroute</code> / <code>tracert</code> and <code>mtr</code> on any machine. Monitoring tools that check "is this host up?". Cloud network watchers. Every network troubleshooting session.</p>`],
  ['Key takeaway', `<p>ICMP is the network's messenger for errors and diagnostics. Ping uses echo messages to test reachability and latency. Traceroute uses TTL expiry to reveal every router on a path. Some ICMP must always be allowed for networks to work properly.</p>`]
]);
