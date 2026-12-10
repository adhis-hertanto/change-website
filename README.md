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
| `who-we-are.html` | Who We Are | No board: built from the shared hero, intro band and line transition |
| `clients.html` | Our Clients | Clients / Dark hero, plus Filter active and Filter sheet open |
| `experiences.html` | Experiences | Experiences / Dark header |
| `experience-sats.html` | Experience detail (Singapore Airport Terminal Services) | Experience detail (1440, 390 and Scrolled) |

The contact drawer (Contact / Drawer open) is on every page and opens from Get in touch in the nav and the footer. Experience cards on the Experiences page are plain links: SATS goes to `experience-sats.html`, the others are `href="#"` with `data-experience="<slug>"` until their pages exist. The old drawer link `experiences.html#sats` redirects to `experience-sats.html`. The Home Experiences circle for Singapore Airlines also opens `experience-sats.html` (the pile has no SATS circle).

## Structure

```
css/change.css            Design system: tokens, type roles, components
css/<page>.css            Page styles
css/experience-article.css  Experience detail page: corner graphic, credits row, sections, anchor rail, Next experience row
css/home.css              Home: What We Do cards, Clients, Experiences pile
css/what-we-do.css        What We Do page frame (pillars section)
css/who-we-are.css        Who We Are: team portraits
css/pillars.css           What We Do pillars: list, sticky three-layer image, mobile images
css/insights.css          Insights text-card carousel section (Home and What We Do)
css/contact-drawer.css    Contact drawer content and form
css/site.css              Live-site layer: load reveal, page transition
css/shared.css            Eyebrow chip, pillar canvas (fade-in), type weights, intro band, nav, light hero header, section padding, line transition, footer, drawers (loaded last)
js/site.js                Shared: mobile nav menu, hero headline line reveal, line transition, drawers (open, close, focus trap), contact form, statement reveal, page transition
js/hero-mark.js           Every page hero (Home, What We Do, Clients, Experiences, Who We Are): the 3D glass mark (per-page settings from the Glass mark lab), progress swinging 0 to 0.40 and back
js/glass-mark.js          3D glass mark engine (Three.js): the C sliced into glass slats that open and close
js/glass-pillars.js       The three service pillar marks in the same glass and studio light (createPillarMark(el, { shape, theme }); shape activation | culture | brand)
js/pillar-marks.js        Puts the 3D pillar marks into the pillar frames on Home and What We Do
js/vendor/three.module.min.js  three.js r187, bundled and minified (MIT), loaded by js/glass-mark.js
js/home.js                Home: pillar card stacking tint, sector list + lens cursor, Experiences logo-circle physics
js/insights.js            Insights carousel (Previous / Next, counter, drag, arrow keys)
js/pillars.js             What We Do: scroll-linked wipe between the three pillar images
js/pillar-art.js          Home and What We Do: the three pillar tiles redrawn on canvas as a seamless looping animation
js/clients.js             Sector pill filter (All clients, Clear), result count, mobile Filters bottom sheet
js/experiences.js         Filter bar, pagination
js/experience-article.js  Experience detail: anchor rail (smooth scroll, active link, hash, mobile bar)
assets/                   Brand marks, client logos, images (hero crops, greyscale pillar tiles, fluted corners)
```

Each page is one responsive document; the 1440 and 390 boards are the same markup at two widths.

## Shared components (css/shared.css, js/site.js)

