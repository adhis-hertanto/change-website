/* Change website: Clients page. Sector filter for the client logo grid.
   Desktop: "All clients" plus sector pills (multi-select toggle buttons) filter the grid live. All clients is on
   while no sector is; picking a sector turns it off; Clear (or deselecting every sector) returns to it.
   Mobile (below 768px): a sticky Filters button opens a modal bottom sheet of sector checkboxes;
   the selection applies on "Show N clients".
   Each tile carries data-sector (space-separated sector slugs). An empty selection shows every client;
   with a selection, a tile shows when any of its sectors is selected. Short last rows are padded with
   white filler cells. ?sector=<slug> (from the Home sector list) preselects a sector; the seven
   property-* slugs map to the single Property tab. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var grid = $('[data-cx-grid]'); if (!grid) return;

  var mqMobile = window.matchMedia('(max-width: 767px)');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var countEl = $('[data-cx-count]'), statusEl = $('[data-cx-status]');
  var allBtn = $('[data-cx-all]');
  var pills = $$('.pg-cx__pill[data-sector]'), clearBtn = $('[data-cx-clear]');
  var items = $$('li', grid).map(function (li) {
    var t = $('.pg-cx__tile', li);
    var sectors = (t.getAttribute('data-sector') || '').split(/\s+/).filter(Boolean).map(norm);
    return { li: li, sectors: sectors };
  });
  var selected = [];

  function norm(slug) { slug = String(slug || '').toLowerCase().trim(); return slug.indexOf('property-') === 0 ? 'property' : slug; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function matches(item, sel) {
    if (!sel.length) return true;
    return item.sectors.some(function (s) { return sel.indexOf(s) !== -1; });
  }
  function countFor(sel) { return items.filter(function (it) { return matches(it, sel); }).length; }

  function render() {
    var n = 0;
    items.forEach(function (it) { var on = matches(it, selected); it.li.hidden = !on; if (on) n++; });
    /* pad a short last row with white filler cells */
    $$('.pg-cx__fill', grid).forEach(function (f) { f.remove(); });
    var cols = mqMobile.matches ? 2 : 4;
    var fill = n === 0 ? cols : (cols - n % cols) % cols;
    for (var i = 0; i < fill; i++) {
      var li = document.createElement('li');
      li.className = 'pg-cx__fill'; li.setAttribute('aria-hidden', 'true');
      grid.appendChild(li);
    }
    countEl.textContent = (n ? '01' : '00') + ' – ' + pad(n);
    if (statusEl) statusEl.textContent = n + (n === 1 ? ' client' : ' clients');
    pills.forEach(function (p) { p.setAttribute('aria-pressed', selected.indexOf(p.getAttribute('data-sector')) !== -1 ? 'true' : 'false'); });
    if (allBtn) allBtn.setAttribute('aria-pressed', selected.length ? 'false' : 'true');
    if (clearBtn) { clearBtn.classList.toggle('is-on', selected.length > 0); clearBtn.disabled = !selected.length; }
  }

  /* ---- desktop pills ---- */
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      var s = p.getAttribute('data-sector'), i = selected.indexOf(s);
      if (i === -1) selected.push(s); else selected.splice(i, 1);
      render();
    });
  });
  if (allBtn) allBtn.addEventListener('click', function () { selected = []; render(); });
  if (clearBtn) clearBtn.addEventListener('click', function () { selected = []; render(); if (allBtn) allBtn.focus({ preventScroll: true }); });

  /* ---- deep link from Home: clients.html?sector=energy ---- */
  try {
    var q = new URLSearchParams(location.search).getAll('sector');
    q.forEach(function (v) {
      v = norm(v);
      if (pills.some(function (p) { return p.getAttribute('data-sector') === v; }) && selected.indexOf(v) === -1) selected.push(v);
    });
  } catch (e) { /* no URLSearchParams: show everything */ }
  render();
  var onMq = function () { render(); if (!mqMobile.matches) closeSheet(false); };
  if (mqMobile.addEventListener) mqMobile.addEventListener('change', onMq); else mqMobile.addListener(onMq);

  /* ---- mobile Filters button: visible only while the grid is in view ---- */
  var fab = $('.pg-fab'), openBtn = $('[data-cx-open]');
  if (fab && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { fab.classList.toggle('is-away', !e.isIntersecting); });
    }, { rootMargin: '0px 0px -80px 0px' }).observe(grid);
  }

  /* ---- mobile bottom sheet (modal) ---- */
  var wrap = $('[data-cx-sheet]'); if (!wrap || !openBtn) return;
  var sheet = $('.pg-cxs__sheet', wrap), apply = $('[data-cx-apply]', wrap);
  var boxes = $$('input[type="checkbox"]', wrap);
  var behind = function () { return $$('main, .skip'); };
  var isOpen = false, hideTimer = null;

  function draft() { return boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; }); }
  function syncSheet() {
    boxes.forEach(function (b) { b.closest('.pg-cxs__row').classList.toggle('is-on', b.checked); });
    var n = countFor(draft());
    apply.textContent = 'Show ' + n + (n === 1 ? ' client' : ' clients');
  }
  function focusables() {
    return $$('a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])', sheet)
      .filter(function (el) { return el.getClientRects().length > 0; });
  }
  function openSheet() {
    if (isOpen) return;
    isOpen = true;
    window.clearTimeout(hideTimer);
    boxes.forEach(function (b) { b.checked = selected.indexOf(b.value) !== -1; });
    syncSheet();
    wrap.hidden = false;
    $('.pg-cxs__body', wrap).scrollTop = 0;
    void wrap.offsetWidth; /* commit the closed state so the slide runs */
    wrap.classList.add('is-open');
    document.documentElement.classList.add('is-sheet-open');
    behind().forEach(function (n) { n.inert = true; n.setAttribute('aria-hidden', 'true'); });
    openBtn.setAttribute('aria-expanded', 'true');
    var first = focusables()[0] || sheet;
    first.focus({ preventScroll: true });
  }
  function closeSheet(returnFocus) {
    if (!isOpen) return;
    isOpen = false;
    wrap.classList.remove('is-open');
    document.documentElement.classList.remove('is-sheet-open');
    behind().forEach(function (n) { n.inert = false; n.removeAttribute('aria-hidden'); });
    openBtn.setAttribute('aria-expanded', 'false');
    if (mqReduce.matches) wrap.hidden = true;
    else hideTimer = window.setTimeout(function () { wrap.hidden = true; }, 700);
    if (returnFocus !== false) openBtn.focus({ preventScroll: true });
  }

  openBtn.addEventListener('click', openSheet);
  $$('[data-cx-close]', wrap).forEach(function (el) { el.addEventListener('click', function () { closeSheet(); }); });
  boxes.forEach(function (b) { b.addEventListener('change', syncSheet); });
  $('[data-cx-sheet-clear]', wrap).addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); syncSheet(); });
  apply.addEventListener('click', function () { selected = draft(); render(); closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(); if (!f.length) { e.preventDefault(); return; }
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || !sheet.contains(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !sheet.contains(a))) { e.preventDefault(); first.focus(); }
  });
})();
