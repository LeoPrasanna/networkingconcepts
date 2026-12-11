/* Beginner explanations: Transport, Services, Security & scale, Capstone. */

NC.explain('ports', [
  ['The problem: one computer runs many programs', `<p>An [[ip-address|IP address]] gets a packet to the right <b>computer</b>. But that computer might be running a web browser with ten tabs, a music app, a chat app and a background update, all using the network at the same time. When a packet arrives, which program should get it? <b>Port numbers</b> answer that question.</p>`],
  ['What a port is', `<p>A port is a number from 0 to 65535 carried in the [[tcp|TCP]] or [[udp|UDP]] header. If the IP address is the <b>building</b>, the port is the <b>apartment number</b>.</p>
<ul><li><b>Servers listen on well-known ports</b> so that clients know where to knock: 80 for HTTP, 443 for HTTPS, 22 for SSH, 53 for DNS, 3306 for MySQL, 5432 for PostgreSQL.</li>
<li><b>Clients use a temporary port</b>, called an <b>ephemeral</b> port, picked by the operating system for each new connection, something like 51000.</li></ul>`],
  ['How a connection is identified', `<p>A single connection is uniquely identified by five things, called the <b>5-tuple</b>: protocol (TCP or UDP), source IP, source port, destination IP and destination port.</p>
<p>That's how one web server on port 443 can serve thousands of visitors at once. Every visitor's connection has a different source IP or source port, so the server never mixes them up. It's also why two tabs on your laptop, both talking to the same website, don't receive each other's data. Each tab's connection uses a different source port, and replies come back to that exact port.</p>`],
  ['Open, closed and filtered', `<ul><li><b>Open</b>: a program is listening on that port and accepts connections.</li>
<li><b>Closed</b>: the computer is reachable but nothing is listening, so it immediately answers "no". You see "connection refused".</li>
<li><b>Filtered</b>: a [[firewall]] silently drops the attempt, so the client waits and gets a <b>timeout</b>.</li></ul>
<p>Knowing the difference saves hours: <i>refused</i> means "wrong port or the app isn't running", while <i>timeout</i> usually means "firewall or routing".</p>`],
  ['Where you meet it', `<ul><li>URLs like <code>http://localhost:3000</code>, where 3000 is the port your dev server listens on.</li>
<li><code>docker run -p 8080:80</code> maps host port 8080 to container port 80.</li>
<li>Firewall rules and cloud security groups are written in ports: "allow TCP 443 from anywhere, TCP 22 only from the office".</li>
<li>"Port already in use" errors, and commands like <code>ss -tlnp</code> or <code>netstat -ano</code> that show what's listening.</li>
<li>[[nat|NAT]] uses ports to share one public IP among many devices.</li></ul>`],
  ['Key takeaway', `<p>Ports identify which program on a computer a packet is for. Servers listen on well-known ports, and clients use temporary ones. A connection is identified by its 5-tuple, and "refused" versus "timeout" tells you whether the problem is the app or the firewall.</p>`]
]);

