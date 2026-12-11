/* Beginner diagram text, part 2: Routing, Transport, Services, Security & scale, Capstone. */

NC.sceneText('router', 'Two separate networks (LAN 1 and LAN 2) joined by a router. Watch the router forward a packet between them, and refuse to forward a broadcast.', [
  ['The PC sends to its gateway', 'The server is on a different network, so the PC sends the packet to the router. The packet starts with a TTL (time to live) of 64.', { l: ['to 10.0.2.20 · TTL 64'] }],
  ['The router checks its routing table', 'The router looks at the destination IP only, and its table says 10.0.2.0/24 is directly connected on its second interface (eth1).', { say: { at: 'r', text: '10.0.2.x → out of eth1' } }],
  ['It forwards the packet, TTL minus one', 'The router lowers the TTL to 63 (so a looping packet would eventually die), wraps the packet in a new frame for LAN 2, and sends it to the server.', { l: ['to 10.0.2.20 · TTL 63'] }],
  ['Broadcasts stop at the router', 'A broadcast is meant for “everyone on this local network”, so the router does not pass it to LAN 2. Routers are the boundary between networks.', { l: ['broadcast'] }]
]);

NC.sceneText('default-gateway', 'A laptop on a home network, its default gateway (the home router), and a server on the internet. Watch how the laptop uses the gateway as its only exit.', [
  ['Not local, so use the gateway', 'The server (203.0.113.10) is not in the laptop’s 192.168.1.0/24 network. For anything not local, the rule is: send it to the default gateway, 192.168.1.1.', { say: { at: 'pc', text: 'Not local → gateway' } }],
  ['Find the gateway’s MAC address', 'To hand the packet over on the local network, the laptop needs the gateway’s MAC address, so it asks with ARP. It never asks for the server’s MAC, because the server isn’t local.', { l: ['Who has 192.168.1.1?'] }],
  ['The gateway answers', 'The router replies with its MAC address.', { l: ['I’m .1, MAC rr:01'] }],
  ['Frame to the gateway, packet to the server', 'The frame is addressed to the gateway’s MAC, but the IP packet inside is still addressed to the server. Two addresses, two jobs.', { l: ['MAC: gateway · IP: server'] }],
  ['The gateway takes it from there', 'The router forwards the packet toward the internet, and every router after it does the same.', { l: ['forwarded'] }],
  ['Without a gateway, nothing leaves', 'If no gateway is configured, the laptop can still reach its own network, but anything outside fails with “Network is unreachable”.', { l: ['nowhere to send it'] }]
]);

NC.sceneText('routing-table', 'A router with three exits: a Campus network (10.1.0.0/16), a Branch inside it (10.1.5.0/24), and the ISP as the default route (0.0.0.0/0). Watch it pick the most specific match.', [
  ['Only one specific match', '10.1.7.9 falls inside 10.1.0.0/16 (Campus) and also matches the default route. /16 is more specific than /0, so it goes to Campus.', { l: ['to 10.1.7.9'] }],
  ['Two matches: the longer prefix wins', '10.1.5.9 matches both the Campus /16 and the Branch /24. /24 is more specific (a smaller, more exact range), so it goes to the Branch.', { l: ['to 10.1.5.9'] }],
  ['No specific match: default route', '8.8.8.8 matches nothing specific, so it uses the catch-all default route 0.0.0.0/0 and goes to the ISP.', { l: ['to 8.8.8.8'] }],
  ['The rule to remember', 'The order of routes in the table doesn’t matter. The most specific matching route (longest prefix) always wins. This is called longest prefix match.', { say: { at: 'r', text: 'Most specific wins' } }]
]);