- **Nav** `.pg-nav`: static at the top of the hero header. Wordmark `.pg-nav__wordmark`, links in the light grey pill `.pg-nav__group` (`.pg-nav__inline`), black `.pg-nav__cta` (opens the contact drawer). 36px bar (34px mobile) with 12px above and below. Mobile: the pill holds only the hamburger `.pg-nav__burger`, which opens `.pg-nav__panel`.
- **Intro band** `.pg-who`: `<section class="pg-who pg-pad" data-theme="dark"><h2 class="pg-who__st" data-statement>... <span class="chg-soft">...</span></h2></section>`. Dark (gray-950) statement under the hero image, 66.24 board px (30 on mobile), scaled with `--px`, no eyebrow. The band is at least one viewport tall (`100svh`) with the statement centred. On scroll the statement fills from grey to white line by line (js/site.js splits it into its rendered lines, re-measured on resize, and scrubs each line left to right from the heading entering low in the viewport to it sitting centred); reduced motion or no JS shows it plain white. Home Who We Are, What We Do and Clients.
- **Nav** (every page; css/shared.css, js/site.js `navVariants`): always on screen at the top (fixed; the header's padding-top leaves its room). Behind it, `.pg-nav::before` is a glass strip: the page under it blurred (`backdrop-filter: blur(12px) saturate(1.4)`), tinted with a vertical gradient (white 55% to 0 on light sections, gray-950 on dark ones) and masked so it fades out downwards. The links have no pill: white with `mix-blend-mode: difference`, so they invert against what is behind them (`.pg-nav` is `display: contents` and its parts are fixed one by one, so the blend mixes with the page and not just the bar). The wordmark and the Get in touch button switch variant from the background under each of them: js/site.js samples the page under their centres on scroll (elementsFromPoint, up to the first mostly opaque background colour) and sets `data-on="dark"` when it is dark: white wordmark and white button with dark text; otherwise dark wordmark and black button. The glass tint follows the colour under the middle. Mobile: the hamburger inverts like the links and sits beside the button (offset `--nav-cta-w`); the menu panel is fixed under the bar.
- **Light hero header** `<header class="pg-hs" data-theme="light">`: nav, `.pg-hs__hero` (`.pg-hs__title` heading left, `.pg-hs__right` with `.pg-hs__lead` right, 400px), then `.pg-hs__img` (640px, 380px mobile) with the page's own first-frame image, which js/hero-mark.js turns into the 3D glass mark (see Page heroes below; the image is the animation's first frame, `assets/img/hero-<page>-mark.jpg`). On load the heading, then the lead, appear word by word with the same fade and rise as the appear on scroll (js/site.js `heroText`): the heading starts 150ms after load (after the splash, once the font is ready), the lead when the heading is about half way; reduced motion shows them at once. The header sits before `<main id="main">`.
- **Page heroes: 3D glass mark** (Home, What We Do, Clients, Experiences, Who We Are) (js/hero-mark.js, ES module): js/glass-mark.js (Three.js r187 from js/vendor, no CDN) draws the Change C sliced into 60 glass slats in `.pg-hs__img[data-glass-mark-hero="<page>"]`, with each page's settings tuned in the Glass mark lab and kept in `PAGES` in js/hero-mark.js (home: zoom 3.68, focus 0.4 / -1.5, tilt -60, turn -20, roll -8, reflections 0.95; what-we-do: zoom 3.7, focus -0.3 / 6.5, tilt 11, turn 3, roll -67, reflections 0.7; clients: zoom 4, focus -0.5 / 3.2, tilt 45, turn 24, roll -68, reflections 0.7; experiences: zoom 4, focus 4.8 / -4.8, tilt -36, turn 24, roll 16, reflections 0.7; who-we-are: zoom 4, focus 0 / -2.8, tilt 60, turn -3, roll 48, reflections 0.7; all on the dark field). The motion below is shared. Progress (0 = open slats, 1 = solid logo) runs in the engine's `swing` mode: 0 to 0.40 over 4.5s, a 1.2s hold, back to 0 over 4.5s, a 1.2s hold, eased and spring-smoothed and clamped to that range, so the C never closes. It also rolls endlessly about its centre at 5 degrees a second (one turn every 72s; `rollSpeed` in js/hero-mark.js). The pointer tilts the mark a little. The poster under the canvas, `assets/img/hero-<page>-mark.jpg` (3072 x 960, rendered from the engine itself with the page's settings), is the animation's exact first frame, so on load it shows that frame until the canvas is ready and the canvas fades in over it without a jump: the engine starts its clock at the first drawn frame, so it always opens on time 0. The poster is wider than any likely hero box and the camera fits the frame height, so `object-fit: cover` crops it the same way the canvas does on desktop and mobile. The poster is a `<picture>`: AVIF, then WebP, at 1280 / 2048 / 3072 wide (`hero-<page>-mark-<w>.avif|webp`, `sizes="calc(156vw - 200px)"`, which is the width the cover crop scales the image to), and below 768px a centre crop of 1024 x 960 at 680 / 1024 wide (`-m680`, `-m1024`, with `-m1024.jpg` as the JPEG), which is the part a phone shows (slightly wider than tall, like the mobile hero box, so it is cropped the same way as the canvas); the 3072 JPEG stays as the `<img>` fallback. Re-render and re-encode all of them whenever the hero settings change, and bump the `?v=` everywhere it appears (the js/hero-mark.js and js/pillar-marks.js script tags, the `modulepreload` links, and the imports of glass-mark.js and glass-pillars.js inside js/hero-mark.js, js/glass-pillars.js and js/pillar-marks.js) so browsers fetch the new files; one number for all of them, so each module is loaded once.

  Loading: each hero page's `<head>` has `<link rel="modulepreload">` for js/hero-mark.js, js/glass-mark.js and js/vendor/three.module.min.js, so the three download in parallel with the page instead of one after another. js/hero-mark.js waits until the poster has loaded and the browser is idle (`requestIdleCallback`, 1.5s at most) before building the scene, so the first paint and the hero text's word animation run undisturbed; the engine then compiles its shaders in the background (`compileAsync`, parallel where the GPU allows) and draws nothing until they are ready. The poster is that same frame, so the later start is invisible.

  It also stays as the fallback (no WebGL or any error); reduced motion shows one still frame at 0.40. Rendering stops off screen and in hidden tabs and resumes on return (on-screen and tab-visible are tracked apart). If the browser drops the GPU context (long background tabs, phones), the poster shows until the context comes back, then the scene rebuilds and carries on.
- **Eyebrow chip** `.label`: outlined, fully rounded, 14px Regular, sentence case; works on light and dark.
- **Section padding** `.pg-pad` (and the existing `.pg-section`, `.xg`, `.pg-insh`, `.pg-cx`): top and bottom double the board margin (128 desktop, 40 mobile), scaled with `--px`; the side margins themselves stay fixed. `--sp` and `--sp2` hold the two values.
- **Line transition** `.pg-ln`: `<div class="pg-ln" aria-hidden="true" data-ln><i></i><i></i><i></i><i></i><i></i></div>` at the top of the section that follows a dark band (dark strips 18, 14, 10, 7, 4px thin out into white gaps of 2, 4, 7, 11, 16px, 93px in all; 80% of that on mobile). `.pg-ln--rev` is the board's colour swap (white above, dark strips thickening towards the bottom; used at the top of the footer). It is scrubbed to scroll: js/site.js sets `--p` (0 to 1) on each `[data-ln]` from its position (0 as it enters at the bottom of the viewport, 1 around the top third, then it holds). At 0 it is the previous section (solid dark, or solid white for `--rev`), then the strips thin and the gaps open, the strip nearest the next section leading; at 1 it is the board's stepped state. Strips are absolutely placed in a fixed-height box and animate with `transform: scaleY` only, so there is no layout shift. Reduced motion and no script show the final state (`--p` stays 1). `--ln-c` and `--ln-g` set the strip and ground colours.
- **Learn More link** `.pg-link`: underlined `↳ Learn More` at the end of a section statement (Home).
- **Insights carousel** `.pg-insh` (css/insights.css, js/insights.js): chip, headline and counter with 48px Previous / Next in `.pg-insh__top`, then `.pg-insh__viewport` > `.pg-insh__track` of `a.pg-insh__card` (meta, title, `ul.pg-insh__tags`) in a full bleed ruled strip, 2 cards and a peek (46%) on desktop, 84% on mobile. Counter spans: `data-insh-now`, `data-insh-total`. Card hover: a gray-950 panel slides up from the bottom of the card (`::before`, transform) and the title, meta and tags turn white.
- **Footer** `.pg-contact`: opens with a `.pg-ln--rev` strip, then Navigation, Addresses and Email, the base row and the faded wordmark.

## What We Do page

Order: light header, intro band (`.pg-who`), Pillars (line transition, then the list), Insights, footer.

- **Pillars** `.pg-wp` (css/pillars.css, js/pillars.js): the three pillars are stacked in columns 7 to 12 (hairline rule, number, title, description, capability rows; at least 680px tall each). Columns 1 to 5 hold one 640px image, sticky 40px from the top, made of three layers (`assets/img/pillar-*.png`). js/pillars.js sets `--w2` and `--w3` (0 to 1) on `.pg-wp__frame` from the scroll position; each next layer wipes up over the current one (`clip-path: inset()` from the bottom edge, linear), starting when the next pillar's title is at 90% of the viewport height and finishing when it reaches the top third. Reduced motion: the layers swap (0 or 1) as the title crosses the top third. Below 768px the sticky column is hidden and each pillar shows its own 260px image (`.pg-wp__m`) under its list. Each image holds a `canvas[data-pillar-art]` over the PNG (see Pillar illustrations), so the wipe clips the animated art. Each pillar has its own tone so the wipe reads clearly: 01 dark (`brightness(.32) contrast(1.15)`), 02 grey (`contrast(.9)`), 03 white (`contrast(.35) brightness(1.7)`), set as a filter on the layer (and on `.pg-wp__m`, and on the Home cards' `.pg-wwd__media`) so it covers the PNG and the canvas.

