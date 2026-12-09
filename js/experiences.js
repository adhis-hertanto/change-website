/* Experiences page: filter bar (search, sector, country, year, sort), pagination and the experience detail drawer.
   Cards carry data-sector, data-country and data-year; the sector and country options are read from them.
   Each card carries data-experience="<slug>"; the matching <template data-experience="<slug>"> still fills the drawer when the page opens with #<slug>. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var section = $('.xg');
  if (!section) return;
  var PER_PAGE = 9;
  var grid = $('.xg__grid', section);
  var count = $('.xg__count', section);
  var empty = $('.xg__empty', section);
  var pager = $('.ex-pager', section);
  var search = $('.xg__search', section);

  var items = $$('.xg__grid > li', section).map(function (li, i) {
    var card = $('.xg__card', li);
    var year = parseInt(card.getAttribute('data-year'), 10);
    return {
      li: li, card: card, index: i,
      sector: card.getAttribute('data-sector') || '',
      country: card.getAttribute('data-country') || '',
      year: isNaN(year) ? null : year,
      text: (($('.xg__name', li) || {}).textContent + ' ' + $$('.xg__chip', li).map(function (c) { return c.textContent; }).join(' ')).toLowerCase()
    };
  });

  var state = { q: '', sector: '', country: '', year: '', sort: 'latest', page: 1 };

  /* ---------- Filtering, sorting and paging ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function matches(it) {
    if (state.sector && it.sector !== state.sector) return false;
    if (state.country && it.country !== state.country) return false;
    if (state.year && String(it.year) !== state.year) return false;
    if (state.q) {
      var words = state.q.split(/\s+/);
      for (var i = 0; i < words.length; i++) if (words[i] && it.text.indexOf(words[i]) === -1) return false;
    }
    return true;
  }
  function compare(a, b) {
    var ya = a.year === null ? -Infinity : a.year, yb = b.year === null ? -Infinity : b.year;
    if (ya !== yb) return state.sort === 'oldest' ? ya - yb : yb - ya;
    return a.index - b.index;
  }
  function apply() {
    var list = items.filter(matches).sort(compare);
    var pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (state.page > pages) state.page = pages;
    var start = (state.page - 1) * PER_PAGE, shown = list.slice(start, start + PER_PAGE);
    items.forEach(function (it) { it.li.hidden = shown.indexOf(it) === -1; });
    list.forEach(function (it) { grid.appendChild(it.li); });
    count.textContent = pad(list.length) + (list.length === 1 ? ' experience' : ' experiences');
    if (empty) empty.hidden = list.length > 0;
    renderPager(pages);
  }

  function renderPager(pages) {
    if (!pager) return;
    var prev = $('[data-page="prev"]', pager), next = $('[data-page="next"]', pager), nums = $('.ex-pager__nums', pager);
    prev.setAttribute('aria-disabled', String(state.page <= 1));
    next.setAttribute('aria-disabled', String(state.page >= pages));
    nums.textContent = '';
    function num(p) {
      var li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button'; b.className = 'ex-pager__num'; b.textContent = String(p);
      b.setAttribute('data-page', String(p)); b.setAttribute('aria-label', 'Page ' + p);
      if (p === state.page) b.setAttribute('aria-current', 'page');
      li.appendChild(b); nums.appendChild(li);
    }
    function gap() {
      var li = document.createElement('li'), s = document.createElement('span');
      s.className = 'ex-pager__gap'; s.setAttribute('aria-hidden', 'true'); s.textContent = '\u2026';
      li.appendChild(s); nums.appendChild(li);
    }
    /* First, last and the current page with its neighbours; 1 2 3 at the start (as on the board), the last three at the end */
    var want = {}, cur = state.page;
    [1, pages, cur - 1, cur, cur + 1].forEach(function (p) { want[p] = true; });
    if (cur <= 2) { want[2] = true; want[3] = true; }
    if (cur >= pages - 1) { want[pages - 1] = true; want[pages - 2] = true; }
    var list = Object.keys(want).map(Number).filter(function (p) { return p >= 1 && p <= pages; }).sort(function (a, b) { return a - b; });
    list.forEach(function (p, i) {
      var prevP = list[i - 1];
      if (prevP && p - prevP === 2) num(prevP + 1);
      else if (prevP && p - prevP > 2) gap();
      num(p);
    });
  }
  if (pager) pager.addEventListener('click', function (e) {
    var b = e.target.closest('[data-page]');
    if (!b || b.getAttribute('aria-disabled') === 'true' || b.hasAttribute('aria-current')) return;
    var v = b.getAttribute('data-page');
    state.page = v === 'prev' ? state.page - 1 : v === 'next' ? state.page + 1 : parseInt(v, 10);
    apply();
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  if (search) search.addEventListener('input', function () {
    state.q = search.value.trim().toLowerCase(); state.page = 1; apply();
  });

  /* ---------- Dropdowns: button + listbox; arrows, Home/End, Enter/Space, Esc, Tab and outside click ---------- */
  function unique(key) {
    var seen = {};
    items.forEach(function (it) { var v = it[key]; if (v !== null && v !== '') seen[v] = true; });
    return Object.keys(seen);
  }
  var sources = {
    sector: unique('sector').sort(),
    country: unique('country').sort(),
    year: unique('year').sort(function (a, b) { return b - a; })
  };
  var openDd = null;

  function options(list) { return $$('[role="option"]', list); }
  function closeDd(focusButton) {
    if (!openDd) return;
    var dd = openDd; openDd = null;
    dd.list.hidden = true;
    dd.button.setAttribute('aria-expanded', 'false');
    if (focusButton) dd.button.focus();
  }
  function openDropdown(dd, focusLast) {
    if (openDd && openDd !== dd) closeDd(false);
    openDd = dd;
    dd.list.hidden = false;
    dd.button.setAttribute('aria-expanded', 'true');
    var opts = options(dd.list);
    var sel = focusLast ? opts[opts.length - 1] : (opts.filter(function (o) { return o.getAttribute('aria-selected') === 'true'; })[0] || opts[0]);
    if (sel) sel.focus();
  }
  function choose(dd, opt) {
    options(dd.list).forEach(function (o) { o.setAttribute('aria-selected', String(o === opt)); });
    $('.xg__val', dd.button).textContent = opt.textContent;
    state[dd.key] = opt.getAttribute('data-value');
    state.page = 1;
    apply();
    closeDd(true);
  }

  $$('.xg__dd', section).forEach(function (wrap) {
    var button = $('.xg__sel', wrap), list = $('[role="listbox"]', wrap);
    var dd = { wrap: wrap, button: button, list: list, key: button.getAttribute('data-filter') };
    (sources[dd.key] || []).forEach(function (v) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option'); li.tabIndex = -1;
      li.setAttribute('aria-selected', 'false'); li.setAttribute('data-value', String(v));
      li.textContent = String(v);
      list.appendChild(li);
    });
    button.addEventListener('click', function () {
      if (openDd === dd) closeDd(false); else openDropdown(dd);
    });
    button.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openDropdown(dd, e.key === 'ArrowUp'); }
    });
    list.addEventListener('click', function (e) {
      var opt = e.target.closest('[role="option"]'); if (opt) choose(dd, opt);
    });
    list.addEventListener('keydown', function (e) {
      var opts = options(list), i = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); opts[Math.min(opts.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); opts[Math.max(0, i - 1)].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); opts[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); opts[opts.length - 1].focus(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i > -1) choose(dd, opts[i]); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDd(true); }
      else if (e.key === 'Tab') { closeDd(false); }
    });
  });
  document.addEventListener('pointerdown', function (e) {
    if (openDd && !openDd.wrap.contains(e.target)) closeDd(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openDd) closeDd(true);
  });

  apply();

  /* ---------- Detail drawer ---------- */
  var drawer = $('#experience'), flow = drawer && $('.xd__flow', drawer);
  function template(slug) {
    slug = String(slug || '').replace(/[^a-z0-9-]/gi, '');
    return slug ? $('template[data-experience="' + slug + '"]') : null;
  }
  function cardFor(slug) { return $('.xg__card[data-experience="' + slug + '"]', section); }
  function openExperience(slug, trigger) {
    slug = String(slug || '').replace(/[^a-z0-9-]/gi, '');
    var tpl = template(slug);
    if (!tpl || !flow || !window.chgDrawer) return false;
    flow.textContent = '';
    flow.appendChild(tpl.content.cloneNode(true));
    drawer.setAttribute('data-hash', slug);
    window.chgDrawer.open(drawer, trigger || cardFor(slug));
    if (location.hash.slice(1) !== slug && history.replaceState) history.replaceState(null, '', location.pathname + location.search + '#' + slug);
    return true;
  }
  /* Cards are plain links (SATS opens experience-sats.html); the others have no page yet (href="#"), so do nothing. */
  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.xg__card');
    if (card && card.getAttribute('href') === '#') e.preventDefault();
  });
  function fromHash() {
    var slug = decodeURIComponent(location.hash.slice(1));
    if (drawer && drawer.classList.contains('is-open') && drawer.getAttribute('data-hash') === slug) return;
    if (template(slug)) openExperience(slug);
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