NC.sceneText('static-routing', 'Head office (left) and a branch office (right), each behind its own router. Neither router knows about the other side’s network until an admin adds static routes.', [
  ['No route, so the packet is dropped', 'R1 has never heard of the branch network 10.2.0.0/16, so it drops the packet and reports “destination unreachable”.', { l: ['to 10.2.0.5'] }],
  ['An admin adds a static route', 'The admin types a rule into R1: “to reach 10.2.0.0/16, send traffic to R2 (10.0.0.2)”.', { say: { at: 'r1', text: '10.2.0.0/16 → via R2' } }],
  ['The request reaches the branch', 'With the new route, R1 forwards the packet to R2, which delivers it to the branch server.', { l: ['to 10.2.0.5'] }],
  ['…but the reply gets lost', 'The server replies to 10.1.0.9, but R2 has no route back to head office, so the reply is dropped. Routing works one direction at a time.', { l: ['reply to 10.1.0.9'] }],
  ['Add the return route, and it works', 'After adding “10.1.0.0/16 → via R1” on R2, replies find their way back. Always configure both directions.', { l: ['reply'], say: { at: 'r2', text: '10.1.0.0/16 → via R1' } }]
]);

NC.sceneText('ospf', 'Four routers. The top path (via R2) uses fast 10 Gb links with cost 1. The bottom path (via R3) uses slower 1 Gb links with cost 10. Watch them build a shared map, pick the cheapest path, and reroute when a link fails.', [
  ['Routers say hello', 'Every 10 seconds each router sends a small “Hello” on every link to discover its OSPF neighbours.', { l: ['Hello', 'Hello', 'Hello', 'Hello'] }],
  ['They share what they’re connected to', 'Each router floods a description of its links and their costs to all the others. These are called link-state advertisements (LSAs).', { l: ['my links (R1)', 'my links (R4)'] }],
  ['Everyone has the same map', 'After flooding, every router holds an identical map of the whole network.', { say: { at: 'r1', text: 'Full map ✓' } }],
  ['Each router computes the cheapest path', 'Using that map, R1 calculates the cost of each route: via R2 is 1 + 1 = 2, and via R3 is 10 + 10 = 20. The top path wins.'],
  ['Traffic takes the cheapest path', 'Data for R4’s network now flows over the fast top path.', { l: ['data'] }],
  ['A link fails, and news spreads', 'The R2–R4 link goes down. R2 immediately floods an update, and every router recalculates its paths. This is called convergence.', { l: ['link down!', 'link down!'] }],
  ['Traffic reroutes automatically', 'R1 now sends traffic via R3 (cost 20), within seconds and with no human involved. That is the big advantage over static routes.', { l: ['data'] }]
]);

NC.sceneText('bgp', 'Four independent networks (autonomous systems) on the internet. AS 64499 owns the addresses 203.0.113.0/24. Watch how that fact spreads, how your network chooses a path, and what happens when one path disappears.', [
  ['The owner announces its addresses', 'AS 64499 tells both of its neighbours: “I can deliver traffic for 203.0.113.0/24”. Toward AS 64498 it repeats its own number three times (prepending) to make that path look longer and less attractive.', { l: ['I have 203.0.113.0/24', 'path looks longer'] }],
  ['Each network passes it on', 'The neighbours add their own AS number to the path list (AS_PATH) and pass the announcement on to your network.', { l: ['path: 64497 → 64499', 'path: 64498 → 64499 ×3'] }],
  ['Your router chooses', 'With no special preference set, the shorter AS path wins, so your network chooses the route through AS 64497.'],
  ['Traffic follows the chosen path', 'Packets for 203.0.113.10 now travel through AS 64497.', { l: ['to 203.0.113.10'] }],
  ['A connection breaks, and the route is withdrawn', 'The link between AS 64497 and AS 64499 fails, so AS 64497 tells you: “I can no longer reach 203.0.113.0/24”.', { l: ['withdrawn!'] }],
  ['Your network switches paths', 'Your router falls back to the remaining route through AS 64498, and traffic keeps flowing.', { l: ['to 203.0.113.10'] }]
]);