## Home page

Order: light header, Who We Are (`#who-we-are`, dark band), What We Do (line transition, intro, three pillar cards), Clients (dark), Experiences (gray-100), Insights, footer.

- **Pillar cards** stack with `position: sticky` from 1024px up with a pointer and motion allowed (css/home.css); js/home.js tints the cards behind. Below 1024px or with reduced motion they are a plain list.
- **Clients** (Home) is one viewport tall (`100svh`): on desktop the scrolling sector window takes the height left inside the section padding; on mobile the section is at least one viewport with the content centred.
- **Clients sector list** is authored once as links in `.sc`; js/home.js adds the second copy for the endless loop and, with a mouse, turns the list dark grey (gray-700) and adds the lens layer (a clip-path circle over a white copy of the list) that reveals the sectors under the pointer. Touch devices keep the list white. Reduced motion shows the whole list static.
- **Experiences pile** `.pg-xp`: 8 circles (`li.pg-xp__c` with `data-d` diameter and `data-x` drop position, in design px of a 1312 x 470 world). js/home.js runs a small 2D circle physics (gravity, walls, collisions, pointer drag and throw); no library. The band `.pg-xp` keeps the 1312 x 470 aspect ratio and holds the section's height, but the circles' area (`.pg-xp__in`) reaches up to the top of the section behind the heading (js/home.js sets its top and height and grows the world's height to match): the circles drop in from the section's top edge past the text, and can be dragged or thrown up behind it. The heading sits above them and lets presses through to the circles (its Learn More link aside). Each circle is a `button.pg-xp__btn` (not a link): white with a black logo, light grey (gray-200) on hover; a press with no drag, or Enter / Space, bounces it up into the others. Without script the circles wrap in a row; with reduced motion they are placed at rest and cannot be thrown or bounced.

## Pillar illustrations

The three greyscale stepped tiles (`assets/img/pillar-*.png`) loop forever. `js/pillar-art.js` redraws each one on a `<canvas data-pillar-art="activation|culture|brand" aria-hidden="true">` placed right after its `<img>` (Home `.pg-wwd__media`, What We Do layers `.pg-wp__layer` and mobile images `.pg-wp__m`; 9 canvases in all, only the visible ones run).

- **Look**: at the start of every cycle the canvas is the PNG (same step count, proportions and grey ramp; the tile geometry and ramps are the measured values in the script), then the steps flow one slot per cycle and the end state equals the start state, so the loop never jumps. Activation: the arch moves down toward the point, a new step enters at the top (3.6s per step). Culture: the rectangles move from the dark corner toward the light core (3s). Brand: the rings widen out from the dark core, a new ring is born in the core (3s). Linear time.
- **Frame**: the canvas fills the frame like `object-fit: cover` and reads the `img`'s `object-position` (Change Activation keeps the arch tip in the crop with `center 100%`). Canvas pixels follow the frame size and `devicePixelRatio` (max 2); resize is handled with a ResizeObserver.
- **Fallback**: the PNG stays underneath as the poster and as the no-script image. The canvas has `opacity: 0` until the first frame is drawn (`.is-drawn`), then fades in (css/shared.css).
- **Pause**: each canvas only animates while it is on screen (IntersectionObserver, 80px margin), nothing runs while the tab is hidden, and one rAF loop serves all canvases. With prefers-reduced-motion the canvases are hidden and the PNG is the still image (switching the setting live is handled).
- **Editing the art**: the tables at the top of each draw function hold the numbers (`ARCH` step tops and lefts, `CULTURE_C` / `BRAND_C` grey ramps, `*_G` rectangle steps). If a tile PNG is replaced, re-measure them, or drop the canvas to keep a static image.

## Icons

All icons are **Material Symbols, Outlined, weight 300** (fill 0, grade 0, 24px optical size), chosen so the line weight sits with Figtree light and regular. Use this library for any new icon. Every page carries the same `<svg>` sprite right after `<body>`, one `<symbol id="i-...">` per icon (viewBox `0 -960 960 960`, path copied from the Material Symbols SVG download at weight 300); place one with `<svg class="chg-icon" aria-hidden="true"><use href="#i-..."></use></svg>`. `.chg-icon` fills with `currentColor` and is sized by the component. Current set: `i-arrow-down` arrow_downward, `i-arrow-ne` arrow_outward, `i-plus` add, `i-chevron-down` expand_more, `i-close` close, `i-arrow-left` arrow_back, `i-arrow-right` arrow_forward, `i-link` link, `i-alert` warning, `i-return` subdirectory_arrow_right (Learn More, Our Capabilities, Send message), `i-check` check (filter checkboxes). To add one, append its symbol to the sprite on every page. The LinkedIn and Instagram marks (`i-linkedin`, `i-instagram`) are brand logos, not in Material Symbols, so they stay simple outlines drawn at the same weight (viewBox 0 0 24 24, stroke 1.5).

## Site-wide motion (js/site.js, css/site.css)

- **Smooth scroll**: with a mouse or trackpad the wheel eases the page towards its target (7.5% of the remaining distance per frame, wheel distance x0.9), so scrolling glides a little slower than native. The page still scrolls natively, so sticky parts and scroll-linked effects are unchanged. Keyboard, scrollbar, anchors and touch stay native, as does the wheel inside drawers, the filter sheet, `[data-native-scroll]`, horizontal scrolling, pinch zoom and reduced motion.
- **Splash**: on the first page of a visit (once per session, not after a page transition, not under reduced motion) a gray-950 screen. Left: "Change" in 20 languages (English, Malay, Chinese, Vietnamese, Filipino, Japanese, Korean, German, French, Spanish, Portuguese, Italian, Dutch, Greek, Turkish, Russian, Tamil, Hindi, Arabic, Swedish) scrolls up endlessly through a window that fades out top and bottom, 66 board px (40 mobile). Right: the loading count (bottom right on mobile), following the page load (images, fonts, the load event) but taking at least about 1.6s. At 100% the scroll eases out and lands on the English "Change" in the centre row, the other words and the count fade, "begins with words." fades in after it (under it on mobile), holds, and the screen wipes up; the hero heading reveal waits for it. The head script adds `.is-splash` (with a 10s safety timeout); the markup `.splash` sits right after `<body>` on every page and js/site.js fills in the word list.
- **Appear on scroll**: content blocks below the hero (headings, paragraphs, labels, list items, figures, media, standalone links) get `[data-ap]` and animate once as they enter. Text blocks (headings, section statements, paragraphs, labels, list items, credits `dt`/`dd`, all with only inline content) are split into words; an inline icon (the Learn More arrow) counts as a word, and a link's underline fades in with its last word. A container (an Insights card, a team profile, an experience card, the credits row) is not animated itself: its text appears word by word and its images rise and fade. Client logo tiles fade as whole tiles. Text blocks (`.ap-w` > `.ap-wi`); each word fades in from 0 over 1100ms while rising 0.45em over 1300ms (ease-out-expo), 45ms after the one before (the spread is capped at 650ms, so long paragraphs share it). Other blocks rise 40px and fade in over 1300ms. **Order**: blocks entering together are grouped by section (or parent element outside sections), and within a group headings and labels go first, then body text, then everything else (images, media, links). Nothing starts sooner than 150ms after it enters the view. They are queued, also across batches: each starts 120ms after the one before, plus half a heading's word spread or a quarter of a paragraph's, with the wait capped at 900ms. Afterwards the word spans are joined back into plain text and the attribute is removed. Parts with their own motion are left out: hero (its heading and lead get the same word effect on load), intro band (its grey-to-white fill), sector list, logo pile, line transitions, sticky media, footer, drawers. Reduced motion: no effect.
- **Footer height**: `.pg-contact` is at least the viewport height less the nav's band (`100svh - --nav-h - 2 * --nav-top`; both on `.chg-root`), so scrolled to the bottom the page above still shows a strip exactly as tall as that band, the nav centred in it with equal space above and below. Its content spreads to fill (links, offices and base row at the top, the wordmark at the bottom). On short phones (under about 800px tall) the content is taller and the footer just grows.
- **Footer curtain reveal**: the footer's line transition now sits just before `.pg-contact`, as the bottom edge of the page above. While the footer comes into view, its content (`.pg-contact__card`) is held against the bottom of the viewport, so the page above slides away and uncovers it. Only when the footer fits the viewport; reduced motion: normal scrolling.

## Who We Are page

Order: light header (3D glass mark hero), intro band (`.pg-who`), Team (`.pg-tm`), footer. Team: the line transition, then the head row `.pg-tm__head` on the 12-column grid: the label `.pg-tm__label` ("Our team", uppercase, 600, a small square before it) in columns 1 to 4 and the heading `.pg-tm__title` (40, "We design solutions for a / human-centric future", the break is a `<br>` hidden on mobile) from column 5, with a hairline rule under it. Then the profiles `li.pg-tm__p` in columns 5 to 8 and 9 to 12 (one column on mobile): square greyscale portrait `.pg-tm__ph` (`assets/img/team-dominic-mason.jpg`, `assets/img/team-darryl-fam.jpg`; a profile without a photo shows the gray-200 square), name (24), role `.pg-tm__role` (uppercase, 500), bio `.pg-tm__bio` (body, 400) and LinkedIn and Instagram links `.pg-tm__social` (outline icons `#i-linkedin`, `#i-instagram`, gray-500, gray-950 on hover; the links are `#` until the profile URLs are known). Every page's Who We Are link points here.

## Clients page

Order: light header, intro band (`.pg-who`), Clients (`.pg-cx`: line transition, filter bar, grid), footer.

- **Filter bar** `.pg-cx__bar`: the pills (`.pg-cx__tabs`: All clients, the 15 sectors, Clear) on the left and the result count (`.pg-cx__count`, "01 – 20") on the right, level with the first row of pills. All clients is on while no sector is; sectors toggle (`aria-pressed`) and the grid shows the union; Clear, or turning every sector off, returns to All clients. `?sector=<slug>` preselects a sector.
- **Grid** `.pg-cx__grid`: 4 columns (2 on mobile) of `.pg-cx__tile` on 1px hairlines (the grid's own background is white, so nothing grey shows while the tiles fade in; each cell draws its hairlines with a 1px shadow that fills the gaps); a short last row is padded with white `.pg-cx__fill` cells by js/clients.js. A tile without `.pg-cx__arrow` and `.pg-cx__one` (class `--plain`) only turns gray on hover.
- **Mobile**: the pills are hidden; `.pg-fab` (sticky 16px above the viewport bottom while the grid is in view, resting at the end of the grid) opens the Filters bottom sheet `.pg-cxs` (own dialog code in js/clients.js: scrim, focus trap, Esc, Show N clients applies).

- **Client list** (136 clients, from the client's CSV): one tile per client in `ul.pg-cx__grid`, in the CSV's order (Complete, Partial, Pending). Each tile carries `data-sector` (slugs; the seven `property-*` kinds all fall under the Property pill; a client listed under two sectors, HTX, is one tile with both) and `data-country` (slug of the location). Logos are in `assets/logos/clients/<client-slug>.svg`, cropped to their artwork and shown in greyscale; 26 clients have no logo yet and show their name as a text label (`.pg-cx__ph`). Hover or focus (the tile stays white) lifts the logo and shows the sector and location, then the project line from the CSV where there is one (typos corrected). Only Singapore Airport Terminal Services links to a case study (experience-sats.html); the other tiles are not links. The CSV's status and owner-code columns are not shown.
- **Filters**: one row of multi-select sector pills on desktop (All clients, the 15 sectors, Clear); a tile matches any selected sector. Clear empties the selection. The mobile sheet has the same Sector list as checkboxes (`data-group="sector"`). There is no location filter; `data-country` on each tile is kept as data only.
## Experiences page

Order: light header, Experiences (`.xg`: filter bar, 3 column card grid, pagination), footer. The filter bar `.xg__bar` has the search field, Sector / Country / Year dropdowns and Latest / Oldest sort (all from `data-sector`, `data-country`, `data-year` on each card) and the result count on the right. Cards `a.xg__card` (2 columns below 1024px, 1 on mobile) show a greyscale glass shade (`assets/img/glass-c-0N.png`, tinted per card), the client logo in a white tile (SATS has none, as on the board), name and chips. Pagination `.ex-pager` is built by js/experiences.js (9 per page; first, last and neighbouring pages with an ellipsis); with the current 9 cards there is a single page.

## Experience detail page

Order: nav on the white header (`.pg-hs`, no hero image), then `main.dt` (`css/experience-article.css`, `js/experience-article.js`): back link to Experiences, headline, credits row `dl.dt__meta` (Client, Sector, Country, Year), the five sections in `article.dt__main` (Overview, The brief, Our approach, What we delivered, The result), the ruled Next experience row `a.dt__next` (stand-in: Singapore Airlines), then the shared footer. The light fluted corner graphic `.dt__fl` (`assets/img/corner-fluted-light.png`, 46% wide and 708px high, 80% and 358px on mobile) sits behind the nav and headline with a radial mask and no pointer events.

- **Anchor rail** `.dt__rail` (`ol.dt__toc[data-toc]`): the five names, no label or track line, in columns 1 to 3 and sticky 32px from the top. The active link has an 8px square on its left and gray-950 text, the others gray-500 with the square space reserved. Mobile: a horizontal bar of the names stuck to the top of the screen (`position: sticky; top: 0`) that scrolls sideways to keep the active name in view.
- **Behaviour** (js/experience-article.js): a click or Enter scrolls to the section over 800ms with ease-out-expo (own animation, 32px offset, plus the bar height on mobile; stops on wheel, touch or key; reduced motion jumps) and moves focus to the section heading (`h2[tabindex=-1]`). The active link is the last section whose top has passed 35% of the viewport height; the square fades with CSS. The hash follows the active section through `history.replaceState`, so nothing jumps, and a page opened with `#approach` is placed with the same offset.
- **Images**: the SATS sample has none. The `.dt__sec figure` styles (3:2, greyscale, with a caption) stay in the CSS in case the CMS adds them.

## Drawers

Any `<aside class="dw" data-drawer id="...">` is a drawer: a 720px panel on the right, a full width sheet on mobile. An element with `data-drawer-open="<id>"` opens it, and so does `#<id>` in the URL. Esc, the close button or a click on the blurred background closes it. Focus moves to the close button and stays inside the drawer, the page behind is inert, and focus returns to whatever opened it. Under reduced motion it appears without sliding. Scripts can call `window.chgDrawer.open(el, trigger)` and `window.chgDrawer.close()`.

## Experience content

Each experience is its own page, `experience-<slug>.html`, copied from `experience-sats.html`: the headline, the credits row, then the five sections, each with free-form content (paragraphs or a list; no quotes or images in the sample) as it would come from the CMS. Only SATS has drafted content (`experience-sats.html`); the other cards on the Experiences page have no page yet. Section names are drafted; replace them with the real case study structure. The SATS text is the former drawer copy.

## Responsiveness

The site scales with the viewport instead of stepping through breakpoints.

- Every size, gap and type size is written as `calc(N * var(--px))`, where `N` is the pixel value on the design board. `--px` (defined at the top of `css/change.css`) is exactly 1px when the viewport matches the board and grows or shrinks with the viewport everywhere else.
- Side margins do not scale. They stay at the board values (64px on desktop, 20px on mobile, plus the few sections with their own margin), and `--px` is measured from the content width between them.
- The main layout switch is at 768px: from 768px up the 1440 desktop board is used, below it the 390 mobile board. A tablet step at 1023px is used where the design asks for it: the Experiences grid drops to 2 columns.
- There is no upper limit: the desktop board keeps scaling on wide monitors. Only a very wide, short window (an ultrawide) is held back slightly so one screen of content still fits its height.
- Headings are never capped with `clamp(..vw..)` or a px maximum: they take the board value times `--px`, so type, sections and images keep the same proportions on a 1440 laptop and a 2560 monitor. Type scale (desktop / mobile board px). Headings: 72 Home sector list; 66 page headlines and intro bands; 58 experience headline; 56 pillar headings (Home and What We Do); 44 next experience; 40 section statements, Learn More, drawer headline; 34 detail section headings and Our Capabilities; 28 card titles, footer pages, pull quote; 22 mobile menu. Text below the headings uses the four tokens in `css/change.css`: `--fs-body-l` 18/17, `--fs-body` 16, `--fs-small` 14, `--fs-label` 12. Use one of these instead of adding a new size. Small type has a readable floor, written as `max(floor, calc(N * var(--px)))`, so body copy and labels do not shrink below roughly 14px and 12px. Form fields stay at 16px or larger.
- A value that differs between the two boards is written once as `calc(D * var(--px-d) + M * var(--px-m))`: `D` on desktop, `M` on mobile.

When adding styles, use the board value with `var(--px)` rather than a plain `px` value. Keep plain `px` only for side margins and hairlines.

## Still to supply

Copy in [square brackets] is a placeholder from the design and needs real content:

- [Project one-liner] on the Clients hover (only Singapore Airlines, Challs and Petrosains have drafted lines).
- [Street address] and [Postal code] for Singapore, Penang and Saigon in the footer.
- Experience pages for every experience except SATS; [Year], [Image caption], [Pull quote from the client] and [Result metric to confirm] on the SATS page. The Next experience row (Singapore Airlines) is a stand-in and links to the Experiences list.
- [Sector], [Country] and [Client] on the Experiences cards still marked as placeholders (Challs sector, Caltex country, the last card).

Drafted copy to confirm: the hero intro lines on Clients, What We Do and Experiences; the Home Experiences heading; the Insights headline, items and tags (stand-ins); the SATS article and its five section names.

Also open:

- Client to sector mapping. The Clients tabs read `data-sector` on each tile; only Energy (Caltex, Petronas, Sapura) is set, so the other tabs show no clients yet. Which clients have no case study (Swire, Nestle, Hongkong Land and Electrolux turn grey only) is a stand-in.
- Experience years. The All years filter reads `data-year` on each card; none is set.
- Contact form backend. The form validates and then opens the visitor's mail app (see `sendForm()` in `js/site.js`).
- Link targets that have no page yet: the Home Experiences circles open `experiences.html` for now, except Singapore Airlines, which opens `experience-sats.html` (each circle carries `data-experience`; point them at their pages once those exist); the Clients tile for Singapore Airlines still links to `experiences.html#singapore-airlines`, Insights items, LinkedIn, Privacy Policy and Terms of Use point to `#`.
- A cropped Petrosains logo (the current file is a full page, scaled up and set to black).

## 3D service pillar marks

js/pillar-marks.js (ES module, Home and What We Do) replaces each pillar image's 2D loop with its 3D glass still life from js/glass-pillars.js: Activation, three discs with a glowing sphere above; Culture, stacked glass panels coming into line; Brand, two spheres meeting through one disc. Each pillar has its own colour treatment: 01 Change Activation dark, 02 Culture Transformation light, 03 Brand Shared Expression grey (a mid-grey field with the dark look's bright-edged glass; `theme: 'grey'`), and the PNG fallback's CSS filters (css/pillars.css, css/home.css) tint it the same way until the 3D mark is on. Each loops from loose to composed and back, floats gently and tilts towards the pointer. Every frame that holds a `<canvas data-pillar-art>` (Home: the What We Do cards; What We Do: the sticky frame's layers and the narrow-screen frames) is mounted the first time it comes near the screen, so frames hidden at the current width never take a WebGL context. Once the 3D mark has drawn, the frame gets `data-glass-mark="on"` (css/shared.css then drops the filters tuned for the PNG art) and the 2D canvas is removed. Without WebGL or on any error the PNG and the 2D loop (js/pillar-art.js) stay. The pillar engine shares the hero's Three.js (js/vendor/three.module.min.js) and imports its studio environment, field and motion helpers from js/glass-mark.js, so both look the same. Brought over from the branch claude/determined-heisenberg-evwiqb (its older copy of the engine and its separate Three.js file were left out).