NC.explain('tcp', [
  ['The problem: the network loses, duplicates and reorders packets', `<p>IP does its best to deliver packets, but it makes no promises. Packets can get lost when a router is overloaded, arrive twice, or arrive out of order because they took different paths. For a web page, a file download or a bank transfer, that's unacceptable. Every single byte has to arrive, in order, exactly once. <b>TCP</b> (Transmission Control Protocol) adds that guarantee on top of IP.</p>`],
  ['What TCP gives you', `<p>TCP turns the unreliable network into a <b>reliable, ordered stream of bytes</b> between two programs. The application just writes data in at one end and reads it out at the other, as if through a perfect pipe. TCP handles all the messy parts:</p>
<ul><li><b>Numbering</b>: every byte gets a sequence number, so the receiver can put things back in order.</li>
<li><b>Acknowledgements</b>: the receiver regularly says "I've received everything up to byte X".</li>
<li><b>Retransmission</b>: if an acknowledgement doesn't come, or the receiver signals a gap, the sender resends the missing part.</li>
<li><b>Flow control</b>: the receiver says how much more it can handle, so a fast server doesn't overwhelm a slow phone.</li>
<li><b>Congestion control</b>: the sender speeds up gradually and slows down when it detects loss, so the internet doesn't jam up.</li></ul>`],
  ['How a TCP connection starts and ends', `<p>Before any data flows, the two sides do a <b>three-way handshake</b>, like starting a phone call:</p>
<ol><li><b>SYN</b>: the client says "I'd like to talk; my numbers start at 100."</li>
<li><b>SYN-ACK</b>: the server replies "OK, I heard you; mine start at 300."</li>
<li><b>ACK</b>: the client confirms "Great, I heard you too."</li></ol>
<p>Now data flows both ways. When finished, each side sends <b>FIN</b> ("I'm done sending") and the other acknowledges it. A <b>RST</b> (reset) is an abrupt hang-up, sent for example when you connect to a port where nothing is listening.</p>
<p>The handshake costs one full round trip before any data moves. That's why reusing connections (keep-alive, connection pooling) makes applications noticeably faster, especially over long distances.</p>`],
  ['Where you meet it', `<ul><li>Almost everything that must be correct: web pages over [[http|HTTP]]/1.1 and HTTP/2, APIs, SSH, databases, email, file transfer, and [[bgp|BGP]] between routers.</li>
<li>Error messages: "connection refused" (a RST came back), "connection timed out" (no SYN-ACK came back), "connection reset by peer" (the other side or a middlebox killed the connection).</li>
<li>Cloud load balancers and [[nat|NAT]] gateways drop idle TCP connections after a few minutes. Long-lived database connections need keepalives so they aren't cut silently.</li></ul>`],
  ['TCP vs UDP', `<p>TCP is reliable but carries more overhead: the handshake, waiting for acknowledgements, and retransmissions. [[udp|UDP]] skips all of that for speed, which suits things where a late packet is useless anyway, like live voice or games.</p>`],
  ['Key takeaway', `<p>TCP makes a reliable, ordered byte stream out of an unreliable network, using a handshake, sequence numbers, acknowledgements and retransmission, plus flow and congestion control. It's the default choice whenever every byte must arrive.</p>`]
]);

NC.explain('udp', [
  ['The problem: sometimes reliability is too slow', `<p>[[tcp|TCP]]'s guarantees come at a cost: a handshake before sending, and waiting for lost data to be resent. For a video call, a packet of audio that arrives half a second late is worse than useless, because the conversation has moved on. For a quick question like a DNS lookup, setting up a whole connection takes longer than the question itself. For these cases there's <b>UDP</b>, the User Datagram Protocol.</p>`],
  ['What UDP is', `<p>UDP is the simplest possible transport. It adds just source and destination [[ports]], a length and a checksum (an 8-byte header) to the data, and sends it. Each message is called a <b>datagram</b> and travels on its own.</p>
<p>UDP does <b>not</b>:</p>
<ul><li>set up a connection or do a handshake,</li><li>confirm that anything arrived,</li><li>resend lost data,</li><li>put data back in order.</li></ul>
<p>Think of postcards versus registered mail. Postcards are cheap and fast, and most of them arrive, but nobody tells you when one gets lost.</p>`],
  ['Why that is actually useful', `<ul><li><b>Speed</b>: the very first packet carries real data. A [[dns|DNS]] lookup is one question and one answer, a single round trip.</li>
<li><b>Real-time</b>: voice and video apps would rather skip a lost packet (and smooth over a tiny glitch) than pause everything to wait for a resend.</li>
<li><b>Freedom</b>: applications can build exactly the reliability they need on top of UDP. That's what <b>QUIC</b> does. It's the protocol behind HTTP/3, and it builds its own fast, encrypted, reliable streams on UDP.</li></ul>
<p>If an app using UDP needs an answer and doesn't get one, the <b>app itself</b> decides what to do. A DNS client, for example, simply asks again after a moment.</p>`],
  ['Where you meet it', `<ul><li><b>[[dns|DNS]]</b> (port 53), <b>[[dhcp|DHCP]]</b> (ports 67/68), NTP time sync (port 123).</li>
<li><b>Voice and video calls</b>, online games, live streaming.</li>
<li><b>[[vpn|VPNs]]</b> like WireGuard.</li>
<li><b>HTTP/3</b> in modern browsers (UDP port 443).</li>
<li>Firewalls: UDP has no connection, so firewalls and NAT remember UDP "flows" only briefly, and long-lived UDP apps send keepalive packets.</li></ul>`],
  ['Key takeaway', `<p>UDP sends independent datagrams with no handshake, no delivery guarantee and no ordering. That makes it fast and simple, ideal for quick question-and-answer exchanges and real-time media, and a foundation for newer protocols like QUIC.</p>`]
]);

