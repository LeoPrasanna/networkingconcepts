/* Tracks: edge, capstone. */

NC.add({
  id: 'firewall', track: 'edge', title: 'Firewall', short: 'Firewall', layer: 'Layers 3–4 (and 7)', level: 'Intermediate',
  aka: ['security group', 'nsg', 'nacl', 'iptables', 'nftables', 'ufw', 'stateful', 'waf', 'network policy'],
  summary: 'A gatekeeper that allows or blocks traffic based on rules (IP, port, protocol, connection state). Default deny is the safe starting point.',
  prereqs: ['ports', 'tcp'], related: ['nat', 'vpn', 'proxy', 'icmp', 'vlan'],
  what: `<p>A <b>firewall</b> enforces policy at a boundary: a host (ufw, Windows Defender Firewall), a network edge (appliances, cloud firewalls), or between segments ([[vlan|VLANs]], subnets, Kubernetes namespaces). Rules match on source and destination IP, protocol and [[ports|port]], and often <b>connection state</b>.</p>
<ul><li><b>Stateless</b> (AWS NACLs, basic ACLs): every packet is judged alone, so you must allow return traffic explicitly.</li>
<li><b>Stateful</b> (security groups, Azure NSGs, nftables with conntrack): if the outbound request was allowed, the replies are allowed automatically.</li>
<li><b>Next-gen / WAF</b>: inspect Layer 7, for example blocking SQL injection in HTTP requests.</li></ul>`,
  how: `<p>Rules are evaluated in order (or by priority), and the first match wins, ending in a <b>default policy</b>. Good practice is <b>default deny inbound</b>: allow only what is needed, from only who needs it. A <b>drop</b> is silent and the client times out. A <b>reject</b> sends a RST or ICMP and the client fails fast. Segmenting tiers (web → app → DB) limits how far an attacker can move.</p>`,
  analogy: 'A building’s security desk with a guest list. Residents walking back in are recognised (stateful). Strangers need to be on the list for a specific floor (port). Everyone else is turned away.',
  basic: { title: 'Lock down a Linux server with ufw', html: `<pre><code>$ sudo ufw default deny incoming
$ sudo ufw default allow outgoing
$ sudo ufw allow 22/tcp          # better: ufw allow from 198.51.100.0/24 to any port 22
$ sudo ufw allow 443/tcp
$ sudo ufw enable
$ sudo ufw status verbose</code></pre>` },
  intermediate: { title: 'An nftables ruleset, and the cloud equivalents', html: `<pre><code>table inet filter {
  chain input {
    type filter hook input priority 0; policy drop;
    ct state established,related accept      # stateful: allow replies
    iif "lo" accept
    meta l4proto ipv6-icmp accept            # IPv6 needs ICMPv6 (Neighbor Discovery)
    icmp type { echo-request, destination-unreachable, time-exceeded } accept
    tcp dport { 22, 443 } accept
  }
}</code></pre>
<ul><li><b>AWS</b>: security groups are stateful, allow-only, and attached to ENIs. NACLs are stateless and per subnet, so remember the ephemeral return ports.</li>
<li><b>Azure</b>: NSGs are stateful, priority-ordered, and attach to a subnet or NIC. Use “IP flow verify” in Network Watcher to see which rule matched.</li>
<li><b>Kubernetes</b>: <code>NetworkPolicy</code> (enforced by the CNI) works as a per-pod firewall. Start with a default-deny policy per namespace.</li></ul>` },
  pitfalls: [
    'Allowing 0.0.0.0/0 on SSH, RDP or database ports.',
    'Using a stateless ACL without allowing return traffic on ephemeral ports.',
    'Blocking all ICMP, which breaks PMTUD and IPv6.',
    'A drop rule making an outage look like a slow app (timeouts instead of fast failures).'
  ],
  check: [
    { q: 'A stateful firewall allows outbound TCP 443. Do you need an inbound rule for the replies?', a: 'No. Replies belong to an established connection and are allowed automatically.' },
    { q: 'Client sees a timeout versus “connection refused”. Which suggests a firewall DROP?', a: 'The timeout. Refused means a RST came back.' }
  ],
  refs: [
    { t: 'NIST SP 800-41 Rev. 1: Guidelines on Firewalls and Firewall Policy', u: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final' },
    { t: 'RFC 2979: Behavior of and Requirements for Internet Firewalls', u: 'https://www.rfc-editor.org/rfc/rfc2979' },
    { t: 'nftables wiki', u: 'https://wiki.nftables.org/wiki-nftables/index.php/Main_Page' },
    { t: 'Kubernetes Network Policies', u: 'https://kubernetes.io/docs/concepts/services-networking/network-policies/' }
  ],
  scene: {
    h: 380,
    nodes: [
      { id: 'u', x: 90, y: 90, icon: 'user', label: 'User', sub: '198.51.100.20' },
      { id: 'x', x: 90, y: 290, icon: 'user', label: 'Scanner', sub: '192.0.2.66' },
      { id: 'net', x: 260, y: 190, icon: 'globe', label: 'Internet', sub: '' },
      { id: 'fw', x: 440, y: 190, icon: 'shield', label: 'Firewall', sub: 'allow 443 · deny rest' },
      { id: 'web', x: 660, y: 90, icon: 'server', label: 'Web :443', sub: '' },
      { id: 'db', x: 660, y: 290, icon: 'server', label: 'DB :5432', sub: 'from web only' }
    ],
    links: [['u', 'net'], ['x', 'net'], ['net', 'fw'], ['fw', 'web'], ['fw', 'db'], ['web', 'db', { label: 'internal' }]],
    steps: [
      { caption: 'Rule “allow TCP 443 to web” matches, so the connection passes.', packets: [{ path: ['u', 'net', 'fw', 'web'], label: 'TCP 443 SYN', c: 'green' }], hl: ['fw'] },
      { caption: 'Stateful: the reply belongs to an established connection, so it is allowed back with no extra rule.', packets: [{ path: ['web', 'fw', 'net', 'u'], label: 'SYN-ACK', c: 'green' }] },
      { caption: 'SSH from the internet matches no allow rule. The default deny drops it silently, and the scanner just times out.', packets: [{ path: ['x', 'net', 'fw'], label: 'TCP 22', c: 'red', drop: true }], hl: ['fw'] },
      { caption: 'The database is never exposed to the internet.', packets: [{ path: ['x', 'net', 'fw'], label: 'TCP 5432 → DB', c: 'red', drop: true }] },
      { caption: 'Internally, only the web tier may reach the database. Segmentation limits the blast radius if web is compromised.', packets: [{ path: ['web', 'db'], label: 'TCP 5432', c: 'blue' }], hl: ['db'] }
    ]
  }
});

NC.add({
  id: 'vpn', track: 'edge', title: 'VPN', short: 'VPN', layer: 'Layer 3 (tunnel)', level: 'Intermediate',
  aka: ['tunnel', 'wireguard', 'ipsec', 'openvpn', 'site-to-site', 'split tunnel', 'remote access'],
  summary: 'A Virtual Private Network wraps private packets in encrypted outer packets, so they can cross the public internet as if on a private link.',
  prereqs: ['encapsulation', 'routing-table', 'tls'], related: ['firewall', 'nat', 'bgp', 'udp'],
  what: `<p>A <b>VPN</b> builds an encrypted <b>tunnel</b> between two endpoints. The original (inner) IP packet is encrypted and placed inside a new (outer) packet addressed to the VPN gateway. This is [[encapsulation]] used for security.</p>
<ul><li><b>Remote access</b>: a laptop to the corporate network.</li><li><b>Site-to-site</b>: an office or cloud VNet/VPC to a data center, usually IPsec with [[bgp|BGP]] for routes.</li></ul>
<p>Common protocols: <b>IPsec</b> (IKEv2), <b>WireGuard</b> (UDP 51820, a small codebase, modern cryptography), <b>OpenVPN</b> (TLS-based).</p>`,
  how: `<p>Which traffic enters the tunnel is a [[routing-table|routing]] decision. In a <b>full tunnel</b>, the default route points into the VPN and everything goes through the company. In a <b>split tunnel</b>, only specific prefixes (for example 10.0.0.0/16) go into the tunnel and the rest goes straight to the internet.</p>
<p>Costs: extra headers shrink the effective MTU (WireGuard is typically 1420), and you add latency to the gateway. Both sides must have <b>non-overlapping address space</b>.</p>`,
  analogy: 'Putting a sealed, addressed envelope inside an armoured courier pouch addressed to your office’s mailroom. Anyone handling the pouch sees only “to: mailroom”. The mailroom opens it and delivers the envelope internally.',
  basic: { title: 'A WireGuard client in a dozen lines', html: `<pre><code># /etc/wireguard/wg0.conf
[Interface]
PrivateKey = &lt;client-private-key&gt;
Address    = 10.8.0.2/32

[Peer]
PublicKey  = &lt;server-public-key&gt;
Endpoint   = vpn.example.com:51820
AllowedIPs = 10.0.0.0/16          # split tunnel. 0.0.0.0/0 = full tunnel
PersistentKeepalive = 25          # keep NAT/firewall state alive

$ sudo wg-quick up wg0
$ sudo wg show                    # latest handshake, bytes transferred
$ ip route get 10.0.5.20          # → dev wg0</code></pre>
<p>In WireGuard, <code>AllowedIPs</code> works as both the routing table and the access list.</p>` },
  intermediate: { title: 'Site-to-site into the cloud', html: `<ul><li>An Azure VPN Gateway or AWS Site-to-Site VPN builds IPsec tunnels to your on-prem device. Enable <b>BGP</b> on the tunnel so new subnets are advertised automatically instead of edited into static routes on both sides.</li>
<li>Use two tunnels (active/active) for resilience, and monitor tunnel state, not just the device.</li>
<li><b>Overlapping CIDRs</b> (both sides use 10.0.0.0/16) can’t be routed. The fix is re-addressing, or NAT on the tunnel, which is painful. Plan IP space across the company.</li>
<li>If large transfers hang but SSH works, suspect MTU. Clamp the TCP MSS on the tunnel interface.</li></ul>` },
  pitfalls: [
    'Full-tunnel VPNs pulling all video-call traffic through HQ.',
    'Forgetting the return route on the corporate side for the VPN client pool (10.8.0.0/24).',
    'Treating “on the VPN” as fully trusted. Zero-trust approaches authenticate each request instead.'
  ],
  check: [
    { q: 'What does an eavesdropper on café Wi-Fi see when you use a VPN?', a: 'Encrypted packets between your laptop and the VPN gateway. Not the inner destinations or content.' },
    { q: 'What decides whether traffic to 8.8.8.8 goes through the tunnel?', a: 'Routing: whether a route covering 8.8.8.8 (for example 0.0.0.0/0) points into the tunnel, which is AllowedIPs in WireGuard.' }
  ],
  refs: [
    { t: 'RFC 4301: Security Architecture for IP (IPsec)', u: 'https://www.rfc-editor.org/rfc/rfc4301' },
    { t: 'RFC 7296: IKEv2', u: 'https://www.rfc-editor.org/rfc/rfc7296' },
    { t: 'WireGuard', u: 'https://www.wireguard.com/' }
  ],
  scene: {
    h: 330,
    zones: [{ x: 420, y: 60, w: 365, h: 230, label: 'Corporate network 10.0.0.0/16', c: 'green' }],
    nodes: [
      { id: 'lap', x: 90, y: 170, icon: 'laptop', label: 'Laptop @ café', sub: 'tunnel IP 10.8.0.2' },
      { id: 'net', x: 290, y: 170, icon: 'globe', label: 'Internet', sub: '' },
      { id: 'gw', x: 510, y: 170, icon: 'lock', label: 'VPN gateway', sub: '203.0.113.1:51820' },
      { id: 'app', x: 700, y: 170, icon: 'server', label: 'Intranet app', sub: '10.0.5.20' }
    ],
    links: [['lap', 'net', { dashed: true }], ['net', 'gw', { label: 'encrypted tunnel' }], ['gw', 'app']],
    steps: [
      { caption: 'An app on the laptop sends to 10.0.5.20, a private address that isn’t reachable over the internet.', hl: ['lap'] },
      { caption: 'The VPN client encrypts the whole inner packet and wraps it in an outer UDP packet addressed to the gateway.', packets: [{ path: ['lap', 'net', 'gw'], label: 'UDP 51820 { 🔒 10.8.0.2→10.0.5.20 }', c: 'purple' }] },
      { caption: 'The gateway authenticates and decrypts the packet, then forwards the original inner packet into the private network.', packets: [{ path: ['gw', 'app'], label: '10.8.0.2 → 10.0.5.20', c: 'blue' }], hl: ['gw'] },
      { caption: 'Replies take the reverse path and are re-encrypted at the gateway. At the café, observers see only noise going to 203.0.113.1.', packets: [{ path: ['app', 'gw', 'net', 'lap'], label: 'reply (encrypted back)', c: 'green' }] },
      { caption: 'Split tunnel: only 10.0.0.0/16 uses the tunnel. Other traffic, such as a video call, goes straight out.', packets: [{ path: ['lap', 'net'], label: 'meet.example.org (direct)', c: 'amber' }] }
    ]
  }
});

NC.add({
  id: 'proxy', track: 'edge', title: 'Proxy & Reverse Proxy', short: 'Proxy', layer: 'Layer 7 · Application', level: 'Intermediate',
  aka: ['forward proxy', 'reverse proxy', 'nginx', 'envoy', 'x-forwarded-for', 'https_proxy', 'ingress', 'api gateway'],
  summary: 'A middleman that makes requests on someone’s behalf. A forward proxy serves clients going out. A reverse proxy serves servers by receiving traffic coming in.',
  prereqs: ['http', 'tls'], related: ['load-balancer', 'firewall', 'nat'],
  what: `<ul><li><b>Forward proxy</b> (client side): browsers or apps send their requests to the proxy, which fetches on their behalf. Used for corporate egress control, logging and caching. Sites see the proxy’s IP.</li>
<li><b>Reverse proxy</b> (server side): clients think they are talking to the site, but they reach a proxy (NGINX, Envoy, HAProxy, Traefik, cloud app gateways) that terminates [[tls|TLS]], routes by host or path, adds headers, caches, rate-limits, and hides the backends. A Kubernetes Ingress controller is a reverse proxy.</li></ul>`,
  how: `<p>Because the backend’s TCP connection now comes from the proxy, the client’s real IP is passed in headers: <code>X-Forwarded-For</code>, <code>X-Forwarded-Proto</code>, or the standard <code>Forwarded</code> (RFC 7239). Backends must trust those headers <b>only from the proxy</b>, otherwise anyone can spoof their IP.</p>
<p>For HTTPS through a forward proxy, the client sends <code>CONNECT host:443</code> and the proxy just tunnels bytes, unless it is a TLS-inspecting proxy with a corporate CA installed on your machine.</p>`,
  analogy: 'A forward proxy is a personal assistant who makes calls for you, so the other side sees the assistant’s number. A reverse proxy is a company switchboard: callers dial one number, and the operator routes them to the right department.',
  basic: { title: 'Use a forward proxy', html: `<pre><code>$ curl -x http://proxy.corp.example:3128 https://example.com -I

# Most CLI tools honour these environment variables
export HTTPS_PROXY=http://proxy.corp.example:3128
export NO_PROXY=localhost,127.0.0.1,.svc,.cluster.local,10.0.0.0/8</code></pre>
<p>Forgetting <code>NO_PROXY</code> for internal names is a classic cause of “works with curl, fails inside the cluster”.</p>` },
  intermediate: { title: 'An NGINX reverse proxy that routes by path', html: `<pre><code>server {
  listen 443 ssl;
  server_name app.example.com;
  ssl_certificate     /etc/ssl/app.crt;
  ssl_certificate_key /etc/ssl/app.key;

  location /api/ {
    proxy_pass http://127.0.0.1:8080;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_read_timeout 30s;                 # too short gives 504s on slow endpoints
  }
  location / {
    proxy_pass http://127.0.0.1:3000;
  }
}</code></pre>
<p>When you see <b>502</b>, the backend refused, crashed or sent garbage. <b>504</b> means the backend was slower than the proxy’s timeout. Look in the proxy’s error log first.</p>` },
  pitfalls: [
    'Trusting X-Forwarded-For from anyone. Only accept it from known proxy IPs.',
    'Proxy timeouts shorter than legitimate long requests (uploads, reports).',
    'Missing NO_PROXY entries that send internal traffic to the corporate proxy.'
  ],
  check: [
    { q: 'Which type of proxy is a Kubernetes Ingress controller?', a: 'A reverse proxy. It receives inbound traffic and routes it to backend Services.' },
    { q: 'How does a backend behind a reverse proxy learn the client’s IP?', a: 'From headers such as X-Forwarded-For or Forwarded, set by the trusted proxy.' }
  ],
  refs: [
    { t: 'RFC 9110 §3.7: Intermediaries', u: 'https://www.rfc-editor.org/rfc/rfc9110#section-3.7' },
    { t: 'RFC 7239: Forwarded HTTP Extension', u: 'https://www.rfc-editor.org/rfc/rfc7239' },
    { t: 'NGINX ngx_http_proxy_module', u: 'https://nginx.org/en/docs/http/ngx_http_proxy_module.html' }
  ],
  scene: {
    h: 370,
    nodes: [
      { id: 'c', x: 80, y: 180, icon: 'pc', label: 'Employee PC', sub: '' },
      { id: 'fp', x: 240, y: 180, icon: 'proxy', label: 'Forward proxy', sub: 'corp egress' },
      { id: 'net', x: 400, y: 180, icon: 'globe', label: 'Internet', sub: '' },
      { id: 'rp', x: 560, y: 180, icon: 'proxy', label: 'Reverse proxy', sub: 'TLS + routing' },
      { id: 'web', x: 725, y: 80, icon: 'server', label: 'web :3000', sub: '/' },
      { id: 'api', x: 725, y: 290, icon: 'server', label: 'api :8080', sub: '/api/*' }
    ],
    links: [['c', 'fp'], ['fp', 'net'], ['net', 'rp'], ['rp', 'web'], ['rp', 'api']],
    steps: [
      { caption: 'The PC is configured to send web traffic to the forward proxy, which enforces company policy and logs requests.', packets: [{ path: ['c', 'fp'], label: 'CONNECT app.example.com:443', c: 'blue' }], hl: ['fp'] },
      { caption: 'The forward proxy connects out on the client’s behalf, so the site sees the proxy’s IP, not the PC’s.', packets: [{ path: ['fp', 'net', 'rp'], label: 'TLS to app.example.com', c: 'blue' }] },
      { caption: 'The reverse proxy terminates TLS and routes by path: /api/* goes to the API service, with X-Forwarded-For added.', packets: [{ path: ['rp', 'api'], label: 'GET /api/orders + XFF', c: 'purple' }], hl: ['rp'] },
      { caption: 'The response flows back through both proxies.', packets: [{ path: ['api', 'rp', 'net', 'fp', 'c'], label: '200 OK', c: 'green' }] },
      { caption: '/ goes to the web frontend. Clients never learn the backend addresses.', packets: [{ path: ['c', 'fp', 'net', 'rp', 'web'], label: 'GET /', c: 'blue' }], hl: ['web'] },
      { caption: 'Forward proxies also enforce policy: a blocked category never leaves the building.', packets: [{ path: ['c', 'fp'], label: 'blocked-site.example', c: 'red', drop: true }], hl: ['fp'] }
    ]
  }
});

NC.add({
  id: 'load-balancer', track: 'edge', title: 'Load Balancer', short: 'Load balancer', layer: 'Layer 4 or 7', level: 'Intermediate',
  aka: ['lb', 'alb', 'nlb', 'application gateway', 'health check', 'round robin', 'least connections', 'vip', 'kubernetes service', 'ingress'],
  summary: 'Spreads traffic across a pool of healthy backends behind one address. This gives you scale, and lets servers fail or be deployed without users noticing.',
  prereqs: ['tcp', 'http'], related: ['proxy', 'dns', 'nat', 'tls', 'osi-model'],
  what: `<p>A <b>load balancer</b> exposes a <b>virtual IP (VIP)</b> or DNS name and distributes connections or requests across backend servers.</p>
<ul><li><b>L4 LB</b> (AWS NLB, Azure Load Balancer, Kubernetes <code>Service</code>/kube-proxy, IPVS): balances TCP/UDP connections by IP and port. Very fast, protocol-agnostic.</li>
<li><b>L7 LB</b> (AWS ALB, Azure Application Gateway, NGINX, Envoy, Ingress): a [[proxy|reverse proxy]] that understands [[http|HTTP]], so it can route by host or path, terminate [[tls|TLS]], retry, and do sticky sessions by cookie.</li></ul>`,
  how: `<p>Algorithms: <b>round robin</b>, <b>least connections</b>, <b>weighted</b>, and <b>hash</b>-based (source IP or header) for affinity. <b>Health checks</b> probe each backend, either a TCP connect or an HTTP <code>GET /healthz</code> expecting 200. Failing backends are removed from rotation, and recovered ones are added back. <b>Connection draining</b> lets in-flight requests finish during deploys.</p>
<p>Global load balancing across regions is usually done with [[dns|DNS]] (geo or latency routing) or anycast via [[bgp|BGP]].</p>`,
  analogy: 'A restaurant host seating guests across several waiters, skipping the one who just went on break, and maybe giving regulars the same waiter (session affinity).',
  basic: { title: 'NGINX as a simple load balancer', html: `<pre><code>upstream app {
  least_conn;
  server 10.0.1.11:8080 max_fails=3 fail_timeout=10s;
  server 10.0.1.12:8080 max_fails=3 fail_timeout=10s;
  server 10.0.1.13:8080 backup;      # used only if the others are down
}
server {
  listen 80;
  location / { proxy_pass http://app; }
}

$ for i in 1 2 3 4; do curl -s http://lb.example/whoami; done
app-1
app-2
app-1
app-2</code></pre>` },
  intermediate: { title: 'Kubernetes and cloud load balancers', html: `<pre><code># L4: a Service of type LoadBalancer gets a cloud LB with a public VIP
apiVersion: v1
kind: Service
metadata: { name: web }
spec:
  type: LoadBalancer
  selector: { app: web }
  ports: [{ port: 443, targetPort: 8443, protocol: TCP }]</code></pre>
<ul><li>The readiness probe decides whether a pod receives traffic. A wrong probe either sends traffic to a pod that isn’t ready (you see 5xx) or removes every pod (total outage).</li>
<li>L4 LB + Ingress (L7) is the common pattern: one cloud LB, and many hostnames and paths routed inside the cluster.</li>
<li>Preserving the client IP: L4 with <code>externalTrafficPolicy: Local</code>, or the PROXY protocol, or X-Forwarded-For on L7.</li>
<li>Design health endpoints carefully. Check the process and its <i>critical</i> dependencies, not every downstream service, or one dependency blip removes the whole fleet.</li></ul>` },
  pitfalls: [
    'Health checks that always return 200 even when the app is broken.',
    'Health checks so strict that a shared dependency failure ejects every backend at once.',
    'Sticky sessions that hide state problems and unbalance load. Prefer stateless backends.',
    'LB idle timeouts shorter than long-polling or WebSocket connections.'
  ],
  check: [
    { q: 'You need to route /api and /images to different services. L4 or L7?', a: 'L7. Only an HTTP-aware load balancer can see the URL path.' },
    { q: 'What happens when a backend fails its health checks?', a: 'The LB stops sending it new traffic until it passes again.' }
  ],
  refs: [
    { t: 'NGINX: HTTP load balancing', u: 'https://nginx.org/en/docs/http/load_balancing.html' },
    { t: 'HAProxy documentation', u: 'https://docs.haproxy.org/' },
    { t: 'Kubernetes: Service', u: 'https://kubernetes.io/docs/concepts/services-networking/service/' }
  ],
  scene: {
    h: 390,
    nodes: [
      { id: 'c1', x: 90, y: 100, icon: 'user', label: 'Client 1', sub: '' },
      { id: 'c2', x: 90, y: 280, icon: 'user', label: 'Client 2', sub: '' },
      { id: 'lb', x: 360, y: 190, icon: 'lb', label: 'Load balancer', sub: 'VIP 203.0.113.50' },
      { id: 's1', x: 670, y: 70, icon: 'server', label: 'app-1', sub: 'healthy ✓' },
      { id: 's2', x: 670, y: 190, icon: 'server', label: 'app-2', sub: 'healthy ✓' },
      { id: 's3', x: 670, y: 310, icon: 'server', label: 'app-3', sub: 'healthy ✓' }
    ],
    links: [['c1', 'lb'], ['c2', 'lb'], ['lb', 's1'], ['lb', 's2'], ['lb', 's3']],
    steps: [
      { caption: 'Round robin: request 1 goes to app-1.', packets: [{ path: ['c1', 'lb', 's1'], label: 'req 1', c: 'blue' }] },
      { caption: 'Request 2 goes to app-2.', packets: [{ path: ['c2', 'lb', 's2'], label: 'req 2', c: 'purple' }] },
      { caption: 'Request 3 goes to app-3.', packets: [{ path: ['c1', 'lb', 's3'], label: 'req 3', c: 'amber' }] },
      { caption: 'Health checks run every few seconds. app-2 stops answering…', packets: [{ path: ['lb', 's1'], label: 'GET /healthz', c: 'teal' }, { path: ['lb', 's2'], label: 'GET /healthz', c: 'red', drop: true }, { path: ['lb', 's3'], label: 'GET /healthz', c: 'teal' }], hl: ['lb'] },
      { caption: '…and after a few failures it is taken out of rotation.', set: { s2: 'unhealthy ✗ (out)' }, hl: ['s2'] },
      { caption: 'New requests skip app-2. Users never notice.', packets: [{ path: ['c2', 'lb', 's1'], label: 'req 4', c: 'blue' }], set: { s2: 'unhealthy ✗ (out)' } },
      { caption: 'Request 5 goes to app-3.', packets: [{ path: ['c1', 'lb', 's3'], label: 'req 5', c: 'amber' }], set: { s2: 'unhealthy ✗ (out)' } },
      { caption: 'app-2 recovers, passes its checks again, and rejoins the pool.', packets: [{ path: ['lb', 's2'], label: 'GET /healthz → 200', c: 'green' }], set: { s2: 'healthy ✓' }, hl: ['s2'] }
    ]
  }
});

NC.add({
  id: 'packet-journey', track: 'capstone', title: 'What happens when you open a website', short: 'Packet journey', layer: 'All layers', level: 'Review',
  aka: ['end to end', 'interview', 'what happens when', 'capstone', 'journey'],
  summary: 'One request to https://example.com, traced end to end. It touches DHCP, ARP, DNS, NAT, routing, TCP, TLS, HTTP and load balancing.',
  prereqs: ['dhcp', 'arp', 'nat', 'dns', 'tls', 'load-balancer'], related: ['bgp', 'default-gateway', 'http', 'osi-model'],
  what: `<p>This is the classic interview question, and the best way to check that the whole picture fits together. Every step links to its own page.</p>
<ol>
<li><b>Boot.</b> [[dhcp|DHCP]] gave the laptop its IP, [[subnet|mask]], [[default-gateway|gateway]] and DNS server. [[wifi|Wi-Fi]] or [[ethernet|Ethernet]] provides the link.</li>
<li><b>Name lookup.</b> The browser checks its cache, then the OS asks the configured resolver. [[dns|DNS]] answers <code>example.com → 203.0.113.50</code>, which is a [[load-balancer|load balancer]] VIP.</li>
<li><b>First hop.</b> 203.0.113.50 isn’t local, so the laptop [[arp|ARPs]] for the gateway’s [[mac-address|MAC]] and sends the frame there.</li>
<li><b>Leaving home.</b> The router applies [[nat|NAT]], rewriting the private source to the public IP and port.</li>
<li><b>Across the internet.</b> Each [[router]] does a longest-prefix lookup in its [[routing-table|routing table]] and decrements the TTL. Between providers, those routes were learned through [[bgp|BGP]].</li>
<li><b>Connection.</b> A [[tcp|TCP]] three-way handshake to port 443 ([[ports]]), then a [[tls|TLS]] handshake: certificate checked, keys agreed.</li>
<li><b>Request.</b> [[http|HTTP]] <code>GET /</code>. The load balancer terminates TLS, picks a healthy backend and [[proxy|proxies]] the request.</li>
<li><b>Response.</b> HTML comes back along the reverse path. The browser parses it and repeats the steps for CSS, JS and images, reusing connections and cached DNS.</li>
</ol>`,
  how: `<p>Notice how each layer only solves its own problem. Ethernet gets the frame to the next hop. IP gets the packet across networks. TCP makes it reliable. TLS makes it private. HTTP carries meaning. When something breaks, ask which step failed. The basic example below lets you watch each step.</p>`,
  analogy: 'Ordering a parcel internationally: you look up the shop’s address, hand the parcel to your building’s mailroom, it crosses many sorting hubs, gets signed for, and the shop’s front desk routes it to the right department.',
  basic: { title: 'Observe each stage from your terminal', html: `<pre><code>ip addr; ip route show default             # 1. DHCP results: IP + gateway
ip neigh show                               # 3. ARP entry for the gateway
dig +short example.com                      # 2. DNS
curl -s https://ifconfig.me; echo           # 4. your NAT'd public IP
traceroute -n example.com                   # 5. router hops
curl -v https://example.com -o /dev/null    # 6-8. TCP connect, TLS, HTTP</code></pre>` },
  intermediate: { title: 'Time every phase with curl', html: `<pre><code>$ curl -o /dev/null -s -w '\\
dns      %{time_namelookup}s\\n\\
tcp      %{time_connect}s\\n\\
tls      %{time_appconnect}s\\n\\
ttfb     %{time_starttransfer}s\\n\\
total    %{time_total}s\\n' https://example.com
dns      0.012s
tcp      0.031s      # TCP handshake took ~19 ms (one RTT)
tls      0.068s      # TLS handshake took ~37 ms
ttfb     0.142s      # ~74 ms of server think-time + one RTT
total    0.145s</code></pre>
<p>The times are cumulative. Subtract neighbours to find the slow phase. Slow DNS points at the resolver or TTLs. Slow TCP means RTT or packet loss. Slow TLS means RTT, OCSP checks or CPU. Slow TTFB means the backend, or a proxy or LB queue.</p>` },
  pitfalls: [
    'Describing only DNS and HTTP. Interviewers want the routing, NAT and TCP/TLS layers too.',
    'Forgetting caches (browser, OS, resolver DNS cache, connection reuse), which skip most of these steps on a second visit.'
  ],
  check: [
    { q: 'Whose MAC address is on the first frame your laptop sends toward example.com?', a: 'The default gateway’s (as destination) and your NIC’s (as source).' },
    { q: 'Where does the source IP of your packet first change, and why?', a: 'At your home router, because of NAT. Private 192.168.x.x addresses aren’t routable on the internet.' }
  ],
  refs: [
    { t: 'RFC 1122: Requirements for Internet Hosts', u: 'https://www.rfc-editor.org/rfc/rfc1122' },
    { t: 'RFC 9110: HTTP Semantics', u: 'https://www.rfc-editor.org/rfc/rfc9110' },
    { t: 'RFC 8446: TLS 1.3', u: 'https://www.rfc-editor.org/rfc/rfc8446' }
  ],
  scene: {
    h: 330,
    nodes: [
      { id: 'lap', x: 70, y: 200, icon: 'laptop', label: 'Laptop', sub: '' },
      { id: 'rtr', x: 225, y: 200, icon: 'router', label: 'Home router', sub: 'NAT 198.51.100.7' },
      { id: 'isp', x: 400, y: 200, icon: 'globe', label: 'ISP / Internet', sub: 'BGP routes' },
      { id: 'dns', x: 400, y: 60, icon: 'dns', label: 'DNS resolver', sub: '' },
      { id: 'lb', x: 580, y: 200, icon: 'lb', label: 'Load balancer', sub: '203.0.113.50' },
      { id: 'srv', x: 730, y: 200, icon: 'server', label: 'Web server', sub: '' }
    ],
    links: [['lap', 'rtr', { dashed: true, label: 'Wi-Fi' }], ['rtr', 'isp'], ['isp', 'dns'], ['isp', 'lb'], ['lb', 'srv']],
    steps: [
      { caption: 'Already done at boot: DHCP gave the laptop an IP, mask, gateway and DNS server.', set: { lap: '192.168.1.42 (DHCP)' }, hl: ['lap'] },
      { caption: 'To send anything off the LAN, the laptop needs the gateway’s MAC address, so it uses ARP.', packets: [{ path: ['lap', 'rtr', 'lap'], label: 'ARP: gateway MAC?', c: 'amber' }] },
      { caption: 'DNS: resolve example.com to an IP (UDP 53, NAT’d on the way out).', packets: [{ path: ['lap', 'rtr', 'isp', 'dns'], label: 'A? example.com', c: 'purple' }] },
      { caption: 'The answer is the load balancer’s virtual IP.', packets: [{ path: ['dns', 'isp', 'rtr', 'lap'], label: 'A 203.0.113.50', c: 'purple' }] },
      { caption: 'TCP handshake to port 443. NAT rewrites the source, and routers forward hop by hop on BGP-learned routes.', packets: [{ path: ['lap', 'rtr', 'isp', 'lb'], label: 'SYN → :443', c: 'blue' }], set: { lap: '192.168.1.42 (DHCP)' } },
      { caption: 'SYN-ACK comes back, then the ACK. The connection is established.', packets: [{ path: ['lb', 'isp', 'rtr', 'lap'], label: 'SYN-ACK', c: 'blue' }] },
      { caption: 'TLS handshake: the certificate for example.com is verified and session keys are agreed.', packets: [{ path: ['lap', 'rtr', 'isp', 'lb'], label: 'TLS ClientHello', c: 'green' }] },
      { caption: 'HTTP request. The LB terminates TLS and proxies it to a healthy backend.', packets: [{ path: ['lap', 'rtr', 'isp', 'lb', 'srv'], label: 'GET / (encrypted)', c: 'amber' }], hl: ['srv'] },
      { caption: 'The response returns along the reverse path. The browser renders and repeats for CSS, JS and images.', packets: [{ path: ['srv', 'lb', 'isp', 'rtr', 'lap'], label: '200 OK + HTML', c: 'green' }], hl: ['lap'] }
    ]
  }
});
