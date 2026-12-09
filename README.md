# Change Research & Strategy website

Static HTML, CSS and JavaScript build of the Change website, converted from the design canvas. No build step and no dependencies: open `index.html`, or serve the folder with any static host (GitHub Pages, Netlify, and so on).

To preview locally:

```
python3 -m http.server 8000
```

then open http://localhost:8000.

## Pages

| File | Page | Source board |
| --- | --- | --- |
| `index.html` | Home | Home (light header) |
| `what-we-do.html` | What We Do | What We Do (1440 and 390) |
| `clients.html` | Our Clients | Clients / Dark hero, plus Filter active and Filter sheet open |
| `experiences.html` | Experiences, with the experience detail drawer | Experiences / Dark header, plus Detail drawer |

The contact drawer (Contact / Drawer open) is on every page and opens from Get in touch in the nav and the footer. Experience cards on the Experiences page are plain links: SATS goes to `experience-sats.html`, the others are `href="#"` with `data-experience="<slug>"` until their pages exist.

## Structure

```
css/change.css            Design system: tokens, type roles, components
css/<page>.css            Page styles
css/home.css              Home: What We Do cards, Clients, Experiences pile
css/what-we-do.css        What We Do page frame (pillars section)
css/pillars.css           What We Do pillars: list, sticky three-layer image, mobile images
css/insights.css          Insights text-card carousel section (Home and What We Do)
css/contact-drawer.css    Contact drawer content and form
css/site.css              Live-site layer: load reveal, page transition
css/shared.css            Eyebrow chip, type weights, intro band, nav, light hero header, section padding, line transition, footer, drawers (loaded last)
js/site.js                Shared: mobile nav menu, hero headline line reveal, line transition, drawers (open, close, focus trap), contact form, statement reveal, page transition
js/home.js                Home: pillar card stacking tint, sector list + lens cursor, Experiences logo-circle physics
js/insights.js            Insights carousel (Previous / Next, counter, drag, arrow keys)
js/pillars.js             What We Do: scroll-linked wipe between the three pillar images
js/clients.js             Sector pill filter (All clients, Clear), result count, mobile Filters bottom sheet
js/experiences.js         Filter bar, pagination (experience detail drawer code still present until the detail page lands)
assets/                   Brand marks, client logos, images (hero crops, greyscale pillar tiles, fluted corners)
```

Each page is one responsive document; the 1440 and 390 boards are the same markup at two widths.

## Shared components (css/shared.css, js/site.js)

- **Nav** `.pg-nav`: static at the top of the hero header. Wordmark `.pg-nav__wordmark`, links in the light grey pill `.pg-nav__group` (`.pg-nav__inline`), black `.pg-nav__cta` (opens the contact drawer). 36px bar (34px mobile) with 12px above and below. Mobile: the pill holds only the hamburger `.pg-nav__burger`, which opens `.pg-nav__panel`.
- **Intro band** `.pg-who`: `<section class="pg-who pg-pad" data-theme="dark"><h2 class="pg-who__st" data-statement>... <span class="chg-soft">...</span></h2></section>`. Dark (gray-950) statement under the hero image, clamp(40px, 4.6vw, 68px) (30px on mobile), second half dimmed, no eyebrow. Home Who We Are and What We Do.
- **Light hero header** `<header class="pg-hs" data-theme="light">`: nav, `.pg-hs__hero` (`.pg-hs__title` heading left, `.pg-hs__right` with `.pg-hs__lead` right, 400px), then `.pg-hs__img` (640px, 380px mobile) with the page's own crop (`assets/img/hero-<page>.jpg`). The heading reveals line by line on load (JS wraps the words; reduced motion shows it at once). The header sits before `<main id="main">`.
- **Eyebrow chip** `.label`: outlined, fully rounded, 14px Regular, sentence case; works on light and dark.
- **Section padding** `.pg-pad` (and the existing `.pg-section`, `.xg`, `.pg-insh`, `.pg-cx`): top and bottom double the side margin (128px desktop, 40px mobile). `--sp` and `--sp2` hold the two values.
- **Line transition** `.pg-ln`: `<div class="pg-ln" aria-hidden="true" data-ln><i></i><i></i><i></i><i></i><i></i></div>` at the top of the section that follows a dark band (dark strips thin out into white, about 100px). `.pg-ln--rev` flips it (white above, dark below; used at the top of the footer), `.pg-ln--sm` makes it about 90px. The strips close up when it scrolls into view; reduced motion shows it static. `--ln-c` and `--ln-g` set the strip and ground colours.
- **Learn More link** `.pg-link`: underlined `↳ Learn More` at the end of a section statement (Home).
- **Insights carousel** `.pg-insh` (css/insights.css, js/insights.js): chip, headline and counter with 48px Previous / Next in `.pg-insh__top`, then `.pg-insh__viewport` > `.pg-insh__track` of `a.pg-insh__card` (meta, title, `ul.pg-insh__tags`) in a full bleed ruled strip, 2 cards and a peek (46%) on desktop, 84% on mobile. Counter spans: `data-insh-now`, `data-insh-total`.
- **Footer** `.pg-contact`: opens with a `.pg-ln--rev.pg-ln--sm` strip, then Navigation, Addresses and Email, the base row and the faded wordmark.