NC.explain('dns', [
  ['The problem: humans remember names, networks need numbers', `<p>Computers connect using [[ip-address|IP addresses]] like 203.0.113.10, but nobody wants to type numbers to visit a website. Addresses also change when companies move servers. We need a way to turn a name like <code>www.example.com</code> into the current IP address, quickly, for billions of lookups a day. That's the <b>Domain Name System (DNS)</b>, often called the internet's phone book.</p>`],
  ['What DNS is', `<p>DNS is a giant, <b>distributed</b> database. No single server holds all the names. Responsibility is split up as a tree, read from right to left:</p>
<ul><li>The <b>root</b> servers know where to find each top-level domain (.com, .in, .org…).</li>
<li>The <b>TLD</b> servers for .com know which servers are in charge of example.com.</li>
<li>The <b>authoritative</b> servers for example.com hold the actual records, for example "www is at 203.0.113.10".</li></ul>
<p>Records come in types. <b>A</b> maps to an IPv4 address, <b>AAAA</b> to an IPv6 address, <b>CNAME</b> is an alias to another name, <b>MX</b> lists mail servers, and <b>TXT</b> holds text such as domain-verification and email-security settings.</p>`],
  ['How a lookup works, step by step', `<ol><li>You type www.example.com. Your computer asks its configured <b>resolver</b>, usually your ISP's or a public one like 1.1.1.1 or 8.8.8.8, or a company resolver.</li>
<li>If the resolver has the answer saved from recently, it replies immediately.</li>
<li>If not, it asks a <b>root server</b>: "Where's www.example.com?" The root replies: "I don't know, but here are the .com servers."</li>
<li>It asks a <b>.com server</b>, which replies: "Ask example.com's nameservers."</li>
<li>It asks example.com's <b>authoritative server</b>, which replies: "203.0.113.10, valid for 3600 seconds."</li>
<li>The resolver gives you the answer and <b>remembers it</b> for those 3600 seconds (the <b>TTL</b>), so the next person gets it instantly.</li></ol>
<p>All this usually takes a few milliseconds to a few hundred, mostly over [[udp|UDP]] port 53.</p>`],
  ['Why people say “it’s always DNS”', `<p>Because nearly everything starts with a DNS lookup, DNS problems look like everything being broken. Common causes:</p>
<ul><li><b>Caching</b>: you changed a record, but resolvers keep serving the old answer until the TTL runs out. Lower the TTL before planned changes.</li>
<li><b>Wrong resolver</b>: a laptop on VPN using the wrong DNS server can't find internal names.</li>
<li><b>Split horizon</b>: the same name gives different answers inside and outside the company, on purpose.</li>
<li><b>/etc/hosts</b> overrides on one machine, which explains many "works on my machine" mysteries.</li></ul>`],
  ['Where you meet it', `<ul><li>Every website visit, API call and email.</li>
<li><b>Buying a domain</b> and pointing it at your hosting, for example a GitHub Pages site, by adding records.</li>
<li><b>Cloud</b>: Azure DNS, Route 53, and private DNS zones for internal services.</li>
<li><b>Kubernetes</b>: CoreDNS lets pods find services by name, like <code>my-service.my-namespace.svc.cluster.local</code>.</li>
<li><b>Load balancing and failover</b>: DNS can send users to the nearest or healthiest region.</li></ul>`],
  ['Key takeaway', `<p>DNS turns names into IP addresses using a distributed hierarchy: root, then TLD, then authoritative servers. A resolver walks the hierarchy for you and caches answers for their TTL. Caching makes DNS fast, and it's also why changes take time to appear everywhere.</p>`]
]);