NC.sceneText('icmp', 'Your computer, two routers and a target server. First we test reachability with ping, then we map the path with traceroute.', [
  ['Ping: “are you there?”', 'Ping sends an ICMP Echo Request to the target.', { l: ['Are you there?'] }],
  ['“Yes, I’m here”', 'The target replies with an Echo Reply. Ping shows the round-trip time, here 14 milliseconds.', { l: ['Yes! (14 ms)'] }],
  ['Traceroute: a packet that dies at hop 1', 'Traceroute sends a probe with TTL set to 1. The first router lowers it to 0, so it must drop the packet.', { l: ['TTL = 1'] }],
  ['Router 1 reveals itself', 'When it drops a packet because the TTL ran out, the router sends back a “time exceeded” message. Now we know who hop 1 is.', { l: ['expired at R1'] }],
  ['Next probe dies at hop 2', 'The next probe has TTL 2. It survives R1 and dies at R2.', { l: ['TTL = 2'] }],
  ['Router 2 reveals itself', 'R2 sends its own “time exceeded” message, so hop 2 is known.', { l: ['expired at R2'] }],
  ['The probe reaches the target', 'With TTL 3 the probe survives both routers and reaches the target.', { l: ['TTL = 3'] }],
  ['Path complete', 'The target answers, so traceroute knows it has arrived. The output lists every hop with its timing, which shows where delays or failures start.', { l: ['arrived ✓'] }]
]);

NC.sceneText('ports', 'Your laptop (left) with three programs running, and a server (right) running three services. Port numbers make sure every message reaches the right program.', [
  ['Each connection has its own port pair', 'Browser tab 1 connects from port 51000 on your laptop to port 443 (HTTPS) on the server.', { l: ['51000 → 443'] }],
  ['Same server, different source port', 'Tab 2 connects to the same server and the same port 443, but from port 51001. The different source port keeps the two conversations separate.', { l: ['51001 → 443'] }],
  ['Different service, different port', 'The terminal connects to port 22, where the SSH service is listening. The server’s OS hands it to SSH, not the web server.', { l: ['51002 → 22'] }],
  ['Replies come back to the right tab', 'The server replies from 443 to port 51001, so your laptop delivers the data only to tab 2.', { l: ['443 → 51001'] }],
  ['A closed or blocked port', 'The database only listens locally, so a connection from outside to port 5432 is refused (or silently blocked by a firewall).', { l: ['51003 → 5432'] }]
]);

NC.sceneText('tcp', 'A client and a server. Watch TCP open a connection with a three-way handshake, deliver data reliably even when a piece is lost, and then close the connection politely.', [
  ['SYN: “can we talk?”', 'The client asks to open a connection and says “I’ll number my bytes starting from 100”.', { l: ['SYN (start at 100)'] }],
  ['SYN-ACK: “yes, and here’s my number”', 'The server agrees, confirms it heard the client, and gives its own starting number (300).', { l: ['SYN-ACK (start at 300)'] }],
  ['ACK: “great, we’re connected”', 'The client confirms. The connection is open, after one full round trip and before any data has been sent.', { l: ['ACK'] }],
  ['Data flows in numbered pieces', 'The first segment carries bytes 101 to 1560. Numbering lets the receiver detect gaps and reorder pieces.', { l: ['bytes 101–1560'] }],
  ['A segment is lost', 'Segment 2 (bytes 1561–3020) is lost on the way, maybe because an overloaded router dropped it.', { l: ['bytes 1561–3020'] }],
  ['The next one arrives out of order', 'Segment 3 arrives. The server holds onto it but notices that a piece is missing.', { l: ['bytes 3021–4480'] }],
  ['The server signals the gap', 'The server keeps saying “I still need byte 1561”. Repeated (duplicate) acknowledgements tell the client exactly what is missing.', { l: ['still need 1561'] }],
  ['The client resends the missing piece', 'The client retransmits segment 2. Your app never notices any of this.', { l: ['bytes 1561–3020 again'] }],
  ['Everything is confirmed', 'The server now acknowledges everything up to byte 4480. The app receives a perfect, ordered stream.', { l: ['got all up to 4480 ✓'] }],
  ['FIN: “I’m done sending”', 'When finished, the client sends FIN to close its side of the connection.', { l: ['FIN'] }],
  ['The server closes too', 'The server acknowledges and sends its own FIN. The client waits briefly (TIME_WAIT) so that stray late packets can’t confuse a future connection.', { l: ['ACK + FIN'] }]
]);