## What We Do page

Order: light header, intro band (`.pg-who`), Pillars (line transition, then the list), Insights, footer.

- **Pillars** `.pg-wp` (css/pillars.css, js/pillars.js): the three pillars are stacked in columns 7 to 12 (hairline rule, number, title, description, capability rows; at least 680px tall each). Columns 1 to 5 hold one 640px image, sticky 40px from the top, made of three layers (`assets/img/pillar-*.png`). js/pillars.js sets `--w2` and `--w3` (0 to 1) on `.pg-wp__frame` from the scroll position; each next layer wipes up over the current one (`clip-path: inset()` from the bottom edge, linear), starting when the next pillar's title is at 90% of the viewport height and finishing when it reaches the top third. Reduced motion: the layers swap (0 or 1) as the title crosses the top third. Below 768px the sticky column is hidden and each pillar shows its own 260px image (`.pg-wp__m`) under its list.

## Home page

Order: light header, Who We Are (`#who-we-are`, dark band), What We Do (line transition, intro, three pillar cards), Clients (dark), Experiences (gray-100), Insights, footer.

- **Pillar cards** stack with `position: sticky` from 1024px up with a pointer and motion allowed (css/home.css); js/home.js tints the cards behind. Below 1024px or with reduced motion they are a plain list.
- **Clients sector list** is authored once as links in `.sc`; js/home.js adds the second copy for the endless loop and, with a mouse, the lens layer (a clip-path circle over a near-black copy of the list). Reduced motion shows the whole list static.
- **Experiences pile** `.pg-xp`: 8 circles (`li.pg-xp__c` with `data-d` diameter and `data-x` drop position, in design px of a 1312 x 470 world). js/home.js runs a small 2D circle physics (gravity, walls, collisions, pointer drag and throw); no library. Without script the circles wrap in a row; with reduced motion they are placed at rest and cannot be thrown.

## Clients page

Order: light header, intro band (`.pg-who`), Clients (`.pg-cx`: line transition, filter bar, grid), footer.

- **Filter bar** `.pg-cx__bar`: the pills (`.pg-cx__tabs`: All clients, the 15 sectors, Clear) on the left and the result count (`.pg-cx__count`, "01 – 20") on the right, level with the first row of pills. All clients is on while no sector is; sectors toggle (`aria-pressed`) and the grid shows the union; Clear, or turning every sector off, returns to All clients. `?sector=<slug>` preselects a sector.
- **Grid** `.pg-cx__grid`: 4 columns (2 on mobile) of `.pg-cx__tile` on 1px hairlines; a short last row is padded with white `.pg-cx__fill` cells by js/clients.js. A tile without `.pg-cx__arrow` and `.pg-cx__one` (class `--plain`) only turns gray on hover.
- **Mobile**: the pills are hidden; `.pg-fab` (sticky 16px above the viewport bottom while the grid is in view, resting at the end of the grid) opens the Filters bottom sheet `.pg-cxs` (own dialog code in js/clients.js: scrim, focus trap, Esc, Show N clients applies).

## Experiences page

