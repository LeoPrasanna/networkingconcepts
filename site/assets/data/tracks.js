/* Track order = learning order. A concept's prereqs must live in the same or an earlier track (enforced by scripts/validate.mjs). */
var NC = window.NC = {
  tracks: [
    { id: 'foundations', title: 'Foundations', short: 'Foundations', color: '#8b5cf6', level: 'Beginner', blurb: 'The mental models every other page builds on: layers, models, and how data gets wrapped for the trip.' },
    { id: 'link', title: 'Local network (Layers 1–2)', short: 'Local network', color: '#3b82f6', level: 'Beginner', blurb: 'How devices on the same LAN find and talk to each other: cables, radio, MAC addresses, switches, ARP and VLANs.' },
    { id: 'addressing', title: 'IP addressing (Layer 3)', short: 'IP addressing', color: '#06b6d4', level: 'Beginner → Intermediate', blurb: 'Giving every device a routable address: IPv4, IPv6, subnets, DHCP, static IPs and NAT.' },
    { id: 'routing', title: 'Routing', short: 'Routing', color: '#10b981', level: 'Intermediate', blurb: 'How packets cross networks: routers, gateways, routing tables, static routes, OSPF inside a company, BGP across the internet, and ICMP for diagnostics.' },
    { id: 'transport', title: 'Transport (Layer 4)', short: 'Transport', color: '#f59e0b', level: 'Beginner → Intermediate', blurb: 'From host-to-host to app-to-app: ports, reliable TCP streams and lightweight UDP datagrams.' },
    { id: 'services', title: 'Application services', short: 'Services', color: '#ec4899', level: 'Intermediate', blurb: 'The protocols you touch every day: DNS turns names into addresses, HTTP moves the web, TLS keeps it private.' },
    { id: 'edge', title: 'Security & scale', short: 'Security & scale', color: '#ef4444', level: 'Intermediate', blurb: 'Controlling and scaling traffic in production: firewalls, VPNs, proxies and load balancers.' },
    { id: 'capstone', title: 'Putting it together', short: 'Capstone', color: '#84cc16', level: 'Review', blurb: 'One end-to-end trace that touches nearly every concept on this site.' }
  ],
  concepts: [],
  add: function (c) { this.concepts.push(c); },
  // Beginner-friendly long-form explanation: list of [heading, html] sections, attached after the concept is defined.
  explain: function (id, sections) { this._explain = this._explain || {}; this._explain[id] = sections; },
  // Beginner diagram text: intro + one [title, caption, opts] per scene step (opts: say {at, text}, l [packet labels]).
  // Applied straight onto the concept's scene so the site, narration and validator all see the same text.
  sceneText: function (id, intro, steps) {
    var c = this.concepts.find(function (x) { return x.id === id; }), errs = this._sceneErr = this._sceneErr || [];
    if (!c) { errs.push('sceneText for unknown concept ' + id); return; }
    if (steps.length !== c.scene.steps.length) errs.push(id + ': sceneText has ' + steps.length + ' steps, scene has ' + c.scene.steps.length);
    c.scene.intro = intro;
    steps.forEach(function (s, i) {
      var st = c.scene.steps[i]; if (!st) return;
      st.t = s[0]; st.caption = s[1];
      var o = s[2] || {};
      if (o.say) st.say = o.say;
      if (o.l) o.l.forEach(function (lab, k) { if (st.packets && st.packets[k]) st.packets[k].label = lab; });
    });
  }
};