NC.sceneText('udp', 'Top: a voice call between two apps. Bottom: a laptop asking a DNS server a question. Both use UDP: no handshake, no guarantees, just fast messages.', [
  ['Just send it', 'The voice app sends a small chunk of audio straight away. There is no connection set-up and no handshake.', { l: ['audio chunk 1'] }],
  ['A chunk is lost, and nobody resends it', 'Audio chunk 2 is lost. UDP doesn’t notice or retry, and for live audio a late chunk would be useless anyway.', { l: ['audio chunk 2'] }],
  ['The call carries on', 'Chunk 3 arrives and plays. The app hides the tiny 20 ms gap, and you probably never hear it.', { l: ['audio chunk 3'] }],
  ['DNS: one quick question', 'The laptop asks the DNS server for the address of example.com in a single small UDP message.', { l: ['example.com?'] }],
  ['One quick answer', 'The answer comes back in one message: one round trip in total. If it never arrived, the laptop itself would simply ask again.', { l: ['203.0.113.10'] }]
]);

NC.sceneText('dns', 'Your laptop wants the address of www.example.com. Watch the recursive resolver walk the DNS hierarchy (root, then .com, then example.com’s own server) and then remember the answer.', [
  ['Ask the resolver', 'Your laptop asks its configured DNS resolver (your ISP’s, 1.1.1.1 or 8.8.8.8): “What is the IP address of www.example.com?”', { l: ['www.example.com?'] }],
  ['Resolver asks a root server', 'The resolver doesn’t know yet, so it starts at the top of the DNS tree, a root server.', { l: ['www.example.com?'] }],
  ['“Ask the .com servers”', 'The root doesn’t know every name, but it knows who handles .com and points the resolver there.', { l: ['ask the .com servers'] }],
  ['Resolver asks .com', 'The resolver asks a .com top-level-domain server.', { l: ['www.example.com?'] }],
  ['“Ask example.com’s own server”', 'The .com server knows which nameserver is responsible for example.com and points the resolver there.', { l: ['ask ns1.example.com'] }],
  ['Resolver asks the authoritative server', 'Finally it asks the server that actually holds example.com’s records.', { l: ['www.example.com?'] }],
  ['The real answer', '“www.example.com is 203.0.113.10, and you may remember this for 3600 seconds (the TTL).”', { l: ['203.0.113.10 (keep 1 h)'] }],
  ['Answer delivered and cached', 'The resolver gives your laptop the address and saves it in its cache.', { l: ['203.0.113.10'] }],
  ['Next time it’s instant', 'Anyone asking the same resolver within the hour gets the cached answer in about a millisecond. This is why DNS is fast, and why changes take time to spread.', { l: ['from cache ✓'] }]
]);

NC.sceneText('http', 'A browser talking to a web server. Every exchange is one request (method, path, headers) and one response (a status code plus content).', [
  ['The browser asks for the page', 'A request says what to do (GET means “fetch”), which page (/), and which website (the Host header), because one server can host many sites.', { l: ['GET /  (site: example.com)'] }],
  ['301: “go to the secure address”', 'The server replies with status 301, moved permanently, and tells the browser to use https:// instead.', { l: ['301 → use https://'] }],
  ['Ask again, securely', 'The browser repeats the request over an encrypted TLS connection on port 443.', { l: ['GET / (encrypted)'] }],
  ['200 OK: here’s the page', 'Status 200 means success, and the HTML page comes back in the response body.', { l: ['200 OK + HTML'] }],
  ['The page needs more files', 'The HTML mentions a stylesheet. The browser asks for it and adds “here’s the version I already have cached”.', { l: ['GET /app.css (I have v1)'] }],
  ['304: “your copy is still fine”', 'Nothing changed, so the server replies 304 Not Modified with no body. That saves time and data.', { l: ['304 Not Modified'] }]
]);

