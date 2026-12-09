# CONTEXT: architecture decisions and schemas

Keep this file current. Each decision should state the decision, why it was made, and what would make you revisit it.

## Decisions

| # | Decision | Why | Revisit if |
|---|---|---|---|
| 1 | Static site, no build step, no framework | GitHub Pages hosts it for free. Contributors only need a text editor. It will never break on dependency rot. | We need server-side search or i18n at scale |
| 2 | Hash routing (`#/c/<id>`) | Deep links work on GitHub Pages without 404.html tricks | SEO becomes a priority, in which case pre-render one HTML file per concept |
| 3 | Content is **data** (`NC.add({...})`), and diagrams are **data** (scene JSON) | One engine animates all 33 diagrams. Adding a concept requires no new code. | A concept needs a diagram type that nodes, links and packets can't express |
| 4 | Prerequisites may only point to the same or earlier tracks | Keeps the learning path linear and the concept map readable. Enforced in `validate.mjs`. | Never. Use `related` for forward links. |
| 5 | Documentation IP ranges and ASNs only | No example points at a real system | — |
| 6 | Official sources only in `refs` (RFC, IEEE, ISO/ITU, IANA, NIST, upstream project docs) | Learners should be able to verify against the primary spec | — |
| 7 | Progress kept in `localStorage`, wrapped in try/catch | No backend and no tracking. Degrades silently in private mode. | We add accounts |

## Scene schema (engine.js)

Canvas is 800 units wide and `h` tall (default 360).

```js
scene: {
  h: 360,
  intro: 'Text shown before playing',
  zones: [{ x, y, w, h, label, c: 'blue|green|amber|purple|red|teal' }],      // dashed background boxes
  nodes: [
    { id, x, y, label, sub, icon: 'pc|laptop|phone|server|switch|router|globe|cloud|shield|lb|dns|ap|lock|printer|user|proxy|cert' },
    { id, x, y, label, sub, kind: 'bar', w: 200 }                            // wide bar for layer stacks
  ],
  links: [['a', 'b', { label, dashed }]],
  steps: [{
    caption: 'Required: what happens in this step',
    packets: [{ path: ['a', 'b', 'c'], label: 'SYN', c: 'blue|green|amber|red|purple|teal|pink', drop: false }],
    set:  { nodeId: 'new sub-label' },     // state persists to later steps
    hl:   ['nodeId'],                      // highlight during this step
    down: [['a', 'b']], up: [['a', 'b']]   // mark links failed / restored (persists)
  }]
}
```

Rules of thumb:
- Packets in one step animate **in parallel**. Put sequential events in separate steps.
- A one-node path (`['pc']`) shows a packet that never leaves, which is useful for "no route".
- Icon nodes need `y + 64 <= h`, or the sub-label is clipped. The validator checks this.
- `set` accumulates. Going back a step recomputes the state from step 0.

## Lessons learned

- Backslashes inside template-literal content are escapes. Write `\\n` for a literal `\n` in shell examples. (A curl `-w` example rendered real newlines before this was fixed.)
- On mobile, grid tracks must be `minmax(0, 1fr)`, or long `<pre>` lines widen the whole page.