NC.explain('http', [
  ['The problem: a common language for the web', `<p>Your browser needs to ask a web server for a page, images and data, and the server needs to answer in a way every browser understands. Apps need the same thing to talk to APIs. <b>HTTP</b> (HyperText Transfer Protocol) is that shared language. <b>HTTPS</b> is simply HTTP sent inside an encrypted [[tls|TLS]] connection.</p>`],
  ['What HTTP is: requests and responses', `<p>HTTP works as <b>request and response</b>. The client sends a request, and the server sends back exactly one response. A request has:</p>
<ul><li>a <b>method</b>, the action: <b>GET</b> (fetch), <b>POST</b> (create or submit), <b>PUT</b> or <b>PATCH</b> (update), <b>DELETE</b> (remove);</li>
<li>a <b>path</b>, what you want, like <code>/products/42</code>;</li>
<li><b>headers</b>, extra information like which website (<code>Host</code>), what format you accept, cookies or login tokens;</li>
<li>sometimes a <b>body</b>, such as the data you're submitting.</li></ul>
<p>The response has a <b>status code</b>, headers and usually a body (the HTML, image or JSON). The first digit of the status code tells the story:</p>
<table><tr><th>Code</th><th>Meaning</th><th>Examples</th></tr>
<tr><td>2xx</td><td>Success</td><td>200 OK, 201 Created</td></tr>
<tr><td>3xx</td><td>Go elsewhere / use your cache</td><td>301 Moved, 304 Not Modified</td></tr>
<tr><td>4xx</td><td>You (the client) made a mistake</td><td>401 not logged in, 403 not allowed, 404 not found, 429 too many requests</td></tr>
<tr><td>5xx</td><td>The server failed</td><td>500 error, 502 bad gateway, 503 unavailable, 504 timeout</td></tr></table>`],
  ['How loading one web page actually works', `<ol><li>Your browser finds the server's IP with [[dns|DNS]].</li>
<li>It opens a [[tcp|TCP]] connection (or QUIC for HTTP/3) and sets up [[tls|TLS]] encryption.</li>
<li>It sends <code>GET /</code> with a <code>Host: example.com</code> header.</li>
<li>The server returns <code>200 OK</code> with HTML.</li>
<li>The browser reads the HTML, sees it needs CSS, JavaScript and images, and sends more requests, usually over the same connection.</li>
<li>For files it already has, it asks "has this changed?" and may get <code>304 Not Modified</code>, saving the download.</li></ol>
<p>HTTP is <b>stateless</b>: each request stands alone. Logins work by sending a cookie or token with every request so the server can recognise you.</p>`],
  ['HTTP versions', `<p><b>HTTP/1.1</b> sends one request at a time per connection. <b>HTTP/2</b> sends many requests in parallel over one connection. <b>HTTP/3</b> runs over QUIC on [[udp|UDP]] to avoid delays when packets get lost. The methods, headers and status codes are the same in all three, so the meaning never changes.</p>`],
  ['Where you meet it', `<ul><li>Every website and almost every API (REST, GraphQL, webhooks).</li>
<li><code>curl</code>, Postman and browser DevTools' Network tab.</li>
<li>Production debugging: <b>502</b> and <b>504</b> errors usually come from a [[proxy]] or [[load-balancer|load balancer]] that couldn't get a good, timely answer from the app behind it.</li>
<li>Health checks: load balancers call an endpoint like <code>/healthz</code> and expect a 200.</li></ul>`],
  ['Key takeaway', `<p>HTTP is the request/response language of the web: method, path, headers and body in; status code, headers and body out. It's stateless, it rides on TCP (or QUIC), and HTTPS adds TLS encryption. The status code's first digit tells you who's at fault.</p>`]
]);

