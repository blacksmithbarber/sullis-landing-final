# Parts reserved for the Sullis Venture page

These sections were removed from the home page because they are about Sullis Venture only.
Use them when the Venture page (Figma `02 Venture / Desktop 1440`, node `1729:674`) is built.

| File | Section | Needs |
| --- | --- | --- |
| `01-with-vs-without-timeline.html` | "Same idea. Two ways to find out." — With/Without Sullis timeline (was home S03b) | CSS: `.seg`, `.timeline*`, `.tl-*`, `.lane*`, `.takeaway*` in `css/styles.css`. JS: the "S03b toggle" block in `js/main.js` (runs only when `[data-seg]` exists). Assets: `assets/svg/timeline-*.svg`, `dots-s03b.svg`. |
| `02-try-it-chat-wizard.html` | "A partner that says hold on." — scripted chat with the step wizard, accepts one reply (was home S04) | CSS: `.partner`, `.chat*`, `.msg*`, `.wizard*` in `css/styles.css` + `css/sections-v4.css`. JS: the "S04 chat demo" block in `js/main.js` (runs only when `[data-chat]` exists). Assets: `assets/svg/dots-s04.svg`. |

When the Venture page exists, point the home page links marked `data-venture-link`
(currently sign-in URLs) to `venture.html#try`.
