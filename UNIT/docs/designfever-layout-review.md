# Reference layout review — 2026-12-03

Compared the live https://www.designfever.com/ in headless Chrome at 1440×900 and 390×844, including mobile navigation, desktop hover regions, Work, What we do, and About. Project artwork and team content remain UNIT-specific. Notefolio replaces Behance and links to https://notefolio.net/.

| Area | Observed reference | UNIT implementation |
| --- | --- | --- |
| Desktop showcase | 100vh, full bleed | 100svh, no reserved footer strip |
| Desktop navigation | x=720 at width 1440; rows y=25,55,85,115,145 | Same origin and 30px pitch |
| Project caption | x=720,y=831,w=720,h=39, bottom 30px | Same box at 1440×900, 26px type |
| Project controls | 30% edge hit areas, 122px arrows, 30px inset | Same zones; arrows reveal on hover/focus |
| Wheel | Did not change the active project | Native scrolling, no wheel hijacking |
| Mobile feed | Vertically stacked width×width tiles | Two 390×390 projects at y=0 and y=390, then More Work |
| Mobile caption | y=320,h=40, bottom 30px in 390px tile | Same box; repeated moving title |
| Mobile menu | Right-side entrance; first link x=30,y=92; 26px type | Same origin and type scale; .8s entrance |
| Work | Grid begins at y=200, no gutters, 50% 16:9 tiles | Two projects, matching grid geometry |
| Services | Right-half introduction at y=200; oversized overlapping categories | Same geometry with UNIT strategy/design/build content |

Interaction additions include keyboard project switching, an autoplay pause control, focus containment in the open mobile menu, hidden-slide inert states, compact navigation while scrolling inner pages, and reduced-motion support. These make the reference behavior usable without a mouse; they are not a claim that every original animation is identical.

Verified widths: 320, 390, 700, 767, 768, 1024, 1440. All have document scrollWidth equal to viewport width. Confirmed both project routes, menu-to-contact navigation, single contact form, Notefolio links, autoplay, pause, and reduced motion. Additional screenshots inspected at 568×320 for scrollable landscape navigation. These are browser viewport checks, not physical-device tests.

## Subpage follow-up — 2026-12-03

Measured About's first feature at x=720,y=200,w=720,h=291 and 75px feature gaps. Rebuilt UNIT with the same feature stack, left-hand animated graphic, square-wave decoration, large red values and project-brand grid. Values describe the two showcased projects, three disciplines, one unit and four process stages; no reference client counts, awards, company age or headcount are copied.

Contact has the reference's half-width info column at x=720 with a 30px heading at y=200. Inquiry opens a full-width red band with the form on the right. Optional name, organization and phone are included in the existing inbox message, and the privacy description reflects those fields. The original office map region becomes an abstract UNIT visual because no UNIT office address has been supplied.

Work now uses the reference's dark hover overlay, centered repeating project title and 1.1 image scale. Internal page links use a black/red curtain transition; reduced-motion skips it.

Confirmed the reference desktop homepage presents only one project at a time; wheel scroll reaches just a 69px legal strip. UNIT now keeps that strip inside the viewport so the desktop landing cannot scroll vertically. A narrow desktop pane also retains the slideshow, while small touch viewports retain the original vertical square-tile mobile feed.