NC.explain('tls', [
  ['The problem: anyone on the path can read and change your traffic', `<p>Your data passes through many hands on its way to a website: café Wi-Fi, your ISP and several networks in between. Without protection, any of them could <b>read</b> your passwords, <b>change</b> what you see, or <b>pretend to be</b> the website. <b>TLS</b> (Transport Layer Security) solves all three. It's what puts the "S" (secure) in HTTPS and the padlock in your browser.</p>`],
  ['What TLS gives you', `<ul><li><b>Encryption</b>: nobody in the middle can read the data.</li>
<li><b>Authentication</b>: you can be sure you're talking to the real example.com, not an impostor.</li>
<li><b>Integrity</b>: any tampering with the data is detected.</li></ul>
<p>TLS sits between [[tcp|TCP]] and the application. The application, for example [[http|HTTP]], works exactly the same; it just goes through an encrypted channel.</p>`],
  ['How the server proves who it is: certificates', `<p>A website has a <b>certificate</b>, a digital ID card that says "this public key belongs to example.com". It's signed by a <b>Certificate Authority (CA)</b>, an organisation your device already trusts (your operating system and browser ship with a list of trusted CAs, such as Let's Encrypt and DigiCert).</p>
<p>When you connect, your browser checks three things: is the certificate signed by a trusted CA, possibly through an intermediate certificate? Does it name the site you asked for? Is it still within its valid dates? If any check fails, you see a big security warning.</p>`],
  ['How the connection is secured: the handshake', `<p>In TLS 1.3 it takes just one round trip:</p>
<ol><li>Your browser says hello, lists the encryption methods it supports, names the site it wants (this is called <b>SNI</b>, so one server can host many sites), and sends half of a key exchange.</li>
<li>The server replies with its half of the key exchange, its certificate, and proof that it holds the certificate's private key.</li>
<li>Using some clever maths (Diffie-Hellman key exchange), both sides now calculate the <b>same secret key</b>, even though that key was never sent over the network. Someone watching sees both halves but still can't work out the key.</li>
<li>The browser verifies the certificate, both sides confirm, and from then on all data is encrypted with that shared key.</li></ol>`],
  ['Where you meet it', `<ul><li><b>Every HTTPS website and API</b>: the padlock.</li>
<li><b>Certificate expiry</b> is one of the most common causes of production outages. Teams automate renewal with Let's Encrypt or cert-manager in Kubernetes and monitor expiry dates.</li>
<li><b>Load balancers and reverse proxies</b> often "terminate" TLS: they decrypt traffic there and pass it to the app, see [[proxy]].</li>
<li><b>mTLS</b> (mutual TLS): both sides present certificates. Service meshes use it so microservices can prove their identity to each other.</li>
<li>Errors like "certificate has expired", "hostname mismatch" and "unable to get local issuer certificate" are all TLS checks failing.</li></ul>`],
  ['Key takeaway', `<p>TLS encrypts traffic, proves the server's identity with a CA-signed certificate, and detects tampering. A short handshake lets both sides agree on a secret key that never crosses the network. It's the foundation of HTTPS and of trust on the internet.</p>`]
]);

NC.explain('firewall', [
  ['The problem: not everyone should be able to reach everything', `<p>A server connected to the internet is visible to the whole world, including automated scanners that probe every address all day looking for open doors. A database or admin panel left reachable is an open invitation. A <b>firewall</b> is the guard that decides which traffic is allowed in or out, and blocks everything else.</p>`],
  ['What a firewall is', `<p>A firewall applies <b>rules</b> to traffic. Rules usually match on source and destination [[ip-address|IP address]], protocol ([[tcp|TCP]] or [[udp|UDP]]), and [[ports|port]]. For example:</p>
<ul><li>Allow TCP 443 (HTTPS) from anywhere to the web server.</li>
<li>Allow TCP 22 (SSH) only from the office IP range.</li>
<li>Allow TCP 5432 (database) only from the web servers.</li>
<li><b>Deny everything else.</b> This last rule, "default deny", is the most important one.</li></ul>
<p>Firewalls exist on individual computers (Windows Defender Firewall, ufw on Linux), as network appliances at the edge of a company, and as built-in cloud features (Azure NSGs, AWS security groups).</p>`],
  ['Stateful vs stateless', `<p>A <b>stateful</b> firewall remembers connections. If your server makes an outbound request, the firewall automatically allows the <i>reply</i> back in, without a separate rule. Most modern firewalls are stateful, including security groups and NSGs.</p>
<p>A <b>stateless</b> firewall judges every packet on its own and remembers nothing, so you must write rules for both directions, including the replies. AWS network ACLs work this way, and forgetting the return rule is a classic mistake.</p>`],
  ['Drop vs reject: what the user sees', `<p>When traffic is blocked, a firewall either <b>drops</b> it silently (the client waits and eventually times out) or <b>rejects</b> it (the client immediately gets "connection refused"). If an app "hangs" when connecting, a firewall drop is a prime suspect.</p>`],
  ['Where you meet it', `<ul><li><b>Home router</b>: blocks unsolicited incoming connections by default.</li>
<li><b>Laptops</b>: the OS firewall prompts when an app wants to accept connections.</li>
<li><b>Cloud</b>: security groups and NSGs on every VM, plus central firewalls like Azure Firewall. Usually the first thing to check when "I can't connect to my VM".</li>
<li><b>Kubernetes</b>: NetworkPolicies act as firewalls between pods.</li>
<li><b>Web application firewalls (WAFs)</b> look inside [[http|HTTP]] requests to block attacks such as SQL injection.</li>
<li><b>Network segmentation</b>: firewalls between [[vlan|VLANs]] or subnets limit how far an attacker can spread.</li></ul>`],
  ['Key takeaway', `<p>A firewall allows or blocks traffic using rules on addresses, protocols and ports, ideally starting from "deny everything" and opening only what's needed. Stateful firewalls automatically allow replies, and silent drops show up as timeouts.</p>`]
]);

