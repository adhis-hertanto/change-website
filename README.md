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
| `index.html` | Home | Home / Dark hero |
| `what-we-do.html` | What We Do | What We Do / Dark hero, plus Rows, stacked |
| `clients.html` | Our Clients | Clients / Dark hero, plus Filter active and Filter sheet open |
| `experiences.html` | Experiences, with the experience detail drawer | Experiences / Dark header, plus Detail drawer |

The contact drawer (Contact / Drawer open) is on every page and opens from Get in touch in the nav and the footer. An experience opens in a drawer over the Experiences page; link to one with `experiences.html#<slug>` (for example `#sats`).

## Structure

```
css/change.css            Design system: tokens, type roles, components
css/<page>.css            Page styles
css/insights.css          Insights carousel section (Home and What We Do)
css/contact-drawer.css    Contact drawer content and form
css/site.css              Live-site layer: load reveal, page transition
css/shared.css            Nav, heroes, [EYEBROW] labels, type weights, footer, drawers (loaded last)
js/site.js                Shared: mobile nav menu, drawers (open, close, focus trap), contact form, statement reveal, page transition
js/home.js                Hero fade, Experiences tiles (touch), sector cursor image
js/insights.js            Insights carousel (Previous / Next, drag, arrow keys)
js/what-we-do.js          Pillar rows: sticky stacking progress
js/clients.js             Sector tab filter, mobile Filters bottom sheet
js/experiences.js         Filter bar, pagination, experience detail drawer
assets/                   Brand marks, client logos, pillar icons, images
```

Each page is one responsive document; the 1440 and 390 boards are the same markup at two widths.

## Drawers

Any `<aside class="dw" data-drawer id="...">` is a drawer: a 720px panel on the right, a full width sheet on mobile. An element with `data-drawer-open="<id>"` opens it, and so does `#<id>` in the URL. Esc, the close button or a click on the blurred background closes it. Focus moves to the close button and stays inside the drawer, the page behind is inert, and focus returns to whatever opened it. Under reduced motion it appears without sliding. Scripts can call `window.chgDrawer.open(el, trigger)` and `window.chgDrawer.close()`.

## Experience content

Each experience's drawer content lives in a `<template data-experience="<slug>">` in `experiences.html`: the header data, then free-form content (headings, paragraphs, figures with captions, a quote, lists) in any order, as it would come from the CMS. Only SATS has drafted content; the others hold placeholders.

## Responsiveness

The site scales with the viewport instead of stepping through breakpoints.

- Every size, gap and type size is written as `calc(N * var(--px))`, where `N` is the pixel value on the design board. `--px` (defined at the top of `css/change.css`) is exactly 1px when the viewport matches the board and grows or shrinks with the viewport everywhere else.
- Side margins do not scale. They stay at the board values (64px on desktop, 20px on mobile, plus the few sections with their own margin), and `--px` is measured from the content width between them.
- The main layout switch is at 768px: from 768px up the 1440 desktop board is used, below it the 390 mobile board. A tablet step at 1023px is used where the design asks for it: the Experiences grid drops to 2 columns, and the What We Do rows only pin and stack from 1024px up.
- There is no upper limit: the desktop board keeps scaling on wide monitors. Only a very wide, short window (an ultrawide) is held back slightly so one screen of content still fits its height.
- Small type has a readable floor, written as `max(floor, calc(N * var(--px)))`, so body copy and labels do not shrink below roughly 14px and 12px. Form fields stay at 16px or larger.
- A value that differs between the two boards is written once as `calc(D * var(--px-d) + M * var(--px-m))`: `D` on desktop, `M` on mobile.

When adding styles, use the board value with `var(--px)` rather than a plain `px` value. Keep plain `px` only for side margins and hairlines.

## Still to supply

Copy in [square brackets] is a placeholder from the design and needs real content:

- [Project one-liner] on the Home Experiences tiles, the Clients hover and the experience drawers (only Singapore Airlines, Challs and Petrosains have drafted lines).
- [Street address] and [Postal code] for Singapore, Penang and Saigon in the footer.
- [Case study content] in every experience drawer except SATS; [Client logo], [Image caption], [Pull quote from the client] and [Result metric to confirm] in the SATS drawer.
- [Sector], [Country] and [Client] on the Experiences cards still marked as placeholders (Challs sector, Caltex country, the last card).
- [Sector image] in the Home sector cursor.

Drafted copy to confirm: the hero intro lines on Clients, What We Do and Experiences; the Home Experiences heading and one-liners; the Insights headline and items; the SATS drawer article.

Also open:

- Client to sector mapping. The Clients tabs read `data-sector` on each tile; only Energy (Caltex, Petronas, Sapura) is set, so the other tabs show no clients yet. Which clients have no case study (Swire, Nestle, Hongkong Land and Electrolux turn grey only) is a stand-in.
- Experience years. The All years filter reads `data-year` on each card; none is set.
- Contact form backend. The form validates and then opens the visitor's mail app (see `sendForm()` in `js/site.js`).
- Link targets that have no page yet: Insights items, LinkedIn, Privacy Policy and Terms of Use point to `#`.
- A cropped Petrosains logo (the current file is a full page, scaled up and set to black).
- Hero 3D logo video. The Home hero cross-fades five stills as a stand-in.