Order: light header, Experiences (`.xg`: filter bar, 3 column card grid, pagination), footer. The filter bar `.xg__bar` has the search field, Sector / Country / Year dropdowns and Latest / Oldest sort (all from `data-sector`, `data-country`, `data-year` on each card) and the result count on the right. Cards `a.xg__card` (2 columns below 1024px, 1 on mobile) show a greyscale glass shade (`assets/img/glass-c-0N.png`, tinted per card), the client logo in a white tile (SATS has none, as on the board), name and chips. Pagination `.ex-pager` is built by js/experiences.js (9 per page; first, last and neighbouring pages with an ellipsis); with the current 9 cards there is a single page.

## Drawers

Any `<aside class="dw" data-drawer id="...">` is a drawer: a 720px panel on the right, a full width sheet on mobile. An element with `data-drawer-open="<id>"` opens it, and so does `#<id>` in the URL. Esc, the close button or a click on the blurred background closes it. Focus moves to the close button and stays inside the drawer, the page behind is inert, and focus returns to whatever opened it. Under reduced motion it appears without sliding. Scripts can call `window.chgDrawer.open(el, trigger)` and `window.chgDrawer.close()`.

## Experience content

Each experience's drawer content lives in a `<template data-experience="<slug>">` in `experiences.html`: the header data, then free-form content (headings, paragraphs, figures with captions, a quote, lists) in any order, as it would come from the CMS. Only SATS has drafted content; the others hold placeholders.

## Responsiveness

The site scales with the viewport instead of stepping through breakpoints.

- Every size, gap and type size is written as `calc(N * var(--px))`, where `N` is the pixel value on the design board. `--px` (defined at the top of `css/change.css`) is exactly 1px when the viewport matches the board and grows or shrinks with the viewport everywhere else.
- Side margins do not scale. They stay at the board values (64px on desktop, 20px on mobile, plus the few sections with their own margin), and `--px` is measured from the content width between them.
- The main layout switch is at 768px: from 768px up the 1440 desktop board is used, below it the 390 mobile board. A tablet step at 1023px is used where the design asks for it: the Experiences grid drops to 2 columns.
- There is no upper limit: the desktop board keeps scaling on wide monitors. Only a very wide, short window (an ultrawide) is held back slightly so one screen of content still fits its height.
- Small type has a readable floor, written as `max(floor, calc(N * var(--px)))`, so body copy and labels do not shrink below roughly 14px and 12px. Form fields stay at 16px or larger.
- A value that differs between the two boards is written once as `calc(D * var(--px-d) + M * var(--px-m))`: `D` on desktop, `M` on mobile.

When adding styles, use the board value with `var(--px)` rather than a plain `px` value. Keep plain `px` only for side margins and hairlines.

## Still to supply

Copy in [square brackets] is a placeholder from the design and needs real content:

- [Project one-liner] on the Clients hover and the experience drawers (only Singapore Airlines, Challs and Petrosains have drafted lines).
- [Street address] and [Postal code] for Singapore, Penang and Saigon in the footer.
- [Case study content] in every experience drawer except SATS; [Client logo], [Image caption], [Pull quote from the client] and [Result metric to confirm] in the SATS drawer.
- [Sector], [Country] and [Client] on the Experiences cards still marked as placeholders (Challs sector, Caltex country, the last card).

Drafted copy to confirm: the hero intro lines on Clients, What We Do and Experiences; the Home Experiences heading; the Insights headline, items and tags (stand-ins); the SATS drawer article.

Also open:

- Client to sector mapping. The Clients tabs read `data-sector` on each tile; only Energy (Caltex, Petronas, Sapura) is set, so the other tabs show no clients yet. Which clients have no case study (Swire, Nestle, Hongkong Land and Electrolux turn grey only) is a stand-in.
- Experience years. The All years filter reads `data-year` on each card; none is set.
- Contact form backend. The form validates and then opens the visitor's mail app (see `sendForm()` in `js/site.js`).
- Link targets that have no page yet: the Home Experiences circles all open `experiences.html` for now (the drawer opens with `experiences.html#<slug>` once the detail pages exist; each circle carries `data-experience`), Insights items, LinkedIn, Privacy Policy and Terms of Use point to `#`.
- A cropped Petrosains logo (the current file is a full page, scaled up and set to black).
- Hero image motion. The hero images are still crops of the 3D logo behind fluted glass; the design has the logo turning slowly behind the ribs (a WebGL shader).