NC.sceneText('tls', 'A browser connecting securely to example.com. The trust store holds the certificate authorities the browser already trusts. Watch them agree on a secret key and verify the server’s identity in one round trip.', [
  ['Browser: hello, plus half a key', 'The browser says hello, lists the encryption it supports, names the site it wants, and sends its half of a key exchange.', { l: ['hello · site name · key half'] }],
  ['Server: hello, plus the other half', 'The server picks the encryption method and sends its half of the key exchange. Both sides can now calculate the same secret key. An eavesdropper sees both halves but still can’t work out the key.', { l: ['hello · key half'] }],
  ['Server proves who it is', 'Already encrypted, the server sends its certificate (“I am example.com”, signed by a trusted authority) and proof that it holds the matching private key.', { l: ['🔒 certificate + proof'] }],
  ['Browser checks the certificate', 'The browser verifies that the certificate was signed by an authority in its trust store, matches example.com, and hasn’t expired. If any check fails, you see a warning page.', { l: ['check certificate'], say: { at: 'c', text: 'Certificate valid ✓' } }],
  ['Handshake finished', 'The browser confirms, and the secure channel is ready: one round trip in total.', { l: ['🔒 finished'] }],
  ['Private request', 'Your request now travels encrypted. Anyone on the path sees only scrambled bytes.', { l: ['🔒 GET /account'] }],
  ['Private response', 'The reply is encrypted too, and any tampering on the way would be detected.', { l: ['🔒 200 OK'] }]
]);

NC.sceneText('firewall', 'A firewall protects a web server and a database. The rules are: allow HTTPS (443) to the web server, allow the web server to reach the database, and deny everything else.', [
  ['Allowed: a visitor opens the website', 'A user connects to port 443 on the web server. A rule allows it, so it passes.', { l: ['HTTPS 443'] }],
  ['Replies are allowed automatically', 'The firewall is stateful: it remembers that this connection was allowed, so the server’s reply goes back without needing an extra rule.', { l: ['reply'] }],
  ['Blocked: SSH from the internet', 'A scanner tries port 22 (SSH). No rule allows it, so the default “deny” silently drops it, and the scanner just times out.', { l: ['SSH 22'] }],
  ['Blocked: the database is never exposed', 'A direct attempt to reach the database from the internet is dropped too.', { l: ['database 5432'] }],
  ['Allowed: the web tier talks to the database', 'Inside, only the web server may reach the database. If the web server were ever hacked, the damage could not easily spread further.', { l: ['database 5432'] }]
]);

NC.sceneText('vpn', 'A laptop in a café wants to use an internal company app at 10.0.5.20, a private address the internet can’t reach. The VPN gateway is the company’s secure front door.', [
  ['A private destination', 'The app’s address 10.0.5.20 is private: normal internet routing can’t get there.', { say: { at: 'lap', text: 'I need 10.0.5.20' } }],
  ['Encrypt and wrap', 'The VPN software encrypts the whole original packet and puts it inside a new packet addressed to the VPN gateway. The café Wi-Fi only sees scrambled data going to the gateway.', { l: ['🔒 wrapped packet → gateway'] }],
  ['Unwrap at the gateway', 'The gateway checks who you are, decrypts the packet, and delivers the original packet into the private network, as if you were in the office.', { l: ['original packet'] }],
  ['Replies travel back through the tunnel', 'The app replies to the gateway, which encrypts the reply and sends it back to your laptop.', { l: ['🔒 reply'] }],
  ['Split tunnel: only company traffic uses the VPN', 'Traffic for ordinary websites goes straight to the internet, not through the company. This is faster, but it is less centrally controlled.', { l: ['normal website (direct)'] }]
]);

