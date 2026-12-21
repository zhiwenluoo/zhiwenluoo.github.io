/* zhiwenluoo.github.io / site.js
   Small progressive enhancements. Every feature checks that its elements exist,
   so the same file runs on every page. No dependencies. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---- toast --------------------------------------------------------- */
  var toastEl = $('.toast');
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2400);
  }

  /* ---- clipboard ----------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) { resolve(); } else { reject(new Error('copy failed')); }
    });
  }

  // Email links: copy the address and still let the mailto: link open.
  $$('a[data-copy]').forEach(function (a) {
    a.addEventListener('click', function () {
      var value = a.getAttribute('data-copy');
      copyText(value).then(function () {
        toast('Email address copied: ' + value);
      }, function () { /* the mailto: link still works */ });
    });
  });

  // "Copy bio" and similar buttons: copy data-copy-text, or the plain text of another element.
  $$('[data-copy-text], [data-copy-from]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy-text');
      if (!text) {
        var src = $(btn.getAttribute('data-copy-from'));
        if (!src) return;
        text = (src.innerText || src.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
      }
      copyText(text).then(function () {
        toast(btn.getAttribute('data-copy-done') || 'Copied');
      }, function () {
        toast('Copy did not work in this browser. Select the text and copy it instead.');
      });
    });
  });

  /* ---- mobile navigation -------------------------------------------- */
  var header = $('.site-header');
  var navToggle = header && $('.nav-toggle', header);
  if (header && navToggle) {
    var isOpen = false;
    var setOpen = function (open) {
      isOpen = open;
      header.classList.toggle('is-open', open);
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    navToggle.addEventListener('click', function () { setOpen(!isOpen); });
    document.addEventListener('keydown', function (e) {
      if (isOpen && (e.key === 'Escape' || e.key === 'Esc')) { setOpen(false); navToggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (isOpen && !header.contains(e.target)) setOpen(false);
    });
    $$('.site-nav a', header).forEach(function (a) {
      a.addEventListener('click', function () { setOpen(false); });
    });
    if (window.matchMedia) {
      var wide = window.matchMedia('(min-width: 52.01rem)');
      var onWide = function () { if (wide.matches) setOpen(false); };
      if (wide.addEventListener) { wide.addEventListener('change', onWide); } else if (wide.addListener) { wide.addListener(onWide); }
    }
  }

  /* ---- news window --------------------------------------------------
     Wide screens: fixed-height scroll box, height trimmed so the last visible
     row is cut about in half, fades only where there is more to scroll.
     Narrow screens (< 45rem): no nested scrolling; first 5 items + a toggle.
     Everywhere: a "New" chip on items less than 90 days old (visitor's clock). */
  var NEW_DAYS = 90;
  var MOBILE_SHOWN = 5;
  $$('[data-news-box]').forEach(function (box, boxIndex) {
    var sc = $('.news-box__scroll', box);
    if (!sc) return;
    var items = $$('.news__item', sc);
    var container = box.parentNode;

    var now = Date.now();
    $$('[data-date]', container).forEach(function (el) {
      var t = Date.parse(el.getAttribute('data-date'));
      var text = $('.news__text', el);
      if (isNaN(t) || !text || now < t || now - t >= NEW_DAYS * 864e5) return;
      var chip = document.createElement('span');
      chip.className = 'news__new';
      chip.textContent = 'New';
      text.insertBefore(document.createTextNode(' '), text.firstChild);
      text.insertBefore(chip, text.firstChild);
    });

    var narrow = window.matchMedia ? window.matchMedia('(max-width: 45rem)') : null;
    var isNarrow = function () { return !!(narrow && narrow.matches); };
    var expanded = false;
    var toggle = null;
    if (items.length > MOBILE_SHOWN) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'news-toggle';
      if (!sc.id) sc.id = 'news-list-' + boxIndex;
      toggle.setAttribute('aria-controls', sc.id);
      toggle.setAttribute('aria-expanded', 'false');
      box.parentNode.insertBefore(toggle, box.nextSibling);
      toggle.addEventListener('click', function () {
        expanded = !expanded;
        layout();
        if (!expanded) {
          var head = container.querySelector('h2') || box;
          head.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
    }

    var updateFades = function () {
      var overflow = !isNarrow() && sc.scrollHeight - sc.clientHeight > 2;
      box.classList.toggle('has-above', overflow && sc.scrollTop > 2);
      box.classList.toggle('has-below', overflow && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2);
      // a region that does not scroll should not be a tab stop
      if (overflow) { sc.setAttribute('tabindex', '0'); } else { sc.removeAttribute('tabindex'); }
    };

    var fitHeight = function () {
      sc.style.maxHeight = '';
      if (isNarrow()) return;
      var limit = sc.clientHeight;               // the CSS max-height
      // If a neighbour is named (data-match) and sits beside the box, end level with it.
      var match = box.getAttribute('data-match') && $(box.getAttribute('data-match'));
      if (match) {
        var m = match.getBoundingClientRect(), b = sc.getBoundingClientRect();
        if (m.left >= b.right && m.bottom - b.top > 200) limit = Math.round(m.bottom - b.top);
      }
      if (sc.scrollHeight <= limit + 2) return;  // everything fits: no scrolling
      // Trim (by at most 56px) so the last visible row is cut about in half:
      // the partial row shows that the box scrolls.
      var cut = limit;
      for (var i = 0; i < items.length; i++) {
        var top = items[i].offsetTop, h = items[i].offsetHeight;
        if (top + h > limit) {
          var half = top + Math.round(h * 0.5);
          if (half <= limit && half >= limit - 56) cut = half;
          else if (top + 28 <= limit && top + 28 >= limit - 56) cut = Math.max(top + 28, limit - 56);
          break;
        }
      }
      sc.style.maxHeight = cut + 'px';
    };

    var layout = function () {
      var narrowNow = isNarrow();
      items.forEach(function (it, i) { it.hidden = narrowNow && !expanded && i >= MOBILE_SHOWN; });
      if (toggle) {
        toggle.hidden = !narrowNow;
        toggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        toggle.textContent = expanded ? 'Show fewer' : 'Show all news (' + items.length + ')';
      }
      box.classList.toggle('is-collapsible', narrowNow);
      fitHeight();
      updateFades();
    };

    var ticking = false;
    sc.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () { ticking = false; updateFades(); });
    }, { passive: true });
    window.addEventListener('resize', function () { window.requestAnimationFrame(layout); });
    if (narrow) {
      if (narrow.addEventListener) { narrow.addEventListener('change', layout); } else if (narrow.addListener) { narrow.addListener(layout); }
    }
    layout();
  });

  /* ---- visitor map (Home footer, opt-in in _config.yml) ----------------
     Loads the provider's map image once, after the page has loaded and the
     browser is idle. The box is reserved in CSS; on error or after 8 s the
     whole block is removed without a message. No provider scripts. */
  var vmap = $('.visitor-map[data-src]');
  if (vmap) {
    var removeMap = function () { if (vmap.parentNode) vmap.parentNode.removeChild(vmap); };
    var loadMap = function () {
      var settled = false;
      var img = new Image();
      var timer = setTimeout(function () { if (!settled) { settled = true; img.src = ''; removeMap(); } }, 8000);
      img.decoding = 'async';
      img.alt = 'World map of approximate visitor locations';
      img.width = 256;
      img.height = 128;
      img.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        var embed = $('.visitor-map__embed', vmap) || vmap;
        var target = embed;
        var link = vmap.getAttribute('data-link');
        if (link) {
          target = document.createElement('a');
          target.href = link;
          target.rel = 'noopener';
          embed.appendChild(target);
        }
        target.appendChild(img);
        vmap.classList.remove('is-loading');
      };
      img.onerror = function () { if (settled) return; settled = true; clearTimeout(timer); removeMap(); };
      img.src = vmap.getAttribute('data-src');
    };
    var whenIdle = function () {
      if ('requestIdleCallback' in window) { window.requestIdleCallback(loadMap, { timeout: 2000 }); } else { setTimeout(loadMap, 1); }
    };
    if (document.readyState === 'complete') { whenIdle(); } else { window.addEventListener('load', whenIdle); }
  }

  /* ---- back to top --------------------------------------------------- */
  var toTop = $('.to-top');
  if (toTop) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        toTop.classList.toggle('is-visible', window.pageYOffset > window.innerHeight * 1.5);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      var brand = $('.site-brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  /* ---- figure lightbox ----------------------------------------------- */
  var zoomLinks = $$('a.zoomable');
  if (zoomLinks.length && typeof HTMLDialogElement === 'function') {
    var dlg = null, dlgImg = null, dlgCap = null, lastTrigger = null;
    var buildDialog = function () {
      dlg = document.createElement('dialog');
      dlg.className = 'lightbox';
      dlg.setAttribute('aria-label', 'Figure');
      dlg.innerHTML =
        '<button class="lightbox__close" type="button" aria-label="Close figure">' +
        '<svg class="icon" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12"/><path d="M18 6 6 18"/></svg>' +
        '</button>' +
        '<div class="lightbox__img-wrap"><img class="lightbox__img" alt=""></div>' +
        '<p class="lightbox__cap"></p>';
      document.body.appendChild(dlg);
      dlgImg = $('.lightbox__img', dlg);
      dlgCap = $('.lightbox__cap', dlg);
      $('.lightbox__close', dlg).addEventListener('click', function () { dlg.close(); });
      dlg.addEventListener('click', function (e) {
        // click on the backdrop or the empty area around the image closes it
        if (e.target === dlg || e.target.classList.contains('lightbox__img-wrap')) dlg.close();
      });
      dlg.addEventListener('close', function () {
        document.documentElement.style.overflow = '';
        if (lastTrigger) lastTrigger.focus();
      });
    };
    zoomLinks.forEach(function (link) {
      link.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // let "open in new tab" work
        // On small screens open the image itself, where pinch-zoom works.
        if (window.matchMedia && window.matchMedia('(max-width: 45rem)').matches) return;
        e.preventDefault();
        if (!dlg) buildDialog();
        var thumb = $('img', link);
        lastTrigger = link;
        dlgImg.src = link.getAttribute('href');
        dlgImg.alt = thumb ? thumb.getAttribute('alt') || '' : '';
        var cap = link.getAttribute('data-caption') || '';
        dlgCap.textContent = cap;
        dlgCap.hidden = !cap;
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
      });
    });
  }

  /* ---- publication filters ------------------------------------------- */
  var filters = $('[data-pub-filters]');
  if (filters) {
    var pubs = $$('.pubs-page .pub');
    var years = $$('.pubs-page .year');
    var chips = $$('[data-topic]', filters);
    var segs = $$('[data-type]', filters);
    var statusEl = $('[data-filter-status]', filters);
    var emptyEl = $('[data-filter-empty]');
    var resetBtn = $('[data-filter-reset]');
    var total = pubs.length;
    var state = { topic: 'all', type: 'all' };

    var topicNames = {};
    chips.forEach(function (c) {
      var key = c.getAttribute('data-topic');
      var clone = c.cloneNode(true);
      $$('.chip__count', clone).forEach(function (n) { n.parentNode.removeChild(n); });
      topicNames[key] = clone.textContent.trim();
    });
    var data = pubs.map(function (el) {
      return {
        el: el,
        type: el.getAttribute('data-type') || '',
        topics: (el.getAttribute('data-topics') || '').split(/\s+/).filter(Boolean)
      };
    });
    var matchTopic = function (d, topic) { return topic === 'all' || d.topics.indexOf(topic) !== -1; };
    var matchType = function (d, type) { return type === 'all' || d.type === type; };
    var count = function (topic, type) {
      var n = 0;
      data.forEach(function (d) { if (matchTopic(d, topic) && matchType(d, type)) n++; });
      return n;
    };

    var syncUrl = function () {
      if (!window.history || !window.history.replaceState || !window.URLSearchParams) return;
      var params = new URLSearchParams(window.location.search);
      if (state.topic === 'all') { params.delete('topic'); } else { params.set('topic', state.topic); }
      if (state.type === 'all') { params.delete('type'); } else { params.set('type', state.type); }
      var qs = params.toString();
      var hash = /^#t-/.test(window.location.hash) ? '' : window.location.hash;
      window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + hash);
    };

    var apply = function (fromUser) {
      var shown = 0;
      data.forEach(function (d) {
        var ok = matchTopic(d, state.topic) && matchType(d, state.type);
        d.el.hidden = !ok;
        d.el.classList.remove('is-first-visible');
        if (ok) shown++;
      });
      years.forEach(function (y) {
        var visible = $$('.pub', y).filter(function (p) { return !p.hidden; });
        y.hidden = visible.length === 0;
        if (visible.length) visible[0].classList.add('is-first-visible');
      });
      chips.forEach(function (c) {
        var key = c.getAttribute('data-topic');
        var n = count(key, state.type);
        var badge = $('.chip__count', c);
        if (badge) badge.textContent = n;
        c.classList.toggle('is-empty', n === 0);
        c.classList.toggle('is-active', key === state.topic);
        if (key === state.topic) { c.setAttribute('aria-current', 'true'); } else { c.removeAttribute('aria-current'); }
      });
      segs.forEach(function (s) {
        var key = s.getAttribute('data-type');
        var badge = $('.seg__count', s);
        if (badge) badge.textContent = count(state.topic, key);
        s.setAttribute('aria-pressed', key === state.type ? 'true' : 'false');
      });
      if (statusEl) {
        var msg;
        if (state.topic === 'all' && state.type === 'all') {
          msg = 'Showing all ' + total + ' papers.';
        } else {
          msg = 'Showing ' + shown + ' of ' + total + ' papers';
          if (state.topic !== 'all') msg += ' on ' + (topicNames[state.topic] || state.topic);
          if (state.type !== 'all') msg += (state.topic !== 'all' ? ', ' : ': ') + state.type + ' papers only';
          msg += '.';
        }
        statusEl.textContent = msg;
      }
      if (emptyEl) emptyEl.hidden = shown !== 0;
      if (fromUser) syncUrl();
    };

    chips.forEach(function (c) {
      c.addEventListener('click', function (e) {
        // let "open in new tab" and similar work: the chips are real ?topic= links
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
        e.preventDefault();
        var key = c.getAttribute('data-topic');
        state.topic = (key === state.topic && key !== 'all') ? 'all' : key;
        apply(true);
      });
    });
    segs.forEach(function (s) {
      s.addEventListener('click', function () {
        state.type = s.getAttribute('data-type');
        apply(true);
      });
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.topic = 'all';
        state.type = 'all';
        apply(true);
        if (chips[0]) chips[0].focus();
      });
    }

    // deep links: /publications/?topic=geometric&type=journal (also the no-JS form #t-geometric)
    var fromHash = false;
    if (window.URLSearchParams) {
      var params = new URLSearchParams(window.location.search);
      var t = params.get('topic');
      var ty = params.get('type');
      if (!t && /^#t-/.test(window.location.hash)) { t = window.location.hash.slice(3); fromHash = true; }
      if (t && chips.some(function (c) { return c.getAttribute('data-topic') === t; })) state.topic = t;
      if (ty && segs.some(function (s) { return s.getAttribute('data-type') === ty; })) state.type = ty;
    }
    apply(fromHash);
  }
})();
