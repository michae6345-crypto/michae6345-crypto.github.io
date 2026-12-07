(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // theme toggle
  var toggle = document.getElementById('theme-toggle');
  function labelToggle() {
    if (toggle) toggle.setAttribute('aria-label', 'Switch to ' + (root.classList.contains('dark') ? 'light' : 'dark') + ' mode');
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      root.classList.toggle('dark');
      try { localStorage.setItem('theme', root.classList.contains('dark') ? 'dark' : 'light'); } catch (e) {}
      labelToggle();
    });
    labelToggle();
  }

  // header hairline once the page scrolls under it
  var ticking = false;
  function onScroll() {
    ticking = false;
    root.classList.toggle('is-scrolled', window.scrollY > 4);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  // email: assembled at runtime from reversed parts so the address never sits in the HTML
  document.querySelectorAll('a.js-email').forEach(function (link) {
    var rev = function (s) { return (s || '').split('').reverse().join(''); };
    var user = rev(link.getAttribute('data-u'));
    var domain = rev(link.getAttribute('data-d'));
    if (!user || !domain) return;
    link.href = 'mailto:' + user + '@' + domain;
    link.hidden = false;
  });

  // live Los Angeles clock in the hero
  var clock = document.querySelector('[data-clock]');
  if (clock && window.Intl && Intl.DateTimeFormat) {
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' });
    } catch (e) { fmt = null; }
    if (fmt) {
      var tick = function () {
        var now = new Date();
        clock.textContent = fmt.format(now);
        clock.setAttribute('datetime', now.toISOString());
      };
      tick();
      setInterval(tick, 15000);
      var wrap = clock.closest('[hidden]');
      if (wrap) wrap.hidden = false;
    }
  }

  // "Now" list: show the newest N, fold the rest behind a toggle
  document.querySelectorAll('ol.updates[data-visible]').forEach(function (list) {
    var limit = parseInt(list.getAttribute('data-visible'), 10) || 5;
    var items = Array.prototype.slice.call(list.children);
    var older = items.slice(limit);
    if (!older.length) return;
    older.forEach(function (li) { li.classList.add('is-older'); });
    list.classList.add('is-collapsed');
    if (!list.id) list.id = 'updates-list';
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'updates-toggle';
    button.setAttribute('aria-controls', list.id);
    var label = function (open) {
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? 'Show fewer' : 'Show ' + older.length + ' older';
    };
    label(false);
    button.addEventListener('click', function () {
      var open = list.classList.toggle('is-collapsed') === false;
      older.forEach(function (li) { li.classList.toggle('is-revealed', open); });
      label(open);
    });
    list.insertAdjacentElement('afterend', button);
  });

  // animated folds
  // the state a fold is heading to; details.open lags behind while closing
  function isOpening(details) {
    return details._target !== undefined ? details._target : details.open;
  }
  function setFold(details, opening) {
    details._target = opening;
    var summary = details.querySelector('summary');
    var hint = summary.querySelector('span');
    summary.setAttribute('aria-expanded', String(opening));
    if (hint) hint.textContent = opening ? 'click to close' : 'click to expand';
    if (reduceMotion || !details.animate) {
      details.open = opening;
      return;
    }
    var start = details.getBoundingClientRect().height;
    if (opening) details.open = true;
    var end = opening ? details.scrollHeight : summary.getBoundingClientRect().height;
    if (details._anim) details._anim.cancel();
    var anim = details.animate(
      [{ height: start + 'px', overflow: 'hidden' }, { height: end + 'px', overflow: 'hidden' }],
      { duration: 360, easing: 'cubic-bezier(.22, 1, .36, 1)' }
    );
    details._anim = anim;
    anim.onfinish = function () {
      if (details._anim !== anim) return;
      if (!opening) details.open = false;
      details._anim = null;
    };
    return anim;
  }
  document.querySelectorAll('details.fold').forEach(function (details) {
    var summary = details.querySelector('summary');
    summary.setAttribute('aria-expanded', String(details.open));
    summary.addEventListener('click', function (event) {
      event.preventDefault();
      setFold(details, !isOpening(details));
    });
  });

  // landing on #awards or #more-about-me opens that fold
  // (and scrolls to it once open, since the fold was still closed when the browser jumped)
  function openHashFold() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (!target || !target.matches('details.fold') || isOpening(target)) return;
    var anim = setFold(target, true);
    var go = function () { target.scrollIntoView({ block: 'start' }); };
    if (anim && anim.finished) anim.finished.then(go).catch(function () {}); else go();
  }
  openHashFold();
  window.addEventListener('hashchange', openHashFold);

  // in-page links that point at a fold open it first
  document.querySelectorAll('a[data-open-fold]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var target = document.getElementById(link.getAttribute('data-open-fold'));
      if (!target) return;
      event.preventDefault();
      history.pushState(null, '', '#' + target.id);
      var anim = isOpening(target) ? null : setFold(target, true);
      var go = function () { target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); };
      if (anim && anim.finished) anim.finished.then(go).catch(function () {}); else go();
    });
  });
})();