NC.explain('vpn', [
  ['The problem: private networks, public internet', `<p>A company's internal systems (file shares, intranet sites, databases) use private addresses and should never be exposed to the internet. But employees work from home and cafés, and branch offices and cloud networks need to connect to the head office. Running private cables everywhere is impossibly expensive. A <b>VPN</b> (Virtual Private Network) creates a <b>private, encrypted tunnel across the public internet</b> instead.</p>`],
  ['What a VPN does', `<p>A VPN takes your normal packet, the one addressed to a private server like 10.0.5.20, <b>encrypts the whole thing</b>, and puts it inside a <b>new outer packet</b> addressed to the company's VPN gateway on the internet. This is [[encapsulation]] used for privacy.</p>
<p>Anyone watching the café Wi-Fi only sees encrypted traffic going to the VPN gateway. They can't see which internal systems you're using, or what you send. At the gateway, the outer packet is removed and decrypted, and the original packet is delivered into the private network as if your laptop were plugged in at the office.</p>`],
  ['Two kinds of VPN', `<ul><li><b>Remote access VPN</b>: your laptop or phone connects to the company (GlobalProtect, AnyConnect, OpenVPN, WireGuard). Consumer "privacy VPN" apps work the same way, except the gateway belongs to the VPN company.</li>
<li><b>Site-to-site VPN</b>: two networks are joined permanently, for example a branch office to head office, or an on-premises data centre to an Azure VNet or AWS VPC. Usually it's IPsec between two gateways, often using [[bgp|BGP]] to share routes.</li></ul>`],
  ['Full tunnel vs split tunnel', `<p>Which traffic goes into the tunnel is decided by [[routing-table|routing]]:</p>
<ul><li><b>Full tunnel</b>: <i>all</i> your traffic goes through the company, even YouTube. That's secure and centrally filtered, but slower.</li>
<li><b>Split tunnel</b>: only company addresses (for example 10.0.0.0/8) go through the tunnel, and everything else goes straight to the internet. That's faster, with less central control.</li></ul>`],
  ['Common VPN headaches', `<ul><li><b>Overlapping addresses</b>: if your home network and the office both use 192.168.1.0/24, your laptop can't tell which is which.</li>
<li><b>Smaller packets</b>: the extra headers reduce how much data fits in each packet. Badly configured tunnels cause "small things work, big transfers hang" (see [[encapsulation]]).</li>
<li><b>Return routes</b>: the office network must know how to send replies back to VPN users' addresses.</li></ul>`],
  ['Key takeaway', `<p>A VPN encrypts private traffic and wraps it in new packets so it can safely cross the internet to a gateway, which unwraps it into the private network. It's used for remote workers and to join sites and clouds. Routing decides what goes through the tunnel.</p>`]
]);

