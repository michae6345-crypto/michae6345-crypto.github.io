// blog: tag filter, reading progress, copy buttons
(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // tag filter (index)
  var filter = document.querySelector('.tag-filter');
  var list = document.querySelector('.post-list');
  if (filter && list) {
    var chips = filter.querySelectorAll('.chip');
    var rows = list.querySelectorAll('.post-row');
    var featured = document.querySelector('.featured');
    var archive = document.querySelector('.archive');
    var empty = document.querySelector('.filter-empty');

    var apply = function (tag, push) {
      var shown = 0;
      chips.forEach(function (chip) {
        chip.setAttribute('aria-pressed', String(chip.getAttribute('data-tag') === tag));
      });
      rows.forEach(function (row) {
        var tags = (row.getAttribute('data-tags') || '').split(' ');
        var match = !tag || tags.indexOf(tag) !== -1;
        row.hidden = !match;
        if (match) shown++;
        if (match && tag && !reduceMotion) {
          row.classList.remove('is-entering');
          void row.offsetWidth;
          row.classList.add('is-entering');
        }
      });
      if (tag) list.setAttribute('data-filtering', ''); else list.removeAttribute('data-filtering');
      if (archive) archive.toggleAttribute('data-filtering', !!tag);
      if (featured) featured.hidden = !!tag;
      if (empty) empty.hidden = shown !== 0;
      if (push) {
        var url = new URL(location.href);
        if (tag) url.searchParams.set('tag', tag); else url.searchParams.delete('tag');
        history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    };

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var tag = chip.getAttribute('data-tag');
        var active = chip.getAttribute('aria-pressed') === 'true';
        apply(active && tag ? '' : tag, true);
      });
    });

    var initial = new URLSearchParams(location.search).get('tag') || '';
    var known = Array.prototype.some.call(chips, function (c) { return c.getAttribute('data-tag') === initial; });
    if (initial && known) apply(initial, false);
  }

  // reading progress (post)
  var bar = document.querySelector('.read-progress span');
  var article = document.querySelector('.prose');
  if (bar && article) {
    var ticking = false;
    var update = function () {
      ticking = false;
      var rect = article.getBoundingClientRect();
      var total = rect.height - window.innerHeight * 0.6;
      var read = -rect.top + window.innerHeight * 0.25;
      var p = total > 0 ? Math.min(1, Math.max(0, read / total)) : 1;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      bar.parentNode.classList.toggle('is-done', p >= 1);
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  // copy buttons on code blocks
  document.querySelectorAll('.code-block').forEach(function (block) {
    var head = block.querySelector('.code-head');
    var code = block.querySelector('code');
    if (!head || !code || !navigator.clipboard) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', 'Copy code to clipboard');
    var timer;
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(code.textContent).then(function () {
        button.textContent = 'Copied';
        button.classList.add('is-copied');
      }, function () {
        button.textContent = 'Press ⌘C';
      });
      clearTimeout(timer);
      timer = setTimeout(function () {
        button.textContent = 'Copy';
        button.classList.remove('is-copied');
      }, 1600);
    });
    head.appendChild(button);
  });
})();