NC.sceneText('proxy', 'Left: an employee behind a company forward proxy. Right: a website with a reverse proxy in front of two internal services (web and API).', [
  ['The PC goes through the company proxy', 'The employee’s browser is configured to send all web traffic to the forward proxy, which checks company policy and logs the request.', { l: ['please fetch app.example.com'] }],
  ['The proxy connects on the user’s behalf', 'The forward proxy makes the connection out to the internet. The website only sees the proxy’s address.', { l: ['request (from proxy)'] }],
  ['The reverse proxy routes by path', 'At the website, the reverse proxy decrypts HTTPS and sees the path /api/orders, so it sends the request to the API service, adding the real client address in a header.', { l: ['/api/orders → API'] }],
  ['The answer comes back through both', 'The response flows back through the reverse proxy and the forward proxy to the employee.', { l: ['200 OK'] }],
  ['A different path, a different service', 'A request for the home page (/) is routed to the web frontend instead. Visitors never learn the internal servers’ addresses.', { l: ['/ → web'] }],
  ['Blocked by company policy', 'The forward proxy refuses a site on the company’s block list, so it never leaves the building.', { l: ['blocked site'] }]
]);

NC.sceneText('load-balancer', 'Two users, one load balancer with a single public address, and three copies of the app behind it. Watch requests get spread out, and a broken server get removed and later re-added.', [
  ['Request 1 goes to app-1', 'The load balancer takes turns (round robin): the first request goes to app-1.', { l: ['request 1'] }],
  ['Request 2 goes to app-2', 'The next request goes to the next server in line.', { l: ['request 2'] }],
  ['Request 3 goes to app-3', 'And the third to app-3. The load is shared evenly.', { l: ['request 3'] }],
  ['Health checks: app-2 doesn’t answer', 'Every few seconds the load balancer asks each server “are you healthy?”. app-2 doesn’t respond.', { l: ['healthy?', 'healthy?', 'healthy?'] }],
  ['app-2 is taken out of rotation', 'After a few failed checks, app-2 is marked unhealthy and receives no more traffic.', { say: { at: 'lb', text: 'Skip app-2' } }],
  ['Users don’t notice', 'Request 4 goes to app-1, skipping the broken server.', { l: ['request 4'] }],
  ['Traffic keeps flowing', 'Request 5 goes to app-3. The service stays up while one server is broken.', { l: ['request 5'] }],
  ['app-2 recovers and rejoins', 'Once app-2 passes its health checks again, it is put back into rotation automatically.', { l: ['healthy ✓'] }]
]);

NC.sceneText('packet-journey', 'Everything together: your laptop opens https://example.com. Follow one request through your home router, the internet, DNS, and the website’s load balancer to a web server, and back.', [
  ['Already done: the laptop got its settings', 'When it joined Wi-Fi, DHCP gave the laptop an IP address, subnet mask, gateway and DNS server.', { say: { at: 'lap', text: '192.168.1.42 · gateway .1' } }],
  ['Find the router’s MAC address', 'Everything going outside starts by going to the gateway, so the laptop first learns its MAC address with ARP.', { l: ['ARP: who is the gateway?'] }],
  ['Look up the name', 'The laptop asks DNS: “what is the IP of example.com?” On the way out, the home router applies NAT.', { l: ['example.com?'] }],
  ['DNS answers', 'The answer is the IP address of the website’s load balancer.', { l: ['203.0.113.50'] }],
  ['Open a TCP connection', 'The laptop starts the TCP three-way handshake with port 443. Routers across the internet forward each packet using routes learned through BGP.', { l: ['SYN to port 443'] }],
  ['Connection accepted', 'The load balancer answers, and the connection is set up.', { l: ['SYN-ACK'] }],
  ['Make it secure', 'A TLS handshake checks the website’s certificate and creates encryption keys.', { l: ['TLS hello'] }],
  ['Ask for the page', 'The encrypted HTTP request reaches the load balancer, which picks a healthy web server and forwards it.', { l: ['GET / (encrypted)'] }],
  ['The page comes home', 'The server’s response travels back the same way in reverse: NAT returns it to your laptop, and the browser shows the page. Then it repeats all this for images and scripts.', { l: ['200 OK + page'] }]
]);