NC.explain('proxy', [
  ['The problem: you often want a middleman', `<p>Sometimes it's useful for traffic to go through a <b>middleman</b> instead of straight from client to server. A company might want to control and log which websites employees visit. A website might want to hide its real servers, handle encryption in one place, or send different URLs to different applications. That middleman is a <b>proxy</b>.</p>`],
  ['Two kinds of proxy, facing opposite directions', `<p><b>Forward proxy</b>: it works <b>for the clients</b>. Browsers in an office are configured to send all requests to the proxy, which fetches pages on their behalf. Websites see the proxy's address, not the employee's. Companies use this to filter content, log activity, scan for malware and cache popular files.</p>
<p><b>Reverse proxy</b>: it works <b>for the servers</b>. Visitors think they're talking to the website, but they're actually talking to a proxy (NGINX, Envoy, HAProxy, Traefik, or cloud services like Azure Application Gateway) that sits in front of the real applications. It can:</p>
<ul><li>handle [[tls|HTTPS]] encryption in one place ("TLS termination");</li>
<li>route by URL: <code>/api</code> goes to the API service and <code>/</code> goes to the website;</li>
<li>spread traffic across several servers (see [[load-balancer]]);</li>
<li>cache responses, compress them and rate-limit abusive clients;</li>
<li>hide the internal servers from the internet.</li></ul>`],
  ['How the real client is remembered', `<p>When traffic goes through a reverse proxy, the application sees every request coming from the proxy's IP address. To keep the real visitor's address, the proxy adds a header such as <code>X-Forwarded-For: 198.51.100.20</code>. Applications should only trust that header when it comes from their own proxy. Otherwise anyone could fake it.</p>`],
  ['When a proxy is the source of errors', `<p>The well-known <b>502 Bad Gateway</b> and <b>504 Gateway Timeout</b> errors are produced by proxies. 502 means "the app behind me gave a bad answer or refused the connection". 504 means "the app behind me took longer than my timeout". The first place to look is the proxy's logs, then the application.</p>`],
  ['Where you meet it', `<ul><li><b>Corporate networks</b>: proxy settings in browsers, and <code>HTTPS_PROXY</code> / <code>NO_PROXY</code> environment variables for command-line tools.</li>
<li><b>Kubernetes Ingress controllers</b> are reverse proxies.</li>
<li><b>CDNs</b> like Cloudflare act as giant reverse proxies in front of websites.</li>
<li><b>API gateways</b> are reverse proxies with authentication and rate limits.</li></ul>`],
  ['Key takeaway', `<p>A proxy is a middleman for traffic. A forward proxy acts for clients going out, for control and logging. A reverse proxy acts for servers receiving traffic, handling TLS, routing, load balancing and protection. 502 and 504 errors are proxies telling you the backend failed.</p>`]
]);

NC.explain('load-balancer', [
  ['The problem: one server is never enough', `<p>A single server can only handle so many users, and if it crashes or needs an update, the whole service goes down. The answer is to run <b>several copies</b> of the application. But users need <b>one</b> address to connect to, and something must decide which copy handles each request, while avoiding copies that are broken. That something is a <b>load balancer</b>.</p>`],
  ['What a load balancer does', `<p>A load balancer offers one address (a virtual IP, or a DNS name) to the world and <b>spreads incoming traffic across a pool of backend servers</b>. If one server fails, it stops sending traffic there, so users never notice.</p>
<p>It decides where to send each request using an algorithm:</p>
<ul><li><b>Round robin</b>: take turns, server 1, then 2, then 3, then 1 again.</li>
<li><b>Least connections</b>: pick the server that's currently least busy.</li>
<li><b>Hash or affinity</b>: send the same user to the same server each time ("sticky sessions").</li></ul>`],
  ['Health checks: the most important feature', `<p>Every few seconds the load balancer <b>checks each backend</b>, either by opening a TCP connection or by requesting a URL like <code>/healthz</code> and expecting <code>200 OK</code>. Backends that fail are removed from rotation, and they're added back when they recover. That's how you can deploy new versions or lose a server without downtime.</p>
<p>Designing the health check matters. If it always says "OK" even when the app is broken, users get errors. If it fails whenever <i>any</i> dependency hiccups, every server can be removed at once and the whole service goes down.</p>`],
  ['Layer 4 vs Layer 7 load balancers', `<ul><li><b>Layer 4</b> (Azure Load Balancer, AWS NLB, Kubernetes Services): looks only at IP addresses and [[ports]]. Very fast, works for any protocol, but it can't see URLs.</li>
<li><b>Layer 7</b> (Azure Application Gateway, AWS ALB, NGINX, Kubernetes Ingress): understands [[http|HTTP]]. It can route <code>/api</code> and <code>/images</code> to different services, handle [[tls|TLS]], add headers and retry failed requests. It's effectively a smart [[proxy|reverse proxy]].</li></ul>
<p>(The "layer" numbers come from the [[osi-model|OSI model]].)</p>`],
  ['Where you meet it', `<ul><li>Practically every website or API with more than a handful of users.</li>
<li><b>Kubernetes</b>: a Service spreads traffic across pods, and <code>type: LoadBalancer</code> asks the cloud for a real one. Readiness probes decide which pods receive traffic.</li>
<li><b>Global load balancing</b>: [[dns|DNS]]-based services (Azure Front Door, Route 53, Traffic Manager) send users to the nearest healthy region.</li></ul>`],
  ['Key takeaway', `<p>A load balancer gives users one address and spreads their traffic across many backends, using health checks to skip broken ones. That provides both scale and high availability. Layer 4 balances connections; Layer 7 understands HTTP and can route by URL.</p>`]
]);

NC.explain('packet-journey', [
  ['Why this question matters', `<p>"What happens when you type a website address and press Enter?" is the classic networking interview question, and the best way to check that all the pieces fit together. Each step below uses a concept from this site. If any step feels unclear, open its page and come back.</p>`],
  ['Before you even type: getting on the network', `<p>When your laptop joined Wi-Fi, it went through the [[wifi|Wi-Fi]] association and encryption handshake, then asked [[dhcp|DHCP]] for settings. It received an [[ip-address|IP address]] (say 192.168.1.42), a [[subnet]] mask (/24), a [[default-gateway|default gateway]] (192.168.1.1) and a [[dns|DNS]] server. Without these, nothing else can happen.</p>`],
  ['Step 1: turning the name into an address', `<p>You type <code>example.com</code>. Computers need an IP address, so the browser first checks its own cache, then asks the operating system, which asks the configured DNS resolver. The resolver might ask the root, the .com servers and example.com's nameservers before answering with something like <code>203.0.113.50</code>. That's the address of the website's [[load-balancer|load balancer]].</p>`],
  ['Step 2: the first hop on your local network', `<p>Your laptop compares 203.0.113.50 with its own subnet. It's not local, so it must go to the default gateway. To send a frame to the gateway, the laptop needs the gateway's [[mac-address|MAC address]], so it uses [[arp|ARP]] ("who has 192.168.1.1?"). The frame then travels over Wi-Fi or [[ethernet|Ethernet]] to your router.</p>`],
  ['Step 3: leaving your home', `<p>Your private address can't be used on the internet, so your router performs [[nat|NAT]]. It swaps the source address and port for your home's public IP and a free port, and remembers the mapping so the reply can find its way back.</p>`],
  ['Step 4: crossing the internet', `<p>The packet now hops through your ISP and maybe 10–20 [[router|routers]]. Each one looks at the destination IP, picks the best route from its [[routing-table|routing table]] using longest prefix match, decreases the TTL, and passes the packet on. Between ISPs and cloud providers, those routes were learned through [[bgp|BGP]]. (You can watch these hops with [[icmp|traceroute]].)</p>`],
  ['Step 5: opening a connection and securing it', `<p>The browser opens a [[tcp|TCP]] connection to port 443 ([[ports]]) on the load balancer: SYN, SYN-ACK, ACK. Then it runs a [[tls|TLS]] handshake. The server proves it really is example.com with its certificate, and both sides agree on an encryption key. Along the way, [[firewall|firewalls]] checked that traffic to port 443 is allowed.</p>`],
  ['Step 6: asking for the page', `<p>Over the encrypted connection, the browser sends an [[http|HTTP]] request: <code>GET /</code> with <code>Host: example.com</code>. The load balancer (acting as a [[proxy|reverse proxy]]) decrypts it, picks a healthy web server, and forwards the request. The server builds the page and replies <code>200 OK</code> with HTML.</p>`],
  ['Step 7: the reply comes home, and it all repeats', `<p>The response travels back the same way in reverse. Your router uses its NAT table to send it to your laptop, TCP puts the bytes in order, TLS decrypts them, and the browser renders the page. The HTML mentions CSS, scripts and images, so the browser makes more requests. Thanks to caching (DNS answers, reused connections, browser cache), those are much faster than the first one.</p>`],
  ['Key takeaway', `<p>One click uses almost every layer of networking: DHCP and Wi-Fi to join, DNS to find the address, ARP and the gateway for the first hop, NAT to leave home, routing and BGP to cross the internet, TCP and TLS to connect securely, HTTP to ask, and a load balancer to answer. If you can explain each step, you understand networking.</p>`]
]);
